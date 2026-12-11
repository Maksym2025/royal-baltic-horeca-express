# P5 — HoReCa Express Stripe Sandbox
This is an isolated Preview-only payment rehearsal, not a way to turn on sales.
It never uses live Stripe keys, the Production catalogue database, ordinary
`DATABASE_URL`, Commerce Core, CRM, Warehouse, external mail, or real stock.

## Architecture / safety
- `/payment-sandbox` and four exact API paths require `VERCEL_ENV=preview`,
  branch `feature/p5-payment-sandbox`, and `HORECA_PAYMENT_SANDBOX=1`. Production,
  other branches, and missing flags refuse the feature. Retain Vercel deployment
  protection. In the sandbox Preview its dedicated catalogue is the only order
  source. Legacy product/auth/cart/order endpoints never fall through on this branch,
  including before the Sandbox enable flag is configured.
- Verify a distinct existing Neon test branch and its exact endpoint before
  provisioning an empty database named `horeca_payment_sandbox` there. Never use
  primary branch or copy customer/stock tables. Create a dedicated login named
  `horeca_payment_sandbox_app` (LOGIN, no role membership, no elevated privileges).
  Set its password through the secure tool; do not write a password in SQL or Git.
  Apply `sandbox-migrations/0001_horeca_payment_sandbox.sql` as a migration operator
  **only** on that verified database, not through shared migration runners.
- The migration validates database and login privileges. The runtime verifies
  exact branch host, TLS, database, app login and in-schema marker. With wrong or
  absent credentials the request fails closed. Tables hold synthetic fixtures,
  attempts, verified event IDs and test payment/refund entries only. Buyer data is
  validated as test-only and not retained or sent to Stripe. No Root Release,
  Dispatch or commercial KPI write is present.
- Stripe Checkout is created server-side over the official fixed HTTPS endpoint,
  reusing installed pg and Node crypto (no extra subscription/package and no live
  requests). Tenant selects the Stripe Sandbox explicitly in Stripe Dashboard.
  The signing verifier checks exact bounded raw bytes, timestamp, HMAC v1 with
  constant-time comparison, and both event/object mode. A signed event's linked
  Checkout session ID, job UUID, currency and integer amount must match the order.
  The return URL is fixed to the approved Preview origin and is read-only.
- Order attempts are idempotent and owner-bound to a signed Secure HttpOnly cookie.
  Stripe creates one session per attempt with a stable idempotency key. A decline
  remains retryable on Checkout; only the authoritative expiry closes an unpaid
  order. The fake contact details never leave the first-party request. Use a
  synthetic address such as `purchase@example.test` in Stripe Checkout itself.
- On successful card payment: record one verified financial entry and reserve
  synthetic stock under row locks in stable product order, all in one transaction.
  Two independently paid Checkout sessions for one remaining box can yield one
  reserved order, plus one `stock_unavailable` order requiring test refund handling.
  Neither customer sees a shipment. Duplicate or reordered Stripe events do not
  produce duplicate accounting. Accounting here follows signed cumulative charge
  amounts. Signed individual refund events are recorded separately by event and
  refund ID, with provider timestamp and status; unmatched Stripe sandbox IDs are
  never shown as orders. Partial refund leaves the reservation; a full
  refund releases the local test reservation once. Refunds are initiated only in
  the owner's Stripe Sandbox Dashboard, not from a public or autonomous route.
- The real CRM `/api/channel/orders` is an authenticated channel creating drafts;
  its existing `payment.verify` path reconciles bank payments, not Stripe. Do not
  repurpose it or create fictitious live finance events. Verified P5 forwarding,
  isolated CRM/OMS, Warehouse and Finance, and a genuine Root Admin role/view are
  **not enabled in this phase**. The first handoff should be designed with the
  actual isolated CRM environment and provider-specific settlement contract.

## Preview setup (owner session / secure variables)
Configure only for the above branch, never Production:
`HORECA_PAYMENT_SANDBOX`, `HORECA_P5_ORIGIN` (exact protected branch alias with
`https://`), `HORECA_P5_NEON_BRANCH_HOST`, `HORECA_P5_DATABASE_URL`,
`HORECA_P5_SESSION_SECRET` (at least 32 random bytes, base64url),
`HORECA_P5_STRIPE_SECRET_KEY` (test-only `rk_test_` or `sk_test_`), and
`HORECA_P5_STRIPE_WEBHOOK_SECRET` (`whsec_` for this test endpoint only).
Do not disclose secrets in chats, logs or Git. Stripe must actually be able to
reach `/api/payment-sandbox/webhook` with its standard signature through an
approved protected ingress. Do not remove Preview protection or disclose/reuse a
project-wide bypass secret by default. Subscribe only to:
`checkout.session.completed`, `checkout.session.expired`,
`payment_intent.payment_failed`, `charge.refunded`, `refund.created`,
`refund.updated` and `refund.failed`.
Confirm deliverability without bypassing any access or exposing the Preview.

## Verification
`node --import tsx --test tests/payment-sandbox.test.mjs` using the `tsx` binary/module
already present in the checkout (or run with a separately approved test runner). Set
`HORECA_P5_PGLITE_MODULE` to an existing PGlite path to run the real temporary
PostgreSQL schema and state checks. The provider tests use injected responses:
these are not Stripe's acceptance or genuine simultaneous database connections.

Human acceptance after hosted wiring:
1. Open the protected Preview, choose 2 boxes of demo zander, test delivery and a
   synthetic address. Check displayed price, server amount (48.00 EUR pickup or
   53.00 EUR cold delivery), and Stripe Sandbox indicator.
2. Stripe official test cards: `4242 4242 4242 4242` success,
   `4000 0000 0000 0002` decline, `4000 0025 0000 3155` authentication.
   Use only fake data; capture storefront, Stripe Sandbox and return confirmation
   after the independently observed webhook. Hide credentials and session URLs.
3. Confirm click-through cancel stays unverified and pending, retry checkout,
   authoritative incomplete/expiry, partial + full refund using separate sandbox
   manual actions, Stripe webhook redelivery and rejected invalid signature.
4. Verify an attempted buyer-supplied price is rejected, zero stock and minimum
   fail at checkout, and two independent sandbox clients racing for one box do
   not get two reservations. Inspect test event history and provider payment/
   refund IDs through owner-approved tooling. Do not claim real finance, OMS,
   Warehouse or Root Admin acceptance if not hooked.
5. Verify the same paths are blocked in Production **without** changing it.

Official references: [Testing](https://docs.stripe.com/testing),
[Checkout](https://docs.stripe.com/checkout), [Webhook signature](https://docs.stripe.com/webhooks/signature),
[Webhooks](https://docs.stripe.com/webhooks), and [Sandboxes](https://docs.stripe.com/sandboxes).
