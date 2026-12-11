import { createHash } from "node:crypto";
import { Pool } from "pg";
import { quote, SandboxError, uuid, type CheckoutInput, type Delivery, type Order, type Product, type StripeEvent } from "./model";
import { stripeScope } from "./provider";
import type { sandboxConfig } from "./config";
import type { VerifiedBankObservation } from "./revolut";

type Query = Pick<import("pg").PoolClient, "query">;
const schema = "horeca_payment_sandbox";
const productColumns = 'id,title,box_label "boxLabel",unit_amount "unitAmount",stock,min_boxes "minBoxes"';
const orderColumns = 'attempt_id::text "attemptId",owner_hash "ownerHash",request_hash "requestHash",lines,delivery,total_amount "totalAmount",currency,status,checkout_url "checkoutUrl",stripe_session "stripeSession",stripe_payment "stripePayment",reserved,refunded_amount "refundedAmount",payment_method "paymentMethod",invoice_reference "invoiceReference",received_amount::float8 "receivedAmount",created_at "createdAt"';
const payId = /^pi_[a-zA-Z0-9]{1,120}$/;
let pool: Pool | undefined;

function getPool(config: ReturnType<typeof sandboxConfig>) {
  if (!pool) {
    pool = new Pool({ connectionString: config.connectionString, ssl: { rejectUnauthorized: true },
      max: 2, connectionTimeoutMillis: 2500, statement_timeout: 4000, idleTimeoutMillis: 3000 });
    pool.on("error", () => console.error("P5 test database connection error"));
  }
  return pool;
}

export async function inSandbox<T>(config: ReturnType<typeof sandboxConfig>, f: (db: Query) => Promise<T>) {
  const client = await getPool(config).connect();
  try {
    await client.query("begin");
    const gate = await client.query(
      "select current_database() = 'horeca_payment_sandbox' and current_user = 'horeca_payment_sandbox_app' and to_regclass('horeca_payment_sandbox.bank_credits') is not null ok from horeca_payment_sandbox.marker where scope=$1",
      [stripeScope]);
    if (gate.rows.length !== 1 || gate.rows[0].ok !== true) throw new SandboxError(503, "SANDBOX_DATABASE_SCOPE");
    const result = await f(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally { client.release(); }
}

export async function sandboxCatalog(db: Query) {
  const products = await db.query<Product>("select " + productColumns + " from " + schema + ".catalog order by id");
  const deliveries = await db.query<Delivery>("select id,label,amount from " + schema + ".delivery order by id");
  return { products: products.rows, deliveries: deliveries.rows, currency: "eur" as const };
}
export async function byAttempt(db: Query, id: string, ownerHash: string, lock = false) {
  const r = await db.query<Order>("select " + orderColumns + " from " + schema +
    ".orders where attempt_id = $1 and owner_hash = $2" + (lock ? " for update" : ""), [id, ownerHash]);
  return r.rows[0];
}

export async function prepareOrder(db: Query, input: CheckoutInput, ownerHash: string) {
  const method = input.paymentMethod ?? "stripe_card";
  const requested = { deliveryId: input.deliveryId, items: [...input.items].sort((a,b) => a.productId.localeCompare(b.productId)) };
  // Do not retain names, addresses, email addresses, or a reversible fingerprint of them.
  const hash = createHash("sha256").update(JSON.stringify(method === "sepa_invoice" ? { ...requested, paymentMethod: method } : requested)).digest("hex");
  const existing = await byAttempt(db, input.attemptId, ownerHash, true);
  if (existing) {
    if (existing.requestHash !== hash) throw new SandboxError(409, "ATTEMPT_CONFLICT");
    return existing;
  }
  const sources = await db.query<Product>("select " + productColumns + " from " + schema + ".catalog where id = any($1::text[])",
    [requested.items.map(x => x.productId)]);
  const delivery = (await db.query<Delivery>("select id,label,amount from " + schema + ".delivery where id=$1", [input.deliveryId])).rows[0];
  if (!delivery) throw new SandboxError(400, "INVALID_DELIVERY");
  const pending = quote(input, sources.rows, delivery);
  const invoiceReference = method === "sepa_invoice" ? "RB-P5-" + input.attemptId.replaceAll("-", "").toUpperCase() : null;
  const inserted = await db.query<Order>("insert into " + schema +
    ".orders (attempt_id,owner_hash,request_hash,lines,delivery,total_amount,currency,payment_method,invoice_reference,status)" +
    " values ($1,$2,$3,$4::jsonb,$5::jsonb,$6,$7,$8,$9,$10) on conflict (attempt_id) do nothing returning " + orderColumns,
    [input.attemptId, ownerHash, hash, JSON.stringify(pending.lines), JSON.stringify(delivery), pending.totalAmount, pending.currency,
      method, invoiceReference, invoiceReference ? "awaiting_bank_transfer" : "pending"]);
  if (inserted.rows[0]) return inserted.rows[0];
  const winner = await byAttempt(db, input.attemptId, ownerHash, true);
  if (!winner || winner.requestHash !== hash) throw new SandboxError(409, "ATTEMPT_CONFLICT");
  return winner;
}

export async function bindCheckout(db: Query, order: Order, result: {session: string; url: string}) {
  const r = await db.query<Order>("update " + schema +
    ".orders set stripe_session=$2,checkout_url=$3 where attempt_id=$1 and owner_hash=$4 and payment_method='stripe_card' and status='pending'" +
    " and (stripe_session is null or stripe_session=$2) returning " + orderColumns,
    [order.attemptId, result.session, result.url, order.ownerHash]);
  if (r.rows[0]) return r.rows[0];
  const saved = await byAttempt(db, order.attemptId, order.ownerHash);
  if (!saved || saved.stripeSession !== result.session) throw new SandboxError(409, "STRIPE_SESSION_CONFLICT");
  return saved;
}

function details(object: Record<string, unknown>) {
  const meta = object.metadata;
  if (!meta || typeof meta !== "object") return null;
  const m = meta as { scope?: unknown; attempt_id?: unknown };
  return m.scope === stripeScope && typeof m.attempt_id === "string" && uuid.safeParse(m.attempt_id).success
    ? m.attempt_id : null;
}

async function eventReceipt(db: Query, order: Order, event: StripeEvent) {
  const result = await db.query("insert into " + schema +
    ".events(provider_event_id, attempt_id, event_type) values ($1,$2,$3) on conflict do nothing returning provider_event_id",
    [event.id, order.attemptId, event.type]);
  return result.rows.length === 1;
}
async function financial(db: Query, order: Order, event: StripeEvent, kind: "payment" | "refund", key: string, amount: number) {
  await db.query("insert into " + schema +
    ".financial_entries(entry_key,attempt_id,provider_event_id,kind,amount,currency) values ($1,$2,$3,$4,$5,'eur')",
    [key, order.attemptId, event.id, kind, amount]);
}
async function stockChange(db: Query, order: Order, op: -1 | 1) {
  // Always acquire product locks in the same order, even for multi-line orders.
  const l = await db.query<{id:string;stock:number}>("select id,stock from " + schema +
    ".catalog where id=any($1::text[]) order by id for update", [order.lines.map(line => line.productId)]);
  const byId = new Map(l.rows.map(out => [out.id, out.stock]));
  if (op === -1 && order.lines.some(line => (byId.get(line.productId) ?? -1) < line.quantity)) return false;
  if (l.rows.length !== order.lines.length) throw new SandboxError(503, "SYNTHETIC_STOCK_MISSING");
  for (const line of order.lines) {
    await db.query("update " + schema + ".catalog set stock=stock+$2 where id=$1", [line.productId, op * line.quantity]);
  }
  return true;
}

export async function applyStripeEvent(db: Query, event: StripeEvent) {
  const o = event.data.object;
  const attempt = details(o);
  if (["refund.created", "refund.updated", "refund.failed"].includes(event.type)) {
    if (o.object !== "refund" || o.livemode === true || typeof o.id !== "string" ||
        !/^re_[a-zA-Z0-9]{1,120}$/.test(o.id) ||
        typeof o.status !== "string" || !["pending","requires_action","succeeded","failed","canceled"].includes(o.status) ||
        !Number.isSafeInteger(event.created) || (event.created ?? 0) <= 0 ||
        typeof o.amount !== "number" || !Number.isInteger(o.amount) || o.amount < 1 || o.amount > 99_999_999) {
      throw new SandboxError(400, "INVALID_STRIPE_REFUND");
    }
    if (typeof o.payment_intent !== "string" || !payId.test(o.payment_intent) || o.currency !== "eur") return;
    await db.query("insert into " + schema +
      ".refund_events(provider_event_id,provider_refund_id,stripe_payment,amount,currency,status,stripe_event_at)" +
      " values ($1,$2,$3,$4,'eur',$5,$6) on conflict (provider_event_id) do nothing",
      [event.id, o.id, o.payment_intent, o.amount, o.status, event.created]);
    // Descriptive provider history only. Cumulative charge.refunded remains
    // the only accounting transition, even if these events arrive first.
    return;
  }
  if (event.type === "charge.refunded") {
    if (typeof o.payment_intent !== "string" || !payId.test(o.payment_intent)) return;
    if (o.livemode !== false) throw new SandboxError(400, "UNEXPECTED_STRIPE_MODE");
    const order = (await db.query<Order>("select " + orderColumns + " from " + schema +
      ".orders where stripe_payment=$1 for update", [o.payment_intent])).rows[0];
    if (!order) {
      // Stripe can deliver refunds before the account's Checkout event. An unrelated
      // test payment with different metadata must not be written to our ledger.
      if (attempt) throw new SandboxError(503, "STRIPE_PAYMENT_NOT_READY");
      return;
    }
    const refunded = o.amount_refunded;
    if (o.currency !== "eur" || o.amount !== order.totalAmount || typeof refunded !== "number" ||
        !Number.isInteger(refunded) || refunded < 0 || refunded > order.totalAmount ||
        (attempt !== null && attempt !== order.attemptId)) throw new SandboxError(409, "STRIPE_REFUND_MISMATCH");
    if (!await eventReceipt(db, order, event) || refunded <= order.refundedAmount) return;
    const full = refunded === order.totalAmount;
    const released = full && order.reserved;
    if (released) await stockChange(db, order, 1);
    await financial(db, order, event, "refund", "refund:" + o.payment_intent + ":" + refunded, refunded - order.refundedAmount);
    await db.query("update " + schema +
      ".orders set refunded_amount=$2,status=$3,reserved=$4,checkout_url=null where attempt_id=$1",
      [order.attemptId, refunded, full ? "refunded" : "partially_refunded", order.reserved && !released]);
    return;
  }
  if (!attempt || !["checkout.session.completed", "checkout.session.expired", "payment_intent.payment_failed"].includes(event.type)) return;
  if (o.livemode !== false) throw new SandboxError(400, "UNEXPECTED_STRIPE_MODE");
  const order = (await db.query<Order>("select " + orderColumns + " from " + schema +
    ".orders where attempt_id=$1 and payment_method='stripe_card' for update", [attempt])).rows[0];
  if (!order) throw new SandboxError(503, "STRIPE_ORDER_NOT_READY");
  if (event.type === "payment_intent.payment_failed") {
    if (typeof o.id !== "string" || !payId.test(o.id) || o.amount !== order.totalAmount ||
        o.currency !== "eur") throw new SandboxError(409, "STRIPE_PAYMENT_MISMATCH");
    await eventReceipt(db, order, event);
    // Hosted card decline remains retryable on Checkout, not a local cancellation.
    return;
  }
  if (!order.stripeSession) throw new SandboxError(503, "STRIPE_SESSION_NOT_BOUND");
  if (o.client_reference_id !== order.attemptId || o.id !== order.stripeSession ||
      o.mode !== "payment" || o.amount_total !== order.totalAmount || o.currency !== "eur") {
    throw new SandboxError(409, "STRIPE_SESSION_MISMATCH");
  }
  if (event.type === "checkout.session.expired") {
    if (o.status !== "expired" || o.payment_status !== "unpaid") throw new SandboxError(409, "STRIPE_EXPIRY_MISMATCH");
    if (await eventReceipt(db, order, event) && order.status === "pending") {
      await db.query("update " + schema + ".orders set status='expired',checkout_url=null where attempt_id=$1", [order.attemptId]);
    }
    return;
  }
  if (o.status !== "complete" || o.payment_status !== "paid") return;
  if (typeof o.payment_intent !== "string" || !payId.test(o.payment_intent)) throw new SandboxError(409, "STRIPE_PAYMENT_MISMATCH");
  if (order.stripePayment && order.stripePayment !== o.payment_intent) throw new SandboxError(409, "STRIPE_PAYMENT_MISMATCH");
  if (!await eventReceipt(db, order, event) || order.stripePayment) return;
  // Record genuine verified funds first; the following is synthetic warehouse
  // reservation, not authorization to release, dispatch, or deduct physical stock.
  await financial(db, order, event, "payment", "pay:" + o.payment_intent, order.totalAmount);
  const reserved = await stockChange(db, order, -1);
  await db.query("update " + schema +
    ".orders set stripe_payment=$2,status=$3,reserved=$4,checkout_url=null where attempt_id=$1",
    [order.attemptId, o.payment_intent, reserved ? "paid" : "stock_unavailable", reserved]);
}

async function settledBankAmount(db: Query, attemptId: string) {
  const net = await db.query<{total:number}>("select coalesce(sum(amount),0)::float8 total from " + schema +
    ".bank_credits where attempt_id=$1 and state='credited'", [attemptId]);
  const amount = net.rows[0]?.total;
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount < 0 || amount > 999_999_999_999)
    throw new SandboxError(503, "BANK_LEDGER_RANGE");
  return amount;
}

export async function applyVerifiedBankObservation(db: Query, observation: VerifiedBankObservation) {
  // A reversal and completion of the same provider transaction can race.
  // Serialize them, and keep a tombstone even if reversal is observed first.
  await db.query("select pg_advisory_xact_lock(hashtextextended($1, 0))",
    ["horeca-p5-bank:" + observation.transactionId]);

  if (observation.state === "reverted") {
    await db.query("insert into " + schema +
      ".bank_transaction_reversals(provider_transaction_id) values ($1) on conflict do nothing",
      [observation.transactionId]);
    const old = await db.query<{attemptId:string}>("select distinct attempt_id::text \"attemptId\" from " + schema +
      ".bank_credits where provider_transaction_id=$1 and state='credited' order by 1", [observation.transactionId]);
    for (const {attemptId} of old.rows) {
      // Match the normal credit lock order: provider -> order -> ledger -> stock.
      await db.query("select attempt_id from " + schema + ".orders where attempt_id=$1 for update", [attemptId]);
      await db.query("update " + schema + ".bank_credits set state='reverted',reverted_at=clock_timestamp()" +
        " where provider_transaction_id=$1 and attempt_id=$2 and state='credited'", [observation.transactionId, attemptId]);
      const amount = await settledBankAmount(db, attemptId);
      await db.query("update " + schema + ".orders set status='bank_reconciliation',received_amount=$2 where attempt_id=$1",
        [attemptId, amount]);
      // Do not automatically release a reservation or dispatch any goods.
    }
    return;
  }
  const reversed = await db.query("select provider_transaction_id from " + schema +
    ".bank_transaction_reversals where provider_transaction_id=$1", [observation.transactionId]);
  if (reversed.rows.length) return;
  const order = (await db.query<Order>("select " + orderColumns + " from " + schema +
    ".orders where invoice_reference=$1 and payment_method='sepa_invoice' for update", [observation.reference])).rows[0];
  if (!order) return; // Real transfers and unmatched references never become test orders.
  const credit = await db.query("insert into " + schema +
    ".bank_credits(provider_transaction_id,provider_leg_id,receiving_account_id,attempt_id,amount)" +
    " values ($1,$2,$3,$4,$5) on conflict (provider_transaction_id,provider_leg_id) do nothing returning provider_leg_id",
    [observation.transactionId, observation.legId, observation.accountId, order.attemptId, observation.amount]);
  if (!credit.rows.length) {
    const original = (await db.query("select attempt_id::text,amount,receiving_account_id::text from " + schema +
      ".bank_credits where provider_transaction_id=$1 and provider_leg_id=$2",
      [observation.transactionId, observation.legId])).rows[0];
    if (original?.attempt_id !== order.attemptId || original.amount !== observation.amount ||
        original.receiving_account_id !== observation.accountId)
      throw new SandboxError(409, "BANK_POSTING_MISMATCH");
    return;
  }
  const amount = await settledBankAmount(db, order.attemptId);
  let reserved = order.reserved;
  let status: Order["status"] = "partially_paid";
  if (amount > order.totalAmount || order.status === "bank_reconciliation") status = "bank_reconciliation";
  else if (amount === order.totalAmount) {
    reserved = order.reserved || await stockChange(db, order, -1);
    status = reserved ? "paid" : "stock_unavailable";
  }
  await db.query("update " + schema + ".orders set received_amount=$2,status=$3,reserved=$4 where attempt_id=$1",
    [order.attemptId, amount, status, reserved]);
}
