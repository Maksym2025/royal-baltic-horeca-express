import { createHmac, timingSafeEqual } from "node:crypto";
import { SandboxError, type Order, type StripeEvent } from "./model";
import type { sandboxConfig } from "./config";

export const stripeScope = "horeca_payment_sandbox_v1";

export function stripeCheckoutUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.origin === "https://checkout.stripe.com" && !url.username && !url.password &&
      /^\/c\/pay\/cs_test_[a-zA-Z0-9]+$/.test(url.pathname) ? url.href : null;
  } catch { return null; }
}

export function verifyStripeEvent(raw: Buffer, signature: string | null, secret: string, time = Date.now()) {
  if (!signature || signature.length > 2000) throw new SandboxError(400, "INVALID_STRIPE_SIGNATURE");
  const parts = signature.split(",").map(item => item.trim().split("=", 2));
  const timestamps = parts.filter(([key]) => key === "t").map(([,value]) => value);
  const ts = timestamps[0];
  if (timestamps.length !== 1 || !ts || !/^\d{1,12}$/.test(ts) ||
      Math.abs(Math.floor(time / 1000) - Number(ts)) > 300) {
    throw new SandboxError(400, "INVALID_STRIPE_SIGNATURE");
  }
  const expected = createHmac("sha256", secret).update(ts + ".").update(raw).digest();
  const valid = parts.some(([key, value]) => key === "v1" && /^[a-f0-9]{64}$/i.test(value ?? "") &&
    timingSafeEqual(expected, Buffer.from(value, "hex")));
  if (!valid) throw new SandboxError(400, "INVALID_STRIPE_SIGNATURE");
  let value: unknown;
  try { value = JSON.parse(raw.toString("utf8")); } catch { throw new SandboxError(400, "INVALID_STRIPE_EVENT"); }
  if (!value || typeof value !== "object") throw new SandboxError(400, "INVALID_STRIPE_EVENT");
  const event = value as StripeEvent;
  if (event.livemode !== false || !/^evt_[a-zA-Z0-9]{1,120}$/.test(event.id) ||
      typeof event.type !== "string" || !event.data?.object || typeof event.data?.object !== "object") {
    throw new SandboxError(400, "INVALID_STRIPE_EVENT");
  }
  return event;
}

export async function stripeCheckout(order: Order, config: ReturnType<typeof sandboxConfig>, fetcher = fetch) {
  const args = new URLSearchParams({
    mode: "payment",
    client_reference_id: order.attemptId,
    "payment_method_types[0]": "card",
    "metadata[scope]": stripeScope,
    "metadata[attempt_id]": order.attemptId,
    "payment_intent_data[metadata][scope]": stripeScope,
    "payment_intent_data[metadata][attempt_id]": order.attemptId,
    success_url: config.origin + "/payment-sandbox?attempt=" + order.attemptId + "&return=success",
    cancel_url: config.origin + "/payment-sandbox?attempt=" + order.attemptId + "&return=cancel",
  });
  const lines = [...order.lines, ...(order.delivery.amount > 0 ? [{
    title: order.delivery.label, quantity: 1, unitAmount: order.delivery.amount,
  }] : [])];
  lines.forEach((line, i) => {
    const p = "line_items[" + i + "]";
    args.set(p + "[price_data][product_data][name]", line.title);
    args.set(p + "[price_data][currency]", "eur");
    args.set(p + "[price_data][unit_amount]", String(line.unitAmount));
    args.set(p + "[quantity]", String(line.quantity));
  });
  let response: Response;
  try {
    response = await fetcher("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      body: args,
      headers: { Authorization: "Bearer " + config.secret, "Idempotency-Key": "horeca-p5-" + order.attemptId },
      signal: AbortSignal.timeout(8000), cache: "no-store", redirect: "error",
    });
  } catch { throw new SandboxError(503, "STRIPE_TEMPORARY"); }
  if (!response.ok) throw new SandboxError(503, "STRIPE_TEMPORARY");
  const s = await response.json() as { id?: string; url?: string; livemode?: boolean; amount_total?: number;
    currency?: string; client_reference_id?: string; mode?: string; metadata?: { scope?: string; attempt_id?: string } };
  const url = stripeCheckoutUrl(s.url);
  if (typeof s.id !== "string" || !/^cs_test_[a-zA-Z0-9]+$/.test(s.id) || !url ||
      !new URL(url).pathname.endsWith("/" + s.id) || s.livemode !== false || s.mode !== "payment" ||
      s.amount_total !== order.totalAmount || s.currency !== "eur" || s.client_reference_id !== order.attemptId ||
      s.metadata?.scope !== stripeScope || s.metadata?.attempt_id !== order.attemptId) {
    throw new SandboxError(502, "STRIPE_CHECKOUT_MISMATCH");
  }
  return { session: s.id, url };
}