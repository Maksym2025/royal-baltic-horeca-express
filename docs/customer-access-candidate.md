# Покупательский вход и регистрация HoReCa Express — исходный кандидат 25.12.2026

**Не выпуск.** Основа — проверенный source-only chat candidate e4d2dde9cc2228ad2f3501cd79b885b630407ce7. Отдельная карточка в стиле присланного макета (тёмное стекло, вкладки вход/регистрация, почта, пароль, Google) на существующей морской фотографии, с оптимизированным оригинальным синим китом и золотой короной из `1Logo.jpeg` (original SHA256 bce7db0575a8f20ebcfc74c32c41eaf1b6502e191f553d20158380f5436d88ca). Сам скриншот-референс не включён в репозиторий. Пять локалей, RTL, локализованные privacy/help link, отсутствие выдуманной формы Apple.

## Три состояния

- По умолчанию новые route/link выключены.
- `HORECA_CUSTOMER_ACCESS_PREVIEW=1` открывает **только** отдельную страницу `/account/access` (GET/HEAD) с честным статусом «предпросмотр», вкладками и disabled inputs/buttons. Она не читает и не отправляет credentials, не создаёт account, сессию, компанию, заказ или оплату. В Netlify read-only существующие `/account`, auth POST, OAuth callback, checkout, orders остаются закрыты; Supabase Root Admin login и его cookie/политика не тронуты.
- `HORECA_CUSTOMER_ACCESS_ENABLED=1` — будущий customer mode только в отдельно согласованной **неизолированной** среде с полным набором конфигурации. Изолированная projection/Netlify передача и Vercel production никогда не активируют настоящий вход этим флагом. Не применять флаг к рабочему сайту; изменение этой границы требует отдельной приёмки.

Существующие покупательские идентичности — Better Auth в PostgreSQL `customer_auth` / Neon. Supabase Auth текущего магазина обслуживает только владельца с точным id/email; его пароль, ключ, проект и сессия не используются для customer login. Новая регистрация не даёт B2B approval: прежние `requireUser`, `requireRestaurant`, role check и membership/approval остаются авторитетными. Политика customer не открывает legacy admin, каталог checkout, заказы или Root Admin. Нет миграций/новых БД.

## Подготовленный future connected адаптер

Только в отдельной разрешённой тестовой среде с существующим изолированным customer PostgreSQL: `DATABASE_URL`, `BETTER_AUTH_SECRET` (достаточная длина), `BETTER_AUTH_URL` — один проверенный origin (HTTPS, исключение только loopback HTTP для разработки). Для Vercel Preview — точный собственный hostname. Не копировать старый secret, настоящий домен или admin Supabase creds в браузер/код.

- Email: отдельно согласовать существующую почтовую инфраструктуру с TLS 465 и проверенным отправителем, server secrets `HORECA_CUSTOMER_SMTP_HOST`, `HORECA_CUSTOMER_SMTP_FROM`, `HORECA_CUSTOMER_SMTP_USER`, `HORECA_CUSTOMER_SMTP_PASSWORD`. Бесплатная Nodemailer библиотека — транспорт, не новый платный сервис. Без этих настроек email method отключён. Без доставки ссылки подтверждения нет объявления входа. Better Auth требует подтверждение email, signup не создаёт сессию, verify callback тоже не входит автоматически. После подтверждения вход обычным паролем; при необходимости отдельная явная кнопка повторной отправки. Локальный URL для callback фиксирован, токен генерирует и проверяет Better Auth. Письмо содержит только назначение, ссылку и срок на FR/EN/DE/RU/AR, без коммерческих данных.
- Google: существующие server-only `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — только после отдельного согласия владельца. Точный redirect URI `<проверенный origin>/api/auth/callback/google`; origin в trustedOrigins только один, никаких wildcard. State/PKCE и проверку verified identity выполняет Better Auth; account linking отключён в кандидатном режиме. Cookie prefix `rb-customer`, HTTPS Secure. На read-only Google не направляет ни в Google, ни в callback.
- Candidate API дополнительно проверяет same-origin POST и fixed callback allowlist, отказывает роли и Identity overrides, limit body 32 KB, email signup 3/min, signin 10/min, Google 8/min, resend 3/min. Это настройки отдельного кандидата; обычная политика auth при выключенных флагах не меняется. Локальные rate-limits в serverless не доказывают распределённый предел: перед использованием отдельно подтвердить доверенный IP/reverse proxy, распределённый антиспам и реальные ограничения mail relay.
- Password reset из reference не имитируется: показана опубликованная ссылка поддержки; отдельная self-service password recovery не входит в этот кандидат. Не подключать owner reset к клиентскому экрану.

## Воспроизведение без реальных данных

```sh
npm ci --ignore-scripts --no-audit --no-fund
mkdir -p outputs/customer-access-qa
./node_modules/.bin/esbuild tests/customer-access.test.ts --bundle --platform=node --format=esm --packages=external --outfile=outputs/customer-access-qa/customer-access.test.mjs
node --test outputs/customer-access-qa/customer-access.test.mjs
npx tsc --noEmit
HORECA_NETLIFY_SHOWCASE=1 HORECA_CUSTOMER_ACCESS_PREVIEW=1 npm run build
HORECA_NETLIFY_SHOWCASE=1 HORECA_CUSTOMER_ACCESS_PREVIEW=1 npm run start -- --hostname 127.0.0.1 --port 4187
```

Команды запускаются в отдельной копии без real env. В synthetic тесте actual Better Auth используется только memory adapter и injected delivery callback, внешние OAuth fetch блокируются. В браузере не вводить реальные реквизиты. Сначала открыть home, найти ссылку кабинета; перейти на `/account/access`, переключить Sign in/Sign up, язык и RTL; убедиться, что ни кнопка Google, ни поля/submit в preview не производят POST. Напрямую проверить отказ /account, auth POST и Google callback, сохранённый Root Admin login.

**Перед реальным выпуском:** проверить существующий customer database binding/schema/roles и mail sender/Google OAuth на отдельном защищённом стенде с согласованным тестовым получателем. Проверить доставленный signed-link, неверный/истёкший токен, реальный OAuth callback и повторный state, cookie/session sign-out, role isolation, B2B membership approval и отдельные legal/privacy/rate-limit требования. Не создавать живых клиентов/заказы и не открывать read-only границу только ради проверки формы. Отдельно согласовать выпуск.

Изменённые Vercel/Netlify guards не дают этой ветке запустить hosted build; не удалять guard до отдельного решения. Нет выполнения migrations, VPS операций, Google/SMTP настройки, merge или деплоя.

## Приёмка 25.12.2026 (локальная)

- 12/12 candidate Node-тестов: отдельные флаги, callback guard, role/root isolation, отсутствие ложного успеха, доставка сообщения только injected, реальный Better Auth sign-up/verify/sign-in в memory adapter (неверный токен не подтверждает email), Google initiation и callback на полностью синтетическом mock token endpoint; неизвестный и повторный state не создают новую сессию. Не проверены реальные Google account/consent и SMTP acceptance.
- 29/29 прежних регрессий: read-only isolation, support/FAQ/assistant, отдельная store-admin policy/recovery; TypeScript и targeted lint, Next build (29 static generated, dynamic routes) PASS.
- 5/5 browser configurations: FR desktop 1440×900, RU/AR/EN/DE mobile 390×844; видимый вход из header, загрузка настоящего logo/photo, переход между вкладками, доступные labels, disabled email/password/Google, RTL, без horizontal overflow, внешних запросов, POST и JS errors. Просмотрены реальные скриншоты. 13/13 HTTP checks; отдельная проверка default-off — новый link отсутствует, /account/access, /account и Google callback закрыты, Root Admin login остаётся доступен отдельно.
- Для повторного visual QA (в том же network namespace, где локальная копия слушает 127.0.0.1:4187): `HORECA_CHROMIUM_PATH=/path/to/headless-chromium python tests/customer-access-browser.py`. Скриншоты и browser-results.json сохраняются в gitignored `outputs/customer-access-qa`; никакие реальные ключи и данные не нужны. Локальные процессы QA остановлены.
