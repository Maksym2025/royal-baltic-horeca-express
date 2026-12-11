import { createHmac, timingSafeEqual } from "node:crypto";
import { paymentSandboxEnabled } from "../../payment-sandbox-gate";
import { SandboxError, uuid } from "./model";

export type VerifiedBankObservation =
  | { state: "credited"; transactionId: string; legId: string; accountId: string; reference: string; amount: number }
  | { state: "reverted"; transactionId: string };

export const invoiceReferenceFormat = /^RB-P5-[A-F0-9]{32}$/;
export const revolutSandboxOrigin = "https://sandbox-b2b.revolut.com";

export function revolutSandboxConfig(env = process.env) {
  if (!paymentSandboxEnabled(env) || env.HORECA_P5_REVOLUT_SANDBOX !== "1") {
    throw new SandboxError(404, "REVOLUT_SANDBOX_DISABLED");
  }
  const token = env.HORECA_P5_REVOLUT_SANDBOX_TOKEN;
  const secret = env.HORECA_P5_REVOLUT_SIGNING_SECRET;
  const account = uuid.safeParse(env.HORECA_P5_REVOLUT_RECEIVING_ACCOUNT);
  // Reject the documented production key prefix. The fixed Sandbox endpoint
  // is the final environment boundary; do not infer scope from key spelling.
  if (!token || !/^sk_rev_(?!prod_)[A-Za-z0-9_-]{24,255}$/.test(token) ||
      !secret || !/^[\x21-\x7e]{16,512}$/.test(secret) || !account.success) {
    throw new SandboxError(503, "REVOLUT_SANDBOX_NOT_CONFIGURED");
  }
  return { token, secret, accountId: account.data.toLowerCase() };
}

function object(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export function revolutWebhookTransactionId(raw: Buffer, timestamp: string | null, signature: string | null,
  key: string, now = Date.now()) {
  if (!timestamp || !/^\d{13}$/.test(timestamp) || Math.abs(now - Number(timestamp)) > 300_000 ||
      !signature || signature.length > 2000) throw new SandboxError(400, "INVALID_REVOLUT_SIGNATURE");
  const expected = createHmac("sha256", key).update("v1." + timestamp + ".").update(raw).digest();
  const valid = signature.split(",").some(entry => {
    const m = /^v1=([a-fA-F0-9]{64})$/.exec(entry.trim());
    return Boolean(m && timingSafeEqual(expected, Buffer.from(m[1], "hex")));
  });
  if (!valid) throw new SandboxError(400, "INVALID_REVOLUT_SIGNATURE");
  let event: Record<string, unknown> | null;
  try { event = object(JSON.parse(raw.toString("utf8"))); }
  catch { throw new SandboxError(400, "INVALID_REVOLUT_EVENT"); }
  if (!event || !["TransactionCreated","TransactionStateChanged"].includes(String(event.event))) return null;
  const transaction = uuid.safeParse(object(event.data)?.id);
  if (!transaction.success) throw new SandboxError(400, "INVALID_REVOLUT_EVENT");
  // Event carries a hint only. Its state, amount and reference are never used.
  return transaction.data.toLowerCase();
}

export function euroCents(raw: unknown) {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const m = /^(0|[1-9][0-9]{0,5})(?:\.([0-9]{1,2}))?$/.exec(String(raw));
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

export function validateRevolutObservation(value: unknown, transactionId: string, accountId: string): VerifiedBankObservation | null {
  const tx = object(value);
  if (!tx || typeof tx.id !== "string" || tx.id.toLowerCase() !== transactionId) {
    throw new SandboxError(502, "REVOLUT_TRANSACTION_MISMATCH");
  }
  // 'topup' is allowed exclusively for the official test-account simulation;
  // there is no live host or write client in the implementation.
  if (tx.type !== "transfer" && tx.type !== "topup") return null;
  if (tx.state === "reverted") return { state: "reverted", transactionId };
  if (tx.state !== "completed" || typeof tx.completed_at !== "string" ||
      !Number.isFinite(Date.parse(tx.completed_at)) || typeof tx.reference !== "string" ||
      !invoiceReferenceFormat.test(tx.reference) || !Array.isArray(tx.legs) || tx.legs.length > 16) return null;
  const legs = tx.legs.map(object).filter(leg => typeof leg?.account_id === "string" &&
    leg.account_id.toLowerCase() === accountId);
  if (legs.length !== 1) return null;
  const leg = legs[0]!;
  const amount = euroCents(leg.amount);
  const legId = uuid.safeParse(leg.leg_id);
  if (!legId.success || leg.currency !== "EUR" || !amount ||
      (leg.fee !== undefined && euroCents(leg.fee) !== 0)) return null;
  return { state: "credited", transactionId, legId: legId.data.toLowerCase(), accountId, reference: tx.reference, amount };
}

export async function fetchVerifiedRevolutTransaction(transactionId: string,
  config: ReturnType<typeof revolutSandboxConfig>, fetcher = fetch) {
  if (!uuid.safeParse(transactionId).success) throw new SandboxError(400, "INVALID_REVOLUT_EVENT");
  let response: Response;
  try {
    response = await fetcher(revolutSandboxOrigin + "/api/1.0/transaction/" + encodeURIComponent(transactionId), {
      method: "GET", headers: { Authorization: "Bearer " + config.token },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
    });
  } catch { throw new SandboxError(503, "REVOLUT_TEMPORARY"); }
  if (!response.ok) throw new SandboxError(503, "REVOLUT_TEMPORARY");
  const data = await response.text();
  if (data.length > 128000) throw new SandboxError(502, "REVOLUT_RESPONSE_LIMIT");
  let transaction: unknown;
  try { transaction = JSON.parse(data); } catch { throw new SandboxError(502, "REVOLUT_INVALID_RESPONSE"); }
  return validateRevolutObservation(transaction, transactionId, config.accountId);
}