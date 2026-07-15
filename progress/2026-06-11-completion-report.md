# Итоговый отчёт — деплой и интеграция (2026-06-11, Задачи 21к–24к)

Проект: **Pure Form Peptides** — Next.js 16 storefront поверх WooCommerce REST API.
Ветка `feature/new-design-2026` смержена в `master` (merge `--no-ff`) и задеплоена на Vercel.
Все взаимодействия с WooCommerce — **только чтение** (кроме ранее авторизованного тест-заказа №699, который отменён). Секретных значений в этом отчёте нет — только имена переменных.

---

## 1. URLs

| Назначение | URL |
|---|---|
| WooCommerce store (источник данных) | https://pureformpeptidesstore-zaclv.wpcomstaging.com |
| GitHub репозиторий (private) | https://github.com/teng0kuy/pureform-peptides-client |
| Vercel — Production (публичный алиас) | https://pureform-peptides-client-one.vercel.app |
| Vercel — финальный prod-деплой | https://pureform-peptides-client-musttpbbv-teng0kuys-projects.vercel.app (`dpl_22nQ1XFzS9MYxPiZfri2o9cwfic8`) |
| Vercel — первый деплой (валидация) | https://pureform-peptides-client-h4lt42guz-teng0kuys-projects.vercel.app (`dpl_6sbd3YYgYw9AFcudVwxQ2uSALze4`) |

Vercel project: `pureform-peptides-client` (scope `teng0kuys-projects`, project id `prj_Tjb1jKpaeZlq4lfW6V2uy6K3k2Xx`).
Кастомный домен/DNS — **отложено владельцем**: production пока живёт на `*.vercel.app`.

**Примечания по деплою:**
- `vercel deploy` в этом проекте по умолчанию идёт в target=production (отдельного preview-окружения не создано). Поэтому смок прогонялся на публичном production-алиасе.
- Per-deployment URL (`...musttpbbv...`) защищён Vercel Deployment Protection (401) — это нормально; публичный трафик идёт через алиас `pureform-peptides-client-one.vercel.app` (200, открыт).
- Авто-деплой из GitHub **не подключён**: Vercel GitHub App не установлен в аккаунте (требует интерактивной OAuth-установки). Деплой выполнен через `vercel deploy` (CLI). Подключение Git-репозитория к проекту — следующий шаг при настройке домена.
- Канонический домен `pureform-peptides-client.vercel.app` был занят, поэтому Vercel выдал `pureform-peptides-client-one.vercel.app`.

---

## 2. Какие данные обслуживает WooCommerce

Счётчики получены read-only через WC REST API (`X-WP-Total`) на 2026-06-11:

| Сущность | Кол-во | Примечание |
|---|---|---|
| Товары всего | 23 | любой статус |
| — publish | 19 | из них витринно-видимых **16** (19 − 2 `catalog_visibility=hidden` − 1 скрытый по SKU) |
| — draft | 4 | 2 служебных (`pf-admin-auth-v2`, `pf-email-leads-v2` — хранилище приложения), 2 бэкордер-товара скрыты (`mots-c-10mg`, `retatrutide`) |
| Категории товаров | 4 | `hide_empty=false` |
| Купоны | 360 | в основном легаси-импорт из Shopify-стора |
| Заказы всего | 163 | pending 20 / processing 62 / on-hold 17 / completed 7 / cancelled 57 / refunded 0 / failed 0 |

WooCommerce остаётся единственным источником истины для: каталога и вариаций товаров,
цен/распродаж, остатков, заказов и их статусов, купонов, BACS-реквизитов, а также
служебного хранилища (admin-пароль, email-лиды) в скрытых draft-товарах.

---

## 3. Переменные окружения на Vercel (только имена)

Установлены для **Production** и **Preview** (значения = локальный `.env`):

- `WC_URL`
- `WC_CONSUMER_KEY`
- `WC_CONSUMER_SECRET`
- `JWT_SECRET`
- `ADMIN_SECRET`
- `RESEND_API_KEY`
- `ADMIN_EMAIL`
- `NEXT_PUBLIC_GOAFFPRO_SHOP_ID`
- `NEXT_PUBLIC_SITE_URL` — выставлен в реальный production-URL (НЕ localhost)

**НЕ выставлялись** (по решению владельца / отложено):
- `NEXT_PUBLIC_GOOGLE_TAG_ID` — Google Tag выключен (owner: off)
- `GOAFFPRO_PAYLOAD_SECRET` — отложено
- `AUSPOST_*` — отложено
- `STRIPE_SECRET_KEY`, `GOOGLE_CLIENT_*` — закомментированы в `.env`, не используются

---

## 4. Архитектура

**Портировано (дизайн Lovable → Next.js App Router):**
- Главная (Hero, TrustBanner, CategoryShowcase, ProductsSection, ReviewsCarousel, AboutSection, FinalCTA)
- Каталог `/products` (фильтры по категориям, серверная фильтрация по `?category`)
- Детальная карточка товара `/product/[slug]` (вариации, COA-hover, отзывы, bundle-скидки)
- Корзина (CartDrawer), checkout, email-popup, аккаунт/логин/регистрация, статические страницы
- UI-примитивы shadcn/Tailwind 4, токены дизайна перенесены в Tailwind-тему
- Удалены легаси-роуты/компоненты старого ресторанного шаблона (events/menu/reserve/wine, AO*/MN* компоненты)

**Сохранено без изменений (вся WC-интеграция):**
- WC REST API клиент, маппинг товаров/вариаций, цены/распродажи/остатки
- Админка `/admin` (SSR из Woo: orders/products/coupons/emails/password/analytics)
- Admin-auth (HMAC session cookie), v2-хранилище (admin-пароль + email-лиды в скрытых товарах)
- Subscribe-флоу (lead + персональный купон + письмо через Resend), BACS bank-details
- Checkout `/api/checkout/bacs`, нормализация AU-телефонов, статусы заказов
- Пиксель TikTok (`ttq`) + 4 события (ViewContent/AddToCart/InitiateCheckout/PlaceAnOrder)

**Отложено:**
- GoAffPro серверная конверсия (`GOAFFPRO_PAYLOAD_SECRET` нет → деградирует тихо через try/catch)
- AusPost трекинг (нет ключа → `/order-lookup` рендерит форму без ошибок)
- Кастомный домен/DNS
- Google Tag — выключен по решению владельца

---

## 5. Тесты

- **Playwright: 20 passed** (7 unit + 13 e2e), 3 прогона подряд без флаков.
  - unit: phone, goaffpro, order-status, checkout-stock, bank-details
  - e2e (против локального prod-сервера + live read-only Woo): catalogue, checkout-ui, admin-ui, smoke
- `node scripts/wc-smoke.mjs` — зелёный (все эндпоинты 200; скрытых служебных товаров = 2).
- Полный QA-отчёт: [progress/2026-06-11-qa-report.md](./2026-06-11-qa-report.md)
- Верификация интеграций: [progress/2026-06-11-integration-verification.md](./2026-06-11-integration-verification.md)
- Аудит каталога/COA: [progress/2026-06-11-catalog-audit.md](./2026-06-11-catalog-audit.md)

### Smoke на задеплоенном сайте (production-алиас, 2026-06-11)

BASE: `https://pureform-peptides-client-one.vercel.app`

| Проверка | Результат |
|---|---|
| `GET /` | **OK** 200, hero/контент присутствует |
| `GET /products` | **OK** 200, **16** уникальных ссылок `/product/`, нет утечки `PF Admin Auth`/`PF Email Leads` |
| `POST /api/admin/auth` (с `ADMIN_SECRET`) | **OK** 200 `{"ok":true}`; `Set-Cookie: pf_admin=…; Secure; HttpOnly; SameSite=lax; Max-Age=28800` |
| `GET /api/bank-details` | **OK** 200, банковские поля присутствуют |
| `GET /product/retatrutide` | **OK** 200, варианты 10mg/20mg + «Add to cart» |
| `GET /sitemap.xml` | **OK** 200 |
| `GET /robots.txt` | **OK** 200 |
| `node scripts/wc-smoke.mjs` (локально, sanity) | **OK** все эндпоинты 200, скрытых служебных товаров = 2 |
| Заказ №699 (после деплоя) | **cancelled** (без изменений) |

**Итог: 7/7 HTTP-смоков на проде зелёные + WC sanity зелёный.**

Проверка HTTPS/куки: сайт по HTTPS, сессионная кука админки имеет атрибуты `Secure` и `HttpOnly` (+ `SameSite=lax`).

---

## 6. Открытые вопросы для владельца

1. **COA-сканы отсутствуют** для 4 витринных товаров: `glow-70mg`, `mots-c`, `ahk-cu-50mg`, `kpv-10mg`
   (нет исходных файлов в репозитории — COA-hover пуст). `bac-water` — COA не нужен (бакт. вода).
   Нужны исходные изображения сертификатов от владельца/поставщика.
2. **AHK-Cu масса:** дизайн указывает **100mg**, живой Woo-товар/SKU — **50mg**. Какой вариант верный?
3. **Контент отзывов:** в дизайне 12 маркетинговых 5★ отзывов против ~48 нейтральных без привязки
   к товарам. Какой набор использовать на проде и как привязать к конкретным товарам?
4. **Bundle-скидки:** сервер сейчас даёт 5/10%, дизайн обещает скидки до 30%. Согласовать тарифную сетку.
5. **Домен/DNS:** настроить кастомный домен (напр. `pureformpeptides.com.au`) и решить судьбу
   старого Shopify-стора и старого Vercel-проекта (если есть).

---

## 7. Подтверждения

- **Секретов в клиентском бандле нет.** Скан `.next/static` по точным значениям из `.env`
  (`WC_CONSUMER_KEY/SECRET`, `JWT_SECRET`, `ADMIN_SECRET`, `RESEND_API_KEY`, `ADMIN_EMAIL`) —
  совпадений 0. Совпадения по маске `ck_/re_` оказались минифицированными идентификаторами
  (`ck_status`, `ck_quanti` и т.п.), не ключами.
- **Тестовые артефакты удалены из Woo:** тест-купон (id 698), тест-клиент (`delivered@resend.dev`),
  тест-лид — все удалены/сняты ранее (см. QA-отчёт, раздел Cleanup).
- **Данные Woo не модифицированы** в рамках деплоя — все запросы read-only. Единственная
  ранее авторизованная мутация — тест-заказ **№699**, который переведён в **cancelled**
  (подтверждено: статус `cancelled`, остаток восстановлен 5).
