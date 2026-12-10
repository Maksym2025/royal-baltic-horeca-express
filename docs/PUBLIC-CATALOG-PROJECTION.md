# Public catalog projection — Preview only

This optional provider changes only the anonymous `GET /api/catalog` read path.
It does not replace the authentication, ordering, price/availability or inventory providers.
The buyer-facing controls remain unchanged; projection cards have no usable price or stock.
Keep live ordering closed. A failure returns a generic 503 without consulting the legacy database.

1. Rehearse on an isolated PostgreSQL instance; apply
   `supabase-migrations/0001_public_catalog_projection.sql` only to a dedicated
   catalog database. Do not select an existing commerce or identity database.
   Disable the Data API for a server-only deployment.
2. Create the narrowly scoped database login `horeca_catalog_reader` separately and
   grant it only `horeca_catalog_read`. Only a separate publisher may call
   `horeca_showcase.publish_catalog`. Manage both credentials outside Git. Store
   only approved public editorial fields and media. Do not include stock, prices,
   buyer details or an image proxy that depends on the legacy database.
3. Populate a verified complete snapshot in one publication, with a monotonically
   increasing version and expiration. Replays and older versions are ignored.
   Removing a card from the next version withdraws it atomically. No polling or
   automatic publisher is introduced by this migration.
4. Configure the dedicated project ref, server-only PostgreSQL URL and, if needed,
   its TLS CA certificate. The reader accepts direct:5432 or the shared
   transaction pooler:6543; no query options or unverified TLS. External images
   must be on the one configured independent HTTPS media host without URL tokens.
5. Set `HORECA_PUBLIC_CATALOG_SOURCE=projection` in Preview only. Confirm fresh and
   stale/invalid snapshots via the public API. Leave the existing commerce
   settings untouched. Roll back the read path by clearing this flag; no migration,
   source-table change or reverse import is needed.

This is not a production launch, a migration of identity records or a commercial
sync. Tests are synthetic. Run
`node --test tests/public-catalog-projection.test.mjs`; to also run SQL invariants,
point `HORECA_PROJECTION_TEST_PGLITE_MODULE` at a locally installed PGlite module.

## Closed-store isolation

Selecting the projection enables a default-deny request boundary for the
storefront. Public catalog and product detail reads, static assets and legal
documents stay available. Better Auth's client session check receives an
anonymous result locally; it is not forwarded to the identity database.
Checkout, account, the admin UI, stock, price, support, content and all other
API handlers are disabled in this mode. This prevents a second request from
the storefront from querying legacy Neon alongside the isolated catalog read.

This is an empty-start cutover, not a transfer or deletion of test records.
Re-introduce registration, commercial offers and checkout separately, after
their own acceptance, without copying privileged CRM data into the storefront.
The current production guard is retained; prove the actual branch-scoped
Supabase TLS login and publication flow on Preview before any live switch.
