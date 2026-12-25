# HoReCa Express — объединённый исходный кандидат 25.12.2026

**Не опубликован.** Новая ветка `feat/horeca-contact-customer-assistant-20261225`, не release/PR/main merge. Объединены точные исходные ревизии без перезаписи:

- сохранённый живчат: `e4d2dde9cc2228ad2f3501cd79b885b630407ce7` — [support-chat.md](support-chat.md);
- контактная секция + подвал: `daf98c71e7d5fa9ce9755b10748d4f9e6c5d9f2c` — [contact-footer.md](contact-footer.md);
- клиентский вход/регистрация: remote source `e5eff581787abd96f0770574dd1f05b48e676f68`, exact local commit `a2edd2619f860b64a43f333f2659c619d39c0bd9`, tree `cd1f142b78d3abd9e3120964a85f2f9e85f460dd` — [customer-access-candidate.md](customer-access-candidate.md).

Контакт/подвал сохранены как база; выборочно применён ровно один customer commit. Конфликты только `netlify.toml` и `vercel.json`: сохранены guard checks всех четырёх candidate branches. `app/layout.tsx` и header изменения совместились автоматически, сохранён предыдущий FAQ/подбор. В `main` и текущий Netlify `deploy/netlify-horeca-readonly` ничего не отправлено. Ветка имеет `[skip ci] [skip netlify]`, собственного hosted Preview нет.

## Как посмотреть локально (без секретов, оплачиваемых сервисов и реальных данных)

```sh
npm ci --ignore-scripts --no-audit --no-fund
HORECA_NETLIFY_SHOWCASE=1 HORECA_PUBLIC_FAQ_ENABLED=1 HORECA_SUPPORT_CATALOG_ENABLED=1 HORECA_CUSTOMER_ACCESS_PREVIEW=1 npm run build
HORECA_NETLIFY_SHOWCASE=1 HORECA_PUBLIC_FAQ_ENABLED=1 HORECA_SUPPORT_CATALOG_ENABLED=1 HORECA_CUSTOMER_ACCESS_PREVIEW=1 npm run start -- --hostname 127.0.0.1 --port 4187
```

Флаг Netlify применяется **при сборке и запуске**, т.к. компилируется Next.js. Пустое окружение без real credentials. Главная: прежний магазин + новый контакт с фото (внизу) + footer; header → B2B customer `/account/access` (только preview, поля disabled); кнопка FAQ/подбор, пустая проекция показывает неизвестное, без фиктивного склада. Без `HORECA_CUSTOMER_ACCESS_PREVIEW=1` новый customer link и route закрыты, даже `HORECA_CUSTOMER_ACCESS_ENABLED=1` не открывает реальные auth endpoints в Netlify. Контакт и Subscribe — исключительно локальная проверка демонстрационных данных без отправки и storage. Обычная корзина/checkout, real login/signup/Google, SMS, CRM, почта, заказы и оплата остаются закрыты или неизменены. Owner Root Admin — прежний отдельный маршрут.

## Проверки объединённого исходника

25.12.2026: 80/80 сфокусированных Node-тестов (51 прямых каталожных/FAQ/footer/изоляции/retention, 4 projection, 12 customer Better Auth синтетических, 3 merchandising, 9 Root Admin policy, 1 Root Admin recovery), Next.js full build + TypeScript PASS; targeted ESLint 0 errors, 1 прежний warning относительной навигации `window.location.href` в shop. Root recovery тест использует CJS harness для штатного `next/headers` модуля; первое ESM harness разрешение этого bare specifier не работало, повторный CJS exact test PASS; source не менялся. Browser на той же объединённой Netlify compile-time сборке: 3/3 desktop FR/mobile RU/mobile AR для footer/contact, 5/5 FR/RU/AR/EN/DE customer forms, 13/13 read-only HTTP checks, отдельно 2/2 stacked cross-flow browser checks и 10/10 default-off HTTP boundary checks. Ни одного внешнего запроса, реальной записи, POST из браузера, JS-ошибки; проверены фактические изображения, локальная clipboard/FAQ сохранена из прошлой ревизии, текущий Netlify fallback отказывает неподтверждённому складу, фиктивная price/stock не появляется. Все screenshot проверки локальные; реальный хост, база, почта и Google provider не трогались.

Повторяемые тесты: `tests/contact-footer-browser.py` (порт 4181), `tests/customer-access-browser.py` (порт 4187), `tests/combined-candidate-browser.py` (4187 с preview, 4188 без preview даже при `HORECA_CUSTOMER_ACCESS_ENABLED=1`). Запустить в одной локальной network namespace с указанными портами, Python Playwright, Chromium и `HORECA_CHROMIUM_PATH`; screenshots и JSON сохраняются в gitignored `outputs/*-qa`. Никаких реальных данных.

## Перед новым выпуском

Обязательно согласовать branch/хост и публикацию, не удалять guard автоматически. Проверить реальные read-only данные каталога и Root Admin с авторизованным владельцем; отдельно согласовать настоящую customer БД, SMTP, Google OAuth и verified callback/roles; живые контактные и subscription POST не реализованы и требуют отдельного согласия/антиспама/политики. Не использовать рабочие базы, credentials или данные клиентов для этой проверки. Реальные продажи требуют отдельного checkout/end-to-end admin acceptance и денежных настроек Stripe; эта ветка не включает оплату.

Дополнение CSS: подписка приведена к вертикальному референсу владельца — email в полную ширину, кнопка ниже; mobile сохраняет безопасный горизонтальный отступ от плавающего живчата. После этой правки полная Netlify сборка и 3/3 desktop/mobile/RTL browser regression повторно PASS; дополнительно измерен видимый email placeholder во всех 5 языках на desktop и RU mobile (6/6 PASS). Визуально проверены чистые скриншоты footer desktop/mobile. Никакая логика, API или хостинг не изменены.

## Финальная редакция интерфейса по замечаниям Макса 25.12.2026

Публичные технические метки убраны: каталог честно сообщает, что онлайн-заказы пока недоступны; расчёт консультанта явно ориентировочный, склад не подтверждается; вход показывает короткое «Вход пока недоступен» в закрытом режиме, а не техническую метку. Заголовок входа/регистрации и ссылка «Войти» упрощены; оригинальный кит в белом круге. Сохранены неизменные auth флаги, изоляция и запрет торговли. Contact/Subscribe — теперь только пользовательский mailto draft на опубликованный sales email, без отправки/хранения сайтом. Для Subscribe обязательно явное согласие, статус не объявляет подписку оформленной. Compact footer: иконки соцсетей слева, пять строк часов в центре и вертикальный Subscribe справа, под ним каталог/email. Legal сохранён. См. последний раздел [contact-footer.md](contact-footer.md).

Локальная Netlify сборка PASS, проверены 5/5 браузерных конфигураций FR/EN desktop и RU/DE/AR mobile/RTL: компактный footer, 5 icon-only ссылок и 5 строк часов, круглый логотип, валидированные `mailto` contact/subscribe (перехвачены до открытия клиента, 10 черновиков, 0 отправок, consent обязателен), отсутствие публичной технической лексики, ноль POST/внешних запросов/JS-ошибок. Изменённые focused тесты пройдены. Флаги хостинга/Pod/БД не затрагивались. Настоящие каналы SMTP, Google, база, Stripe, работа внешней почтовой программы и доставка писем не проверены и не активированы.

## Согласованный выпуск на существующем Netlify
Владелец 25.12.2026 разрешил публикацию оформления, попросил сохранить волну и добавить b2b@royal-baltic.eu. Волна сохраняет оригинальный SVG, увеличена до 60 px. В подвале оба адреса. Только при сборке существующей production-ветки Netlify включаются визуальный вход и каталог-консультант; вход остаётся отключённым для реальной регистрации, формы — локальные черновики, заказы/оплата закрыты. Предыдущий deploy: 3328ebe02215592d638744b0b41aa43dc1cff18d; домен, Vercel, main и реальные данные без изменений.

Первый deploy d325eff6 не прошёл установку: pnpm minimumReleaseAge отклонил nodemailer 11.2.0, опубликованный только 25.12. Из визуального выпуска исключена неиспользуемая SMTP-зависимость, оба package-файла возвращены к точной предыдущей опубликованной версии. Runtime принимает только режим закрыт/чтение; доставка без явно внедрённого offline fixture невозможна. Полный код реальной интеграции SMTP и Google сохранён в e57e7b2417b92d9821bf35023f1e739e3935b212. Защита minimumReleaseAge не менялась.

## Всплывающая регистрация по запросу 25.12
Визуальная регистрация автоматически открывается по центру главной страницы Netlify при первом открытии в данной вкладке. Существующая форма переиспользуется; лёгкое затемнение, полупрозрачная стеклянная карточка, круглый кит, закрытие крестиком/Escape/клик за границей, каталог без обязательной регистрации. Показ запоминается только в sessionStorage данной вкладки; никаких персональных данных или трекеров. Страница входа остаётся отдельной; поля и Google заблокированы до реального подключения. Никаких изменений DNS, Supabase Root Admin, checkout, Stripe или Vercel.
