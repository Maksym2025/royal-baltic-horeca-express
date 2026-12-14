import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sandboxConfig } from "./config";
import { testProFormaPdf } from "./invoice";
import { fetchVerifiedRevolutTransaction, revolutSandboxConfig, revolutWebhookTransactionId } from "./revolut";
import { checkoutInput, SandboxError, uuid, type Order } from "./model";
import { stripeCheckout, stripeCheckoutUrl, verifyStripeEvent } from "./provider";
import { applyStripeEvent, applyVerifiedBankObservation, bindCheckout, byAttempt, inSandbox, prepareOrder, sandboxCatalog } from "./repository";

const cookieName = "__Host-rb-p5-sandbox";
const hours = 12;
const baseHeaders = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const safeJson = (body: unknown, status = 200) => Response.json(body, { status, headers: baseHeaders });

export async function boundedBody(request: Request, limit: number) {
  const size = request.headers.get("content-length");
  if (size && Number(size) > limit) throw new SandboxError(413, "BODY_TOO_LARGE");
  if (!request.body) throw new SandboxError(400, "BODY_REQUIRED");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      length += item.value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw new SandboxError(413, "BODY_TOO_LARGE");
      }
      chunks.push(item.value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks, length);
}

export async function sandboxResponse(run: () => Promise<Response>) {
  try { return await run(); }
  catch (error) {
    if (error instanceof SandboxError) return safeJson({ error: error.code }, error.status);
    // Never log provider payloads, private URLs, headers, DSNs or credentials.
    console.error("P5 sandbox operation failed");
    return safeJson({ error: "SANDBOX_TEMPORARY" }, 503);
  }
}

function signedCookie(token: string, key: string) {
  return createHmac("sha256", key).update("horeca-payment-sandbox:" + token).digest("base64url");
}
function session(request: Request, key: string) {
  const data = (request.headers.get("cookie") ?? "").split(";").map(x => x.trim())
    .find(x => x.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
  const match = /^([a-zA-Z0-9_-]{43})\.([a-zA-Z0-9_-]{43})$/.exec(data ?? "");
  if (!match) return null;
  const expected = signedCookie(match[1], key);
  if (!timingSafeEqual(Buffer.from(match[2]), Buffer.from(expected))) return null;
  return createHash("sha256").update(match[1]).digest("hex");
}

export function sameOrigin(request: Request, origin: string) {
  if (request.headers.get("origin") !== origin) throw new SandboxError(403, "ORIGIN_DENIED");
}

function publicStatus(order: Order) {
  return {
    attemptId: order.attemptId, status: order.status, totalAmount: order.totalAmount,
    currency: order.currency, refundedAmount: order.refundedAmount, reserved: order.reserved,
    paymentMethod: order.paymentMethod, receivedAmount: order.receivedAmount, invoiceReference: order.invoiceReference,
    invoiceUrl: order.invoiceReference ? "/api/payment-sandbox/invoice?attempt=" + order.attemptId : null,
    checkoutUrl: order.status === "pending" ? stripeCheckoutUrl(order.checkoutUrl) : null,
  };
}

export async function getSandboxCatalog(request: Request) {
  return sandboxResponse(async () => {
    const config = sandboxConfig(process.env, true);
    const out = safeJson(await inSandbox(config, sandboxCatalog));
    if (!session(request, config.sessionSecret)) {
      const token = randomBytes(32).toString("base64url");
      out.headers.set("Set-Cookie", cookieName + "=" + token + "." + signedCookie(token, config.sessionSecret) +
        "; Path=/; Max-Age=" + hours * 3600 + "; Secure; HttpOnly; SameSite=Lax");
    }
    return out;
  });
}
export async function createSandboxCheckout(request: Request) {
  return sandboxResponse(async () => {
    const config = sandboxConfig(process.env, true);
    sameOrigin(request, config.origin);
    const owner = session(request, config.sessionSecret);
    if (!owner) throw new SandboxError(403, "SANDBOX_SESSION_REQUIRED");
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      throw new SandboxError(415, "JSON_REQUIRED");
    }
    const raw = await boundedBody(request, 12000);
    let value: unknown;
    try { value = JSON.parse(raw.toString("utf8")); } catch { throw new SandboxError(400, "INVALID_CHECKOUT"); }
    const input = checkoutInput.safeParse(value);
    if (!input.success) throw new SandboxError(400, "INVALID_CHECKOUT");
    if (input.data.paymentMethod === "stripe_card") sandboxConfig(); // No pending draft if Stripe is off.
    const order = await inSandbox(config, db => prepareOrder(db, input.data, owner));
    if (order.paymentMethod === "sepa_invoice" || order.status !== "pending" || stripeCheckoutUrl(order.checkoutUrl))
      return safeJson(publicStatus(order));
    const hosted = await stripeCheckout(order, config);
    return safeJson(publicStatus(await inSandbox(config, db => bindCheckout(db, order, hosted))));
  });
}
export async function getSandboxOrder(request: Request) {
  return sandboxResponse(async () => {
    const config = sandboxConfig(process.env, true);
    const owner = session(request, config.sessionSecret);
    if (!owner) throw new SandboxError(403, "SANDBOX_SESSION_REQUIRED");
    const attempt = uuid.safeParse(new URL(request.url).searchParams.get("attempt"));
    if (!attempt.success) throw new SandboxError(400, "INVALID_ATTEMPT");
    const order = await inSandbox(config, db => byAttempt(db, attempt.data, owner));
    if (!order) throw new SandboxError(404, "ATTEMPT_UNKNOWN");
    return safeJson(publicStatus(order));
  });
}
export async function stripeSandboxWebhook(request: Request) {
  return sandboxResponse(async () => {
    const config = sandboxConfig();
    const event = verifyStripeEvent(await boundedBody(request, 128000), request.headers.get("stripe-signature"), config.webhook);
    await inSandbox(config, db => applyStripeEvent(db, event));
    return safeJson({ received: true });
  });
}

export async function getSandboxInvoice(request: Request) {
  return sandboxResponse(async () => {
    const config = sandboxConfig(process.env, true);
    const owner = session(request, config.sessionSecret);
    if (!owner) throw new SandboxError(403, "SANDBOX_SESSION_REQUIRED");
    const attempt = uuid.safeParse(new URL(request.url).searchParams.get("attempt"));
    if (!attempt.success) throw new SandboxError(400, "INVALID_ATTEMPT");
    const order = await inSandbox(config, db => byAttempt(db, attempt.data, owner));
    if (!order?.invoiceReference || order.paymentMethod !== "sepa_invoice") {
      throw new SandboxError(404, "INVOICE_NOT_FOUND");
    }
    return new Response(testProFormaPdf(order), {
      headers: { ...baseHeaders, "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="TEST-' + order.invoiceReference + '.pdf"',
        "X-Content-Type-Options": "nosniff" },
    });
  });
}
export async function revolutSandboxWebhook(request: Request) {
  return sandboxResponse(async () => {
    const revolut = revolutSandboxConfig();
    const config = sandboxConfig(process.env, true);
    const id = revolutWebhookTransactionId(await boundedBody(request, 128000),
      request.headers.get("revolut-request-timestamp"), request.headers.get("revolut-signature"), revolut.secret);
    if (id) {
      const observed = await fetchVerifiedRevolutTransaction(id, revolut);
      if (observed) await inSandbox(config, db => applyVerifiedBankObservation(db, observed));
    }
    return safeJson({ received: true });
  });
}
