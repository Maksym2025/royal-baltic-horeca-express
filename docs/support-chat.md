# HoReCa Express public FAQ chat — preview only

This first release intentionally runs the response rules in the existing React client. It adds no external chat vendor, network request, new package, model, customer account requirement, database, or browser storage. The current conversation stays in memory; reload clears it. The widget is available on the home, catalog, product and recipe pages. It is not injected in account, cart, checkout or staff screens.

For local review use the pinned dependencies and run:

```sh
npm ci
HORECA_SUPPORT_CHAT_ENABLED=1 npm run dev
node --test tests/support-chat.test.mjs
```

The widget is on by default on the allowlisted storefront routes. Set HORECA_SUPPORT_CHAT_ENABLED=0 to disable and redeploy. No database or infrastructure action is required for the FAQ widget.

The FAQ uses public facts from the store's existing copy. To update it, edit `lib/support/faq.ts` in all five locales and add a focused test. The catalog and order-status buttons route to existing screens; the assistant itself has no access to live inventory, orders, prices, payment data, Valerka, CRM or Kaneo. A handoff is an explicit email link to the address already published in the footer, not a live transfer or an automatic email. A chat transcript is not attached.

A possible second phase is a separate, optional local inference fallback with a server-side allowlist restricted to reviewed public articles, resource/traffic budgets, and tests for fabricated prices/stock. It is not part of this preview. With no suitable reference the present widget offers rephrasing or commercial contact rather than inventing an answer.
