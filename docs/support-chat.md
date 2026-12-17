# HoReCa Express public FAQ and separate staff handoff

The FAQ is a deterministic storefront guide, not a model or a customer-data search. It matches language-aware terms to reviewed public text, then shows plain text and an allowlisted link. When there is no clear match, it says it cannot answer reliably. The question stays in browser memory; reload clears the transcript.

## Edit published FAQ copy in Obsidian

Open or copy only `content/public-support/showcase-faq.md` for editing, not a whole vault. Review the exact public Markdown diff before copying it into the storefront repository. The compiler reads that single named file, requires the existing topic keys and all five locales (FR/DE/EN/RU/AR), and rejects HTML, inline link syntax and URLs from answer text. Links are owned by the storefront code. It does not read Obsidian, remote files, private notes, CRM, or Valerka at runtime.

```sh
npm run support:compile
node --test tests/support-chat.test.mjs
```

Commit the reviewed Markdown and the generated client module together. `npm run build` checks that the generated module is current. Do not copy any private commercial text, customer data, supplier details, bulk vault exports, draft terms, or unconfirmed prices/availability into the source. Add or change classification terms in `lib/support/faq.ts` separately and test realistic phrasings and ambiguous questions.

## Read-only showcase

Set `HORECA_PUBLIC_FAQ_ENABLED=1` in the preview environment to test the FAQ on the isolated showcase. This opt-in defaults off. The overall kill switch remains `HORECA_SUPPORT_CHAT_ENABLED=0`. The chat is shown only on allowed public pages. In the showcase it has no manager button, never calls a backend, and sends visitors only to the catalog anchor or published commercial email. The answers explicitly say when ordering, registration, or payment is not open and do not claim delivery coverage, live stock, payment confirmation, or access to a customer's orders.

The existing manager handoff is a separate, optional non-showcase function behind `HORECA_CONSULT_ENABLED=1` and its own server authorization. It is not a FAQ knowledge source. Showcase isolation and its blocked POST routes are unchanged, even if the manager flag is set.
