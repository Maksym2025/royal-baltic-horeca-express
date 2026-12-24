# HoReCa Express - Royal Baltic Trade

**Начните здесь:** [Карта проекта / передача разработчику (PROJECT_MAP.md)](PROJECT_MAP.md) — актуальные версии, витрины, админка, проверка заказа и следующие шаги.

Royal Baltic &Co OÜ’s B2B seafood platform for hospitality professionals.
The public commercial opening of the storefront is a separate decision;
a code deployment does not authorize public orders.

Read [implementation and architecture](docs/IMPLEMENTATION.md) for setup, file structure, PostgreSQL migration instructions and production limitations.

```sh
pnpm install
pnpm dev
pnpm build
```

Requires Node >=22.13. Use isolated synthetic data for local and Preview verification. PWA installation requires a supported browser and HTTPS. Do not copy production credentials or modify DNS to test a deployment.
