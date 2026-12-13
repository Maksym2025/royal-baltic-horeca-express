# HoReCa Express — Root Admin on the independent Supabase

This is the next scoped TailAdmin Free step after PR #7. The dashboard styles and
metric-card treatment reuse that MIT-licensed work. The old PR must not be merged
as-is after the catalog migration. Its legacy data adapter and buyer cabinet
are not enabled by this change.

## Scope

From the storefront footer, **Root Admin access** opens `/admin/store/login`.
Only the configured confirmed owner in the dedicated HoReCa Supabase project
can reach `/admin/store`: the server matches both the user UUID and email,
verifies the exact access token with Supabase Auth, and requires a verified
authenticator factor and AAL2. The browser never receives an access token in a
form result or JavaScript. Dedicated Secure, HttpOnly, SameSite cookies have
short lifetimes (5 minutes before TOTP, 15 minutes after). The application does
not store passwords or refresh tokens. Supabase owns password hashing, rate
limits, and factor verification. The supplied key must be publishable, never
a service-role key. Production ignores the preview flag.

The dashboard reads only the existing public-catalog projection through its
narrow PostgreSQL reader. A read failure is explicitly different from an empty
catalog. It shows public cards and categories, not stock, private prices,
customers, order metrics or finance. There is no publish/update action or
additional database; no schema change. CRM/OMS, Warehouse and Finance keep
their existing responsibilities. No order, checkout, payment, stock or
dispatch path is reopened. B2B cabinet migration is a separate acceptance.

## Preview setup (server-side, branch-specific Vercel Preview)

1. Use only Supabase project `rvefhqqlchnqjrnxzpnh`, not RB-ZCode, TestBasa, or
   CRM Neon. In that project's Auth, use the owner's verified account; do not
   copy any existing password, invite new staff or store a secret in Git.
2. The owner must have established a password and enrolled a verified TOTP
   authenticator through supported Supabase Auth APIs in an owner-controlled
   setup flow, with the password and authenticator seed never sent in chat.
   App log-in deliberately refuses a new or unverified factor. Reference:
   https://supabase.com/docs/guides/auth/auth-mfa/totp
3. Set branch-scoped Preview variables `HORECA_STORE_ADMIN_PUBLISHABLE_KEY` (this
   project's publishable key), `HORECA_STORE_ROOT_ID` and
   `HORECA_STORE_ROOT_EMAIL`. Do not set these on unrelated branches. Use the
   already authorized read-only projection credentials for this Preview; do not
   add a publisher, extra admin credential or Neon connection. Do not configure
   Production while testing. The exact branch `feature/horeca-store-admin-supabase`
   always forces projection on Vercel Preview; for a local rehearsal set
   `HORECA_STORE_ADMIN_PREVIEW=1` and `HORECA_PUBLIC_CATALOG_SOURCE=projection`.
4. Sign in via the footer and complete the TOTP step. Check that the dashboard
   shows actual cards or a truthful empty/unavailable state. Sign out and open
   the same URL again. In a separate unauthenticated session check the same
   redirect and confirm that old admin and checkout remain closed. Verify
   both mobile and desktop. No test customer, payment or dispatch is needed
   for this gate.

If Auth or the catalog is unavailable, do not disable auth or fall back to
Neon. Remove the branch-specific Auth settings to disable sign-in, or return to the last
isolated Preview to remove the entry point; retain projection and closed-store guards. The original
Production deployment and domain are unaffected.
