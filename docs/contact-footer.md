# HoReCa Express — контактная секция и подвал, 25.12.2026

Кандидат исходников поверх сохранённого живчата `e4d2dde9cc2228ad2f3501cd79b885b630407ce7`. Действующая ветка Netlify и `main` не изменяются. Контактная секция только на `/`; подвал общий. Существующий header, каталог, корзина, Customer Auth, API и живчат не изменены.

## Визуал

- `public/images/contact-captain-salmon.webp`: точное предоставленное владельцем изображение `Седой капитан с серебряным лососем(1).png` (1942×809, 2 570 142 байт, SHA-256 `93efa7b0213ed31ced80064c009bad551c16e741d8e88cc3f461a81b744c0adb`). Конвертация PNG → WebP Q84, без обрезки, генерации или ретуши, 146 608 байт, SHA-256 `a262bbc64c196f0f64b27aaf5f0fc4485e0321f5ce71fc54c3e8c7678ee745bf`. Исходник в репозиторий не копируется. В фон берётся полная морская сцена; второй предоставленный вариант с прозрачным фоном и скриншоты использованы только для сравнения/UX.
- Desktop: форма слева на затемнённом фоне, капитан/лосось справа без перекрытия. Mobile: фото отдельным верхним блоком, форма ниже. Адаптация RTL сохраняет направление текста, поля и физическое расположение фото. Все новые подписи и статусы переведены на FR, EN, DE, RU, AR.
- Подвал сохраняет существующее изображение `footer-vessel.jpg`, перемещённое вверх и над соцсетями; по центру часы Пн–Пт 09:00–18:00 и подписка. Юридическая навигация, настройки cookies, каталог, контакты, существующая Root Admin доступность сохранены. Старые юридические документы остаются в прежних языках.

## Контакты и соцсети

На 25.12.2026 в HTML официальной страницы `https://royal-baltic.eu/home?lang=ru` (HTTP 200) найдены следующие ссылки самой компании:

- Instagram `https://www.instagram.com/royalbaltic.eu`
- Telegram `https://t.me/royalbalticfish`
- Facebook `https://www.facebook.com/royalbaltic.eu`
- YouTube `https://youtube.com/@Royal-Baltic`
- WhatsApp `https://wa.me/37255570029` (также `SITE_SETTINGS.whatsappHref` в RB-ZCode `lib/site-settings.ts`, blob SHA `38a56b051fed7c6f9b6e914659f67cac68ee2dbe`).

Все открывают только эти публичные URL по выбору пользователя, с `noopener noreferrer`. Доступность соцплатформ под конкретной учётной записью не подтверждена; direct Telegram с cloud ответил 403. WhatsApp — существующая публичная ссылка на чат; это НЕ утверждение, что Meta Cloud API или WaCRM активированы. Никаких сообщений не отправлялось. Коммерческий контакт `sale@royal-baltic.com` оставлен как прежний mailto.

## Безопасный тест форм

`components/contact-footer-forms.tsx`, `lib/contact-footer.ts`: видимые поля Name, Email, Message, Submit и Subscribe. Честно обозначен тестовый режим. Только демонстрационные данные и email на зарезервированных доменах `example.com/.net/.org`, `.example`, `.invalid`; все остальные адреса отвергаются. Запрещены реальные персональные данные. Валидация выполняется исключительно в браузере, значения не сохраняются/не логируются/не копируются/не отправляются. Результат прямо сообщает «сообщение не отправлено», «подписка не оформлена»; успешная проверка очищает поля. Без JS `fieldset` отключен, атрибутов `name` нет, API/action/CRM/HTTP POST нет. Режим read-only и блокировки proxy остаются прежними. Пользовательский mailto — только прежняя ручная связь, не автоматическая отправка.

Для боевой связи потребуется отдельное решение владельца: подтверждённый канал доставки на CRM/почту, явный серверный opt-in, ограничения/anti-spam, приватность и сроки хранения, отдельная явная подписка с подтверждением (double opt-in) и отпиской, политика журналов, тестовая доставка и разрешение включить. Не активировать автоматически вместе с дизайном.

## Локальная приёмка

```sh
node --test tests/contact-footer.test.mjs tests/support-catalog-assistant.test.mjs tests/support-chat.test.mjs tests/compile-public-support.test.mjs
./node_modules/.bin/esbuild tests/support-catalog-projection.test.ts --bundle --platform=node --format=cjs --outfile=/tmp/horeca-support-projection.cjs
node --test /tmp/horeca-support-projection.cjs
HORECA_NETLIFY_SHOWCASE=1 HORECA_PUBLIC_FAQ_ENABLED=1 HORECA_SUPPORT_CATALOG_ENABLED=1 npm run build
HORECA_NETLIFY_SHOWCASE=1 HORECA_PUBLIC_FAQ_ENABLED=1 HORECA_SUPPORT_CATALOG_ENABLED=1 npm run start -- --hostname 127.0.0.1 --port 4181
HORECA_CHROMIUM_PATH=/path/to/chromium python tests/contact-footer-browser.py
```

Собирать и запускать с пустым окружением без настоящих credentials. Browser проверяет desktop FR 1440×900, mobile RU/AR 390×844, фактическое фото 1942px, социалки, legal, локальную validation/error/success, очистку полей, отключённую без JS форму, неизменность вкладки живчата и отступ от плашки Netlify (имитация ID элемента), homepage-only секцию и отсутствие внешнего трафика/запросов на изменение. Скриншоты и JSON сохраняются локально в `outputs/contact-footer-qa`, не в открытый репозиторий. Реальный Netlify, реальная CRM и база данных не затрагиваются. Netlify `ignore` и Vercel deployment guard блокируют эту branch, commit содержит `[skip ci] [skip netlify]`. Отдельное разрешение требуется для публикации.

Результат 25.12.2026: 24/24 сфокусированных Node/проекционных/FAQ тестов пройдены, TypeScript, targeted ESLint и полная Next.js сборка Netlify PASS. Все 3 browser-конфигурации прошли с 0 запросов наружу, 0 записей, 0 JS-ошибок; проверена отключённая без JS форма. Визуально просмотрены финальные screenshots FR desktop/RU mobile/AR mobile после исправления горизонтального запаса для мобильных кнопок, чтобы плавающий чат их не перекрывал. Настройки хостинга и фактические доставки не проверялись из-за изолированного исходного кандидата.
