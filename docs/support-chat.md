# HoReCa Express public FAQ and separate staff handoff

The FAQ is a deterministic storefront guide, not a model or a customer-data search. It matches language-aware terms to reviewed public text, then shows plain text and an allowlisted link. When there is no clear match, it says it cannot answer reliably. The question stays in browser memory; reload clears the transcript.

## Edit published FAQ copy in Obsidian

1. In Obsidian, use the separate `Horika Express Wiki` folder for public storefront answers. Start by copying `showcase-faq.md` from the repository’s `content/Horika Express Wiki/`.
2. Edit the public text in Obsidian. Copy only the approved Markdown note(s) to that same-named repository folder; never sync a vault, `.obsidian` settings, attachments, or drafts. This repository is public: review before pushing, even to a draft branch.
3. Review the Markdown and allowlist diff in a pull request. The compiler accepts only the exact filenames in `scripts/compile-public-support.mjs`; currently that is only `showcase-faq.md`. It can read multiple separately approved files listed there. Extra notes do not become FAQ sources just by appearing in the folder.

Each topic must appear once across all approved notes with all five locales (FR/DE/EN/RU/AR). The compiler rejects duplicate or unrecognized topics, HTML, inline link syntax and URLs in the answers. Links are owned by the storefront code. The built storefront neither reads Obsidian or private notes nor connects to CRM or Valerka to answer FAQ questions.

```sh
npm run support:compile
node --test tests/support-chat.test.mjs tests/compile-public-support.test.mjs
```

Commit the reviewed Markdown and the generated client module together. `npm run build` checks that the generated module is current. Do not copy any private commercial text, customer data, supplier details, bulk vault exports, draft terms, or unconfirmed prices/availability into the source. Add or change classification terms in `lib/support/faq.ts` separately and test realistic phrasings and ambiguous questions.

## Read-only showcase

Set `HORECA_PUBLIC_FAQ_ENABLED=1` in the preview environment to test the FAQ on the isolated showcase. This opt-in defaults off. The overall kill switch remains `HORECA_SUPPORT_CHAT_ENABLED=0`. The chat is shown only on allowed public pages. In the showcase it has no manager button, never calls a backend, and sends visitors only to the catalog anchor or published commercial email. The answers explicitly say when ordering, registration, or payment is not open and do not claim delivery coverage, live stock, payment confirmation, or access to a customer's orders.

The existing manager handoff is a separate, optional non-showcase function behind `HORECA_CONSULT_ENABLED=1` and its own server authorization. It is not a FAQ knowledge source. Showcase isolation and its blocked POST routes are unchanged, even if the manager flag is set.

## Guided catalog assistant (source-only candidate, 2026-12-25)

Candidate base: Netlify `deploy/netlify-horeca-readonly` at `3328ebe02215592d638744b0b41aa43dc1cff18d`. Reuses the existing modal, FAQ and Netlify display projection. No private demo assets or product data were copied.

- The additional tab, enabled only by `HORECA_SUPPORT_CATALOG_ENABLED=1` alongside the existing FAQ opt-in, searches public product name/SKU across the five locales, filters categories and compares up to two products. It is scoped to the Netlify showcase or clearly marked synthetic rehearsal; all other storefronts retain the existing FAQ.
- Server sanitization (`lib/support/catalog-projection.ts`) takes only the approved storefront display fields. Netlify's reader grants **boolean display availability only**, not physical quantities. A missing row does not imply zero inventory. No synthetic default pack, minimum, price or stock becomes a public commercial fact. The already validated merchandise read is shared in the React request-local cache; no new API, poll, table, DB role or connection.
- The user can enter whole cartons or exact matching kg. A carton estimate rounds the published EUR cents/kg × grams to cents in line with storefront pricing; the combined estimate compares to the €200 goods net target (VAT and delivery on top; discounts not computed). This is an indicative calculation, not a quotation, checkout rule or stock reservation. Non-whole boxes, below-product minimum, unavailable/expected stock and excessive stock in **explicit synthetic rehearsal** block the request draft. In public mode an unknown physical count is always called out, even with display availability marked true. Missing prices never produce a calculated total. Missing pack/MOQ directs the user to sales. A below-total-target inquiry is not an order and includes the shortfall.
- The draft is plain local browser text, timestamped display snapshot, optional country only, no personal fields, clipboard on explicit click, no sending, no persistent storage, no LLM, CRM, external provider, API or order writes. The existing email link does not send automatically. Refresh the page to renew the displayed snapshot; the manager must confirm actual stock, destination, delivery cost/date, VAT and prices independently. No production inventory or order workflow is claimed.
- No public hosting, merge or deployment from this source-only branch. Vercel branch guard and Netlify skip guard are explicit; remove candidate-only deployment guards only for a separately approved release. Existing storefront POST restrictions and global FAQ kill switch stay intact. The original FAQ Markdown allowlist is unchanged.

### Local acceptance (no credentials)

```sh
node --test tests/support-catalog-assistant.test.mjs tests/support-chat.test.mjs tests/compile-public-support.test.mjs
./node_modules/.bin/esbuild tests/support-catalog-projection.test.ts --bundle --platform=node --format=cjs --outfile=/tmp/horeca-support-projection.cjs
node --test /tmp/horeca-support-projection.cjs
HORECA_LOCAL_REHEARSAL=1 HORECA_PUBLIC_FAQ_ENABLED=1 HORECA_SUPPORT_CATALOG_ENABLED=1 npm run build
HORECA_LOCAL_REHEARSAL=1 HORECA_PUBLIC_FAQ_ENABLED=1 HORECA_SUPPORT_CATALOG_ENABLED=1 npm run start -- --hostname 127.0.0.1 --port 4174
```

Run without actual env credentials, optionally with local network guard. Use 5 kg fictional salmon case and 3 cartons → 15 kg / €223.50; 13 cartons → exceeds fictional stock (12), no draft; roe out of stock, no draft; unknown product → manager contact. Check desktop/390px mobile, RTL, FAQ and copied draft. For an empty/failed public projection: product names stay searchable, pack/minimum/prices unknown and **no fake stock**. Public actual projection acceptance, runtime feature flag changes and hosted rollout require separate owner approval. Do not send real requests or test real orders.

Optional browser regression (requires Python Playwright and local Chromium; no new application dependency): while the synthetic server is listening on 127.0.0.1:4174, run `HORECA_CHROMIUM_PATH=/path/to/chromium python tests/support-catalog-browser.py`. External browser requests and all non-GET/HEAD requests are intercepted and rejected; clipboard comparison, unknown/out-of-stock/excess quantity behavior, 15 kg exact conversion, dialog bounds, Escape/focus and visible result-list height are asserted at 1440×900 FR, 390×844 RU and 390×844 AR. Screenshots and `browser-results.json` are written locally under `outputs/support-catalog-qa` (gitignored).

Acceptance 2026-12-25: final Next production build and targeted TypeScript/ESLint passed; 20 focused Node tests passed (including existing FAQ/allowlist). The synthetic browser regression passed in all three desktop/mobile locale configurations; visual review of screenshots confirmed readable cards, the existing modal position, Arabic RTL and a copyable local draft. No real catalog/warehouse stock, order, checkout or payment was accessed. The actual published Netlify projection remains untested with credentials.
