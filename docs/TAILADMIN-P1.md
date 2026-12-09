# HoReCa Express · TailAdmin P1

Baseline and rollback: HoReCa Express main 39220f996f07256c4ef61c03226208bfbe230455, [baseline Vercel deployment](https://vercel.com/maksym2025s-projects/royal-baltic-horeca-express/8jnycr4kYDLMD8Et6aTnzGp3eqph). Build success does not establish active commercial settings or live DB access. For a later approved release, restore the verified previous deployment and revert the exact release commit. No schema or DNS change in this patch.

## Audit

- Existing app: Next 16.3.4, React 19.2.6, Tailwind 4.2.1, Better Auth 1.7.19, PostgreSQL/Neon through Drizzle. Keep existing lockfile and theme. [TailAdmin Next.js Free, 8075866](https://github.com/TailAdmin/free-nextjs-admin-dashboard/tree/8075866c23d1841508ea0eb57cc861781a2fe28d) uses newer Next/React plus ApexCharts and TanStack Table. Adapt its metric card and status pill conventions without copying template authentication, charts, demo data, sidebar or dependencies. The [Tailwind HTML alternative](https://github.com/TailAdmin/tailadmin-free-tailwind-dashboard-template/tree/edc46adc78e44ff8ffa6d9d72c8554aff2eb9440) was considered, not imported. [TailAdmin MIT notice](licenses/TailAdmin-MIT.txt).
- /admin requires existing server-side Admin. Unified mode continues redirecting to CRM. The dashboard API cannot read legacy totals when Core is enabled. No duplicate operations panel, write route, widened staff access or second authentication engine. CRM remains authoritative for unified orders (OMS), approvals, reserves/dispatch and Finance/Treasury. The isolated Warehouse browser lab is not an authoritative inventory source. The channel database principal cannot be reused for cross-company staff reporting.
- /account and /account?view=orders retain session, approval and company scope for order history; Core still scopes results to the buyer subject. Core profile is read-only and directs buyers to their account manager; the standalone profile retains its existing edit path. An unset delivery date is labeled, not guessed. Repeat order still fills the cart without submission.
- No changes to public catalog, checkout, inventory, dispatch, payment gates, separate B2B website, environment variables, or production domains. The shop must not be opened by this release.

## Dashboard definitions
Last 7, 30 or 90 Berlin calendar days, including the current part of today. Window is inclusive start/exclusive query time, with DST calculated in PostgreSQL. Orders, net amount and average include non-cancelled EUR orders; net value is **not** recognized turnover/cash. Average is null for zero orders. New buyers are companies with their first eligible order in the window. Repeat buyers have ordered in the window and had at least two eligible orders by its end, so the two groups can overlap. The recent list may show cancelled orders with their explicit status. Staff API returns no delivery address, email or payment details for these rows.

Only a legacy standalone admin can read these figures; unified reporting must be implemented in CRM against scoped staff-authorized data if owner wants this same card set there. No fake production numbers are shown. Dec 9 signed-out check of the stable storefront returned HTTP 307 from /admin to the CRM sign-in, confirming unified routing on the existing deployment.

## Acceptance
1. Confirm baseline and exact candidate commit; actual /admin must reject an unauthenticated visitor and a buyer. Unified /admin remains owned by CRM. To exercise legacy dashboard use the approved synthetic stand and its existing staff sign-in; do not bypass authentication.
2. On synthetic data, compare amounts and counts over distinct periods and check an empty period. No real orders or payments. Check screenshots ~1440 and ~390.
3. See buyer panel/history from allowed account, no other B2B company's orders; test repeat only into local cart, do not submit checkout.
4. Approval follows a protected Preview. No merge or Production publish before owner accepts. The brief received stops after “Повтор…”; further admin sections and metric semantics beyond those visible are unconfirmed.
