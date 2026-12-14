# P5 — HoReCa Express Stripe Sandbox
This is an isolated Preview-only payment rehearsal, not a way to turn on sales.
It never uses live Stripe keys, the Production catalogue database, ordinary
`DATABASE_URL`, Commerce Core, CRM, Warehouse, external mail, or real stock.

## Architecture / safety
- `/payment-sandbox` and the exact P5 API paths require `VERCEL_ENV=preview`,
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
  Apply `sandbox-migrations/0001_horeca_payment_sandbox.sql` then the additive
  `0002_horeca_sepa_sandbox.sql` as a migration operator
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
`HORECA_P5_STRIPE_SECRET_KEY` (card only, test-only `rk_test_` or `sk_test_`), and
`HORECA_P5_STRIPE_WEBHOOK_SECRET` (`whsec_` for this test endpoint only).
Without Stripe credentials the SEPA pro forma can still be rehearsed on the isolated DB;
Stripe card creation and webhook stay closed. Do not disclose secrets in chats,
logs or Git. Stripe must actually be able to
reach `/api/payment-sandbox/webhook` with its standard signature through an
approved protected ingress. Do not remove Preview protection or disclose/reuse a
project-wide bypass secret by default. Subscribe only to:
`checkout.session.completed`, `checkout.session.expired`,
`payment_intent.payment_failed`, `charge.refunded`, `refund.created`,
`refund.updated` and `refund.failed`.
Confirm deliverability without bypassing any access or exposing the Preview.

Stripe does not guarantee delivery order. If a cumulative refund receives
`503 STRIPE_PAYMENT_NOT_READY`, first verify that the original completion is
recorded in the test order and that the refund was not already applied. If the
automatic retries end, use the Stripe Sandbox event's original ID and approved
destination to resend the **same** event. Check one refund entry and, for a
full refund, one release of test stock. Do not retry by starting another
Checkout or refund. Record the attempt ID, event ID and delivery result without
credentials or customer data.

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


## P5-preview: SEPA invoice instead of Stripe card
- Choose `sepa_invoice` in the same checkout; no external payment session or
  email is created. The same browser/attempt/hash returns the same server-total
  invoice/reference; changing payment method or contents is a conflict. The
  invoice cannot reserve stock by itself.
- Download `/api/payment-sandbox/invoice?attempt=<uuid>` using the signed
  owner cookie. The stable one-page PDF says **TEST – NE PAS PAYER**, includes
  a UTC date, synthetic products/amounts and reference `RB-P5-…`, and has no
  valid IBAN/BIC, EPC, real buyer data, VAT rate, or legal invoice/finance event.
  Optional VAT test input must look like `TEST-DE-12345` for the chosen country.
  No live VIES lookup, fiscal rule, reverse-charge claim, bank instructions,
  declared EU standing, or invoice numbering approval is implied.
- The optional, independent Revolut verifier stays OFF by default. It requires
  `HORECA_P5_REVOLUT_SANDBOX=1` on this branch plus a Sandbox
  **transactions:read** key, the v2 webhook signing secret and the exact
  synthetic EUR receiving account UUID via the protected env vars. Do not
  add these in Production or use a live Business key. Do not request
  `simulations:write` for the deployed verifier. No payment initiation,
  payout, credential creation, or transfer function exists in this app.
- A signed v2 `TransactionCreated` or `TransactionStateChanged` webhook to
  `/api/payment-sandbox/revolut-webhook` supplies only a transaction UUID.
  We obtain the authoritative record with read-only
  `GET https://sandbox-b2b.revolut.com/api/1.0/transaction/{id}`; require
  same ID, settled/positive EUR leg on the exact configured receiving
  account, cent-exact fee-free amount and exact matching invoice reference.
  A completed Sandbox-only top-up may be used as an incoming test fixture;
  an authorized operator can consider the distinct
  [Sandbox simulation](https://developer.revolut.com/docs/business/simulate-top-up)
  separately, never using a buyer/verification route or the read-only key.
- The same provider transaction+leg records one test credit. Partial leaves
  the test stock untouched. An exact cumulative payment reserves only in the
  dedicated test database, once; no auto-release. Overpayment, a clerical
  mismatch, or a reversal requires manual reconciliation; a previous
  reservation is not automatically dispatched or released. A reversal
  received before completion prevents a later stale completion from
  re-crediting. Existing list of Stripe refunds is separate.
- Run the local fixture checks before wiring external credentials. On the
  protected Preview, verify idempotent TEST pro forma PDF download from
  two independent browser sessions (no cross-session reads); then have an
  authorized Sandbox operator exercise signed inbound partial, exact, replay,
  overpayment and reversal. No hosted environment, VIES, actual bank
  statement, sales, settlement, or live authentication has been verified
  by the local checks. Stop if an approved isolated account or free access is
  missing; no signup, upgrade, marketing messages or live payments.

Official Revolut references: [v2 webhook signature](https://developer.revolut.com/docs/guides/manage-accounts/webhooks/verify-the-payload-signature),
[retrieving transactions](https://developer.revolut.com/docs/guides/manage-accounts/accounts-and-transactions/retrieve-transactions),
and [Sandbox setup](https://developer.revolut.com/docs/guides/manage-accounts/get-started/prepare-sandbox-environment).
