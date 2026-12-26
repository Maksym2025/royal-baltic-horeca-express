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

## Production catalog assistant

The public Vercel storefront opens the catalog tab on demand and reads the same GET /api/catalog as the shop. Only published names and categories are used. The production projection does not supply approved carton weights, minimums, prices or physical stock. The assistant directs visitors to sales when these facts are missing. An empty published catalog and a catalog service error have distinct messages in all five locales.

The independently deployed Netlify storefront uses its own public merchandising adapter. The shared comparison, quantity and €200 net-goods rules and local draft originate in candidate e4d2dde9. No payment, stock reservation, customer data submission or message delivery is part of this release. On Vercel, HORECA_SUPPORT_CHAT_ENABLED=0 disables the widget, HORECA_PUBLIC_FAQ_ENABLED=0 disables it on the public showcase, and HORECA_SUPPORT_CATALOG_ENABLED=0 disables only catalog mode.
