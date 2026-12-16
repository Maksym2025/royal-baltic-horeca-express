# HoReCa Express · Recovery Audit · 16.12.2026

База main ad10c1e. Инвентарь до начала изменений — 129 коммитов во всех локальных ссылках, PR №1–10, 66 записей Vercel. Отдельно проверены royal-baltic.com (Cloudflare, заглушка Website is in Development) и royal-baltic-horeca-express.vercel.app (витрина с капитаном без корзины, GET /api/catalog → HTTP 200 и []). Это разные ответы. Домен и DNS не изменялись. Пустая выдача не доказывает отсутствие товаров в учётной системе.

| Функция | Историческая версия | Текущее состояние | Причина утраты | Решение | Статус восстановления |
|---|---|---|---|---|---|
| Баннер | 8445d0c, 39220f9 | Есть в Vercel, отсутствует на домене | Домен отдаёт отдельную страницу | captain-clean.jpg, короче текст, 4 преимущества, CTA | Preview |
| Витрина | 5d548d6, c708364, c97413f | Публичный список пуст | 58044ae перевёл чтение на отдельную проекцию. Причину пустого набора нужно проверить у издателя данных | Тестовый ассортимент с разными статусами | Preview, коммерческие данные не подтверждены |
| Цена и склад | b33b081, 09848b7 | Проекция возвращает ноль и out_of_stock по замыслу | Нет согласованного провайдера продажи | Разделены цена коробки, цена за кг, доступное количество и статус | Тестовый сервер |
| Корзина | e8554e0, PR №5 | На главной скрыта | c5f1dd1 ввёл !showcase и displayOnly, PR №8 добавил showcaseOnly | Счётчик, панель, пересчёт, хранение между загрузками | Preview |
| Checkout и кабинет | PR №4, №5 | Закрыты в Production | PR №8 блокирует запись через proxy. PR №10 даёт отдельный доступ администратору, не покупателю | Отдельный POST только в Preview, локальная история | Нет боевого заказа |
| Платёж | PR №9 | Sandbox в отдельной ветке | Не вошёл в main | Отказ 402 и предоплата по счёту без списания | Реальный шлюз не проверен |
| Поддержка | 16697b2, 350412b | SupportChat выключен для showcaseOnly | Режим изоляции. JivoChat в main не найден | Вернуть FAQ на товар, каталог и checkout | Встроенная справка. Живой оператор не подключён |
| Юридические страницы | PR №6 | Сохранены | Запросы данных закрыты изоляцией | Сохранены маршруты, обращение через email без записи | Preview |

## История PR

- [№1](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/1) · open · Add single-use administrator invitation and password setup
- [№2](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/2) · open · Add dedicated admin sign-in and safe Preview auth origins
- [№3](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/3) · open · Build public HoReCa shop with prices, carton basket and cold-chain filters
- [№4](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/4) · merged · Connect HoReCa storefront to shared Commerce Core with isolated customer authentication
- [№5](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/5) · merged · Open storefront: sea-inspired design, public pricing and guest basket
- [№6](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/6) · merged · HoReCa Express: branding, B2B legal pages and cookie settings
- [№7](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/7) · open · HoReCa Express TailAdmin P1: dashboard and B2B cabinet
- [№8](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/8) · merged · Isolate the public HoReCa catalog data source
- [№9](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/9) · open · P5: Stripe Sandbox and SEPA invoice checkout
- [№10](https://github.com/Maksym2025/royal-baltic-horeca-express/pull/10) · merged · HoReCa: TailAdmin store dashboard and Supabase Root Admin entry

## Исторические Preview

GET главной через Vercel с доступом владельца. Код 200 подтверждает выдачу страницы. Оформление на старых сборках не запускалось. Для версий с 503 дополнительно сверены сохранённые в Git исходники на SHA, без повторного запуска устаревших сервисов. Один деплой без SHA. В Git сравнивались AppHeader, Storefront, proxy и этапы смены источника данных.

| Preview | SHA | Ветка | HTTP |
|---|---|---|---|
| [j6ehjggi3](https://royal-baltic-horeca-express-j6ehjggi3-maksym2025s-projects.vercel.app) | 1ec88fa | feature/p5-payment-sandbox | 503 |
| [kr00ksyas](https://royal-baltic-horeca-express-kr00ksyas-maksym2025s-projects.vercel.app) | 054f870 | feature/p5-payment-sandbox | 503 |
| [h34idmdws](https://royal-baltic-horeca-express-h34idmdws-maksym2025s-projects.vercel.app) | c3470a4 | feature/horeca-store-admin-supabase | 200 |
| [pym52241y](https://royal-baltic-horeca-express-pym52241y-maksym2025s-projects.vercel.app) | d63018a | feature/horeca-store-admin-supabase | 200 |
| [gsj1s3vud](https://royal-baltic-horeca-express-gsj1s3vud-maksym2025s-projects.vercel.app) | 028eeba | feature/horeca-store-admin-supabase | 200 |
| [iq88wm2jl](https://royal-baltic-horeca-express-iq88wm2jl-maksym2025s-projects.vercel.app) | 2ce13fe | feature/horeca-store-admin-supabase | 200 |
| [npe78fksu](https://royal-baltic-horeca-express-npe78fksu-maksym2025s-projects.vercel.app) | 412a67e | feature/p5-payment-sandbox | 503 |
| [f6k0l911x](https://royal-baltic-horeca-express-f6k0l911x-maksym2025s-projects.vercel.app) | 237fe5f | feature/p5-payment-sandbox | 503 |
| [6wt6tgalc](https://royal-baltic-horeca-express-6wt6tgalc-maksym2025s-projects.vercel.app) | 4347228 | feature/supabase-public-catalog | 200 |
| [hatzy7ygc](https://royal-baltic-horeca-express-hatzy7ygc-maksym2025s-projects.vercel.app) | ac8e53e | feature/supabase-public-catalog | 200 |
| [3cm4byglx](https://royal-baltic-horeca-express-3cm4byglx-maksym2025s-projects.vercel.app) | 8b3c4fa | feature/supabase-public-catalog | 200 |
| [hj6lt9257](https://royal-baltic-horeca-express-hj6lt9257-maksym2025s-projects.vercel.app) | fadb5fa | feature/supabase-public-catalog | 200 |
| [f57cu9rhd](https://royal-baltic-horeca-express-f57cu9rhd-maksym2025s-projects.vercel.app) | fadb5fa | feature/supabase-public-catalog | 200 |
| [gny5d6fm0](https://royal-baltic-horeca-express-gny5d6fm0-maksym2025s-projects.vercel.app) | b53ed41 | feature/supabase-public-catalog | 200 |
| [g1m5g8rcc](https://royal-baltic-horeca-express-g1m5g8rcc-maksym2025s-projects.vercel.app) | 00179c6 | feature/tailadmin-p1 | 200 |
| [jv3f3hx03](https://royal-baltic-horeca-express-jv3f3hx03-maksym2025s-projects.vercel.app) | 8072467 | feature/tailadmin-p1 | 200 |
| [puxpmptzm](https://royal-baltic-horeca-express-puxpmptzm-maksym2025s-projects.vercel.app) | c9b99b8 | feature/tailadmin-p1 | 200 |
| [5rrpyjm5t](https://royal-baltic-horeca-express-5rrpyjm5t-maksym2025s-projects.vercel.app) | c8626a6 | feature/horeca-branding-legal-gdpr | 200 |
| [iwi1h1gwh](https://royal-baltic-horeca-express-iwi1h1gwh-maksym2025s-projects.vercel.app) | 3068a78 | feature/horeca-branding-legal-gdpr | 200 |
| [mg5dgbpls](https://royal-baltic-horeca-express-mg5dgbpls-maksym2025s-projects.vercel.app) | — | — | 200 |
| [hcgex36u1](https://royal-baltic-horeca-express-hcgex36u1-maksym2025s-projects.vercel.app) | a9dfc0b | feature/public-market-redesign | 200 |
| [9do3i3wpy](https://royal-baltic-horeca-express-9do3i3wpy-maksym2025s-projects.vercel.app) | a9dfc0b | feature/public-market-redesign | 200 |
| [7avlw7bhf](https://royal-baltic-horeca-express-7avlw7bhf-maksym2025s-projects.vercel.app) | 6de5b84 | feature/public-market-redesign | 200 |
| [9hrtw723y](https://royal-baltic-horeca-express-9hrtw723y-maksym2025s-projects.vercel.app) | de46d3c | feature/public-market-redesign | 200 |
| [2be5p9wra](https://royal-baltic-horeca-express-2be5p9wra-maksym2025s-projects.vercel.app) | 044aadb | feature/public-market-redesign | 200 |
| [qbny6otfr](https://royal-baltic-horeca-express-qbny6otfr-maksym2025s-projects.vercel.app) | 0cc2139 | feature/public-market-redesign | 200 |
| [8nko1ohg5](https://royal-baltic-horeca-express-8nko1ohg5-maksym2025s-projects.vercel.app) | 0cc2139 | 0cc21399fa44b2700e3e8cfec8ea5ba74bbd5606 | 200 |
| [arzvajvx5](https://royal-baltic-horeca-express-arzvajvx5-maksym2025s-projects.vercel.app) | 671e383 | feat/app-screen-mockups | 200 |
| [jeqovm90l](https://royal-baltic-horeca-express-jeqovm90l-maksym2025s-projects.vercel.app) | e213840 | feat/admin-login-reviewed | 200 |
| [78ipldkxe](https://royal-baltic-horeca-express-78ipldkxe-maksym2025s-projects.vercel.app) | a97831d | feat/admin-invitation | 200 |

## Дизайн

В Arena изучены ProductCard, ProductDetail, Catalog, CartDrawer, Hero, Carousel, ChefSelection, Featured, checkout, globals.css, store и i18n. Взяты визуальная иерархия карточки, управление коробками, фото с отметкой температуры, выдвижная корзина, обзор заказа. Статичная подборка вместо автоматической прокрутки. Seed, аккаунты, правила НДС и оплаты Arena не импортировались.

Product Design и UI/UX Designer использованы для аудита пути покупателя, сетки, доступности и состояний. Реализация в существующих Next.js, React и Lucide. Доступны Figma MCP и инструменты дизайн-систем, но исходный Figma-файл проекта не обнаружен, макет в Figma не создавался. Сравнение в Chromium через Playwright, аудит axe-core. Изображения из public/images и public/recipes проекта.

Палитра #0c264b, #065bc5, #f6f8fb, #087044. Fraunces на баннере, Instrument Sans в интерфейсе. Контейнер 92% до 1360 px, сетка 4/3/2/1, шаг 20/14 px. Отдельные состояния наличия, ожидания без выдуманной даты, отказа, рассогласования цены, пустой корзины и заказа без оплаты. Нативный dialog, Escape, видимый фокус, текстовые статусы. На телефоне поиск во второй строке, чат закреплён в шапке.

## Корректировка по двум скриншотам владельца · PR №11

Восстановлены шапка с категориями, поиском, входами и итогом корзины, полноразмерный баннер с исходными подписями и четырьмя преимуществами. Подвал сохранён. Плавающий FAQ возвращён вниз. После баннера идут карусель улова, предложение недели при наличии доступной позиции со скидкой, оптовый каталог и тёмная подборка шефа. Товар содержит описание и артикул. Классификация по виду продукта, температуре и способу обработки выполняется независимо. Поддерживаются общий фильтр копчёных товаров и два вида копчения.

Для тестовых карточек добавлены изображения, опубликованные Royal Baltic на royal-baltic.eu (dorade, mackerel, salmon-fillet, fish-fillet, rb-hke-i21 и rb-her-q30), и иллюстрация горячего копчения из 044aadb. Атрибуция Christopher Bertram, CC BY-SA 3.0, в public/images/coming-smoked-herring.LICENSE.md и в карточке. Эти фотографии не подтверждают фактическую партию, обработку или доступность. Актуальность условий в историческом баннере требует подтверждения перед выпуском.
