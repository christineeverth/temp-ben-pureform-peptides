# Интеграция нового дизайна Pureform (Lovable) с WooCommerce — план имплементации (v2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Перенести UI нового сайта (Lovable «Aussie Peptide Hub») в актуальный код `pureform-peptides-client` (полная WooCommerce-интеграция: каталог, checkout BACS, админ-панель, email-leads, GoAffPro, AusPost, письма), задеплоить и вывести старый storefront из эксплуатации.

**Architecture:** WooCommerce (`pureformpeptidesstore-zaclv.wpcomstaging.com`) остаётся единственной базой — товары, вариации, заказы, купоны, клиенты, скрытые сервисные объекты (`pf-admin-auth-v2`, `pf-email-leads-v2`). Все вызовы Woo — только сервер-сайд (Next.js API routes / server components). Базовый кодбейс — присланный владельцем `pureform-peptides-client-latest-2026-06-11` (в нём уже реализовано ВСЁ из `WOOCOMMERCE_MIGRATION_AGENT_INSTRUCTIONS.md`). Портируется только дизайн из Lovable SPA; источники данных нового дизайна (Shopify Storefront + Supabase) не переносятся. Партнёрка — GoAffPro (собственная Supabase-партнёрка Lovable-сайта не переносится).

**Tech Stack:** Next.js (App Router), Tailwind CSS 4, shadcn/ui, WooCommerce REST `wc/v3`, Resend, GoAffPro, AusPost shipments API, Playwright, Vercel.

---

## Контекст для исполнителя (читать обязательно)

### Кодбейсы

| | Путь | Роль |
|---|---|---|
| **База (рабочий код)** | `/home/dan/Downloads/Telegram Desktop/pureform-peptides-client-latest-2026-06-11` → копируется в `/mnt/ssd-sata/pureform-peptides-client` (Задача 0) | Актуальный прод-код от владельца (2026-06-11). Все интеграции на месте: `src/lib/{goaffpro,auspostTracking,emailLeads,adminPasswordStore,checkoutStock,orderStatus,bankDetails,phone}.ts`, роуты `api/goaffpro/conversion`, `api/tracking/lookup`, `api/admin/email-leads`, страница `order-lookup`, юнит-тесты `tests/*.spec.ts`. Не git-репозиторий — git инициализируется в Задаче 0. |
| **Дизайн-референс (только чтение)** | `/mnt/ssd-sata/Downloads/Aussie Peptide Hub (1)` → копия в `/mnt/ssd-sata/aussie-peptide-hub-design` (Задача 0) | Vite SPA из Lovable. Источник JSX, стилей, ассетов. Его data-слой (Shopify + Supabase) НЕ переносим. |
| Старый локальный репо | `/mnt/ssd-sata/pureform-peptides` | Устаревшая версия (апрель 2026). Используется только как источник `.env`-значений и git-истории. Код из него не брать. |

### Доступы и решения владельца (статус на 2026-06-11)

- ✅ **WooCommerce REST**: ключи в `/mnt/ssd-sata/pureform-peptides/.env` (`WC_CONSUMER_KEY`/`WC_CONSUMER_SECRET`), URL `https://pureformpeptidesstore-zaclv.wpcomstaging.com`. Все 6 эндпоинтов проверены — 200. Скрытые объекты `pf-admin-auth-v2`, `pf-email-leads-v2` существуют.
- ✅ **Resend**: ключ из того же `.env` валиден, домен отправителя `pureformpeptides.co` — `verified` (проверено через API).
- ✅ **GoAffPro shop ID**: `xwsrpxrlzd` (фоллбэк в `src/lib/goaffpro.ts:1`).
- ✅ **TikTok Pixel**: владелец подтвердил — `D7HC8S3C77UBV63HR5D0` (уже захардкожен в `src/app/layout.tsx`). Google Tag — **не нужен** (решение владельца).
- ✅ **Тестовый заказ**: разрешён владельцем (один BACS-заказ, после проверки перевести в `cancelled`).
- ✅ GitHub CLI (`teng0kuy`), Vercel CLI (`teng0kuy`, проектов нет — создаём новый).
- ⏸ **Домен**: решение владельца — «возьмём с того сайта и подключим позже». Деплой на `*.vercel.app`, переключение домена — отдельный этап по команде владельца (Задача 19).
- ❌ **GOAFFPRO_PAYLOAD_SECRET**: нет. Запросить у владельца (GoAffPro dashboard → Settings → secure order tracking). Без него `api/goaffpro/conversion` отвечает отказом — сайт работает, конверсии не атрибутируются.
- ❌ **AusPost** (`AUSPOST_TRACKING_API_KEY` + опц. cookie/UA): нет. Без них лукап трекинга деградирует (кнопка-ссылка на auspost.com.au); запросить у владельца.
- ❌ **ADMIN_SECRET**: прежнее прод-значение неизвестно (в старом `.env` его нет). Запросить у владельца; если не вспомнит — сгенерировать новое: вход по текущему паролю владельца сохранится (bcrypt-хэш лежит в Woo `pf-admin-auth-v2`), слетят только активные админ-сессии и сменится fallback-пароль.

### Правила

1. Секреты Woo (`cs_…`) никогда не попадают в клиентский код/`NEXT_PUBLIC_*`. После сборки проверять `grep -r "cs_" .next/static` — пусто.
2. Тестовый заказ — ровно один, после проверки перевести в `cancelled` (разрешение получено).
3. Слаги и SKU в Woo не менять: storefront резолвит товары по slug, скрытые объекты — по SKU.
4. Скрытые товары (`pf-*`, `catalog_visibility: hidden`) не должны появляться в каталоге — фильтрацию `isStorefrontVisibleProduct()` в `mapWCProduct.ts` не ломать.
5. Данные WooCommerce (товары, заказы, клиенты) НЕ удалять — решение владельца: старый сайт только выводится из эксплуатации, база общая.
6. Коммит после каждой задачи, сообщения `feat:`/`fix:`/`chore:` на английском.

---

## Фаза 0 — Подготовка

### Задача 0: Развернуть базовый кодбейс и дизайн-референс

- [ ] **Шаг 1: Скопировать оба проекта на постоянные места**

```bash
cp -r "/home/dan/Downloads/Telegram Desktop/pureform-peptides-client-latest-2026-06-11" /mnt/ssd-sata/pureform-peptides-client
cp -r "/mnt/ssd-sata/Downloads/Aussie Peptide Hub (1)" /mnt/ssd-sata/aussie-peptide-hub-design 2>/dev/null || true
```

- [ ] **Шаг 2: Инициализировать git и зафиксировать исходное состояние**

```bash
cd /mnt/ssd-sata/pureform-peptides-client
git init -b master
cat > .gitignore <<'EOF'
node_modules/
.next/
.env
.env.local
.vercel/
test-results/
playwright-report/
tsconfig.tsbuildinfo
EOF
git add -A
git commit -m "chore: import pureform-peptides-client latest (2026-06-11) from owner"
git checkout -b feature/new-design-2026
```

- [ ] **Шаг 3: Скопировать этот план в новый репозиторий**

```bash
mkdir -p docs/superpowers/plans
cp /mnt/ssd-sata/pureform-peptides/docs/superpowers/plans/2026-06-11-new-design-woocommerce-integration.md docs/superpowers/plans/
git add docs && git commit -m "docs: add new-design integration plan"
```

- [ ] **Шаг 4: Создать приватный GitHub-репозиторий и запушить**

```bash
gh repo create teng0kuy/pureform-peptides-client --private --source . --push
git push -u origin feature/new-design-2026
```

### Задача 1: `.env` и smoke-проверка WooCommerce

**Files:**
- Create: `/mnt/ssd-sata/pureform-peptides-client/.env`
- Create: `scripts/wc-smoke.mjs`

- [ ] **Шаг 1: Собрать `.env`** — значения `WC_CONSUMER_KEY`, `WC_CONSUMER_SECRET`, `JWT_SECRET`, `RESEND_API_KEY`, `ADMIN_EMAIL` перенести из `/mnt/ssd-sata/pureform-peptides/.env`; остальное по образцу:

```env
WC_URL=https://pureformpeptidesstore-zaclv.wpcomstaging.com
WC_CONSUMER_KEY=<из старого .env>
WC_CONSUMER_SECRET=<из старого .env>
JWT_SECRET=<из старого .env — НЕ менять, иначе слетят клиентские сессии>
ADMIN_SECRET=<от владельца; если недоступен — openssl rand -hex 24>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
RESEND_API_KEY=<из старого .env — проверен, домен pureformpeptides.co verified>
ADMIN_EMAIL=<из старого .env>
NEXT_PUBLIC_GOAFFPRO_SHOP_ID=xwsrpxrlzd
# GOAFFPRO_PAYLOAD_SECRET=   ← от владельца, до получения пусто
# AUSPOST_TRACKING_API_KEY=  ← от владельца, до получения пусто
```

  `NEXT_PUBLIC_GOOGLE_TAG_ID` НЕ задавать (владелец: Google pixel не нужен). Сверить итоговый список с `.env.local.example` базы.

- [ ] **Шаг 2: Создать `scripts/wc-smoke.mjs`**

```js
// scripts/wc-smoke.mjs — проверка доступности WooCommerce REST API.
// Запуск: node scripts/wc-smoke.mjs
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
);

const auth = Buffer.from(`${env.WC_CONSUMER_KEY}:${env.WC_CONSUMER_SECRET}`).toString('base64');
const endpoints = ['products', 'orders', 'coupons', 'customers', 'payment_gateways/bacs', 'products/categories'];

let failed = 0;
for (const ep of endpoints) {
  const res = await fetch(`${env.WC_URL}/wp-json/wc/v3/${ep}?per_page=1`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  console.log(`${res.ok ? 'OK ' : 'FAIL'} ${res.status} ${ep}`);
  if (!res.ok) failed++;
}

const res = await fetch(`${env.WC_URL}/wp-json/wc/v3/products?sku=pf-admin-auth-v2,pf-email-leads-v2&status=draft`, {
  headers: { Authorization: `Basic ${auth}` },
});
const hidden = await res.json();
console.log(`hidden app-storage products: ${hidden.length} (ожидается 2)`);
if (hidden.length !== 2) failed++;

process.exit(failed ? 1 : 0);
```

- [ ] **Шаг 3:** Run: `node scripts/wc-smoke.mjs` → 6×`OK 200` + `hidden: 2`, exit 0.
- [ ] **Шаг 4: Коммит** — `git add scripts .env.local.example && git commit -m "chore: add WC smoke-check script"`

### Задача 2: Baseline — build и тесты до редизайна

- [ ] **Шаг 1:** `npm install && npm run build` — без ошибок (это baseline; если падает — чинить ДО портирования).
- [ ] **Шаг 2:** `npx playwright test 2>&1 | tail -20` — зафиксировать результат в `progress/2026-06-11-baseline.md` (юнит-тесты `tests/{phone,goaffpro,order-status,checkout-stock,bank-details}.spec.ts` должны быть зелёными; smoke может требовать dev-сервер).
- [ ] **Шаг 3:** `npm run dev` → `http://localhost:3000/products`: каталог рендерит товары из Woo, служебные `PF Admin Auth`/`PF Email Leads` не видны. Открыть `/admin` → логин (паролем владельца или fallback `ADMIN_SECRET`).
- [ ] **Шаг 4: Коммит** — `git add progress && git commit -m "chore: record pre-redesign baseline"`

---

## Фаза 1 — Дизайн-система

### Задача 3: Порт темы (Tailwind 3 → Tailwind 4)

Референс: `aussie-peptide-hub-design/tailwind.config.ts` (цвета, шрифты, keyframes) + `src/index.css` (757 строк: `:root`-переменные, утилиты, анимации). База — Tailwind 4: всё в `src/app/globals.css` через `@theme`.

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx` (шрифты через `next/font`)

- [ ] **Шаг 1:** Выписать токены референса:

```bash
grep -A 200 ':root' /mnt/ssd-sata/aussie-peptide-hub-design/src/index.css | head -120
grep -nE "fontFamily|colors|keyframes" /mnt/ssd-sata/aussie-peptide-hub-design/tailwind.config.ts
```

- [ ] **Шаг 2:** Перенести значения переменных (`--background`, `--primary`, `--accent`, `--card`, `--border`, `--radius` и кастомные из `:root`/`.dark`) в `:root` файла `globals.css`, заменяя старые значения. Кастомные переменные, отсутствующие в `@theme inline`, добавить туда: `--color-<имя>: var(--<имя>);`
- [ ] **Шаг 3:** Шрифты из `index.html`/конфига референса подключить через `next/font/google` в `layout.tsx`, привязать к `--font-sans`/`--font-display`.
- [ ] **Шаг 4:** Keyframes/animations референса перенести в `globals.css` (`@keyframes` + `@utility`).
- [ ] **Шаг 5:** Проверка: `/products` — цвета/шрифты новые (вёрстка пока старая — норма).
- [ ] **Шаг 6: Коммит** — `git commit -m "feat: port new design tokens to Tailwind 4 theme"`

### Задача 4: Ассеты и недостающие shadcn-компоненты

- [ ] **Шаг 1:**

```bash
cd /mnt/ssd-sata/pureform-peptides-client
cp -rn /mnt/ssd-sata/aussie-peptide-hub-design/public/products public/
cp -rn /mnt/ssd-sata/aussie-peptide-hub-design/public/lab-reports public/
```

- [ ] **Шаг 2:** `diff <(ls /mnt/ssd-sata/aussie-peptide-hub-design/src/components/ui) <(ls src/components/ui)` — недостающие и реально импортируемые компоненты добавить через `npx shadcn@latest add <имя>`.
- [ ] **Шаг 3: Коммит** — `git commit -m "feat: copy new design assets and ui primitives"`

---

## Фаза 2 — Портирование компонентов и страниц

**Единый паттерн порта** (для всех задач фазы):

| Было в референсе (Vite SPA) | Становится (Next.js) |
|---|---|
| `import { useNavigate, Link } from "react-router-dom"` | `import Link from "next/link"`, `useRouter` из `next/navigation`; `navigate("/x")` → `router.push("/x")`; `<Link to=` → `<Link href=` |
| `useQuery(…storefrontApiRequest…)` | данные пропсами из server component (`api.get('products', …)` + `mapWCProduct`; образец — `src/app/products/page.tsx`) |
| `ShopifyProduct` (`node.title`, `node.handle`, `node.priceRange…`) | `Product` из `@/types/product` (`name`, `slug`, `price`, `originalPrice`, `inStock`, `variations`, `img`, `coa`, `saleEndsAt`) |
| `useCartStore` (zustand → Shopify cart) | `useCart()` из `src/contexts/CartContext.tsx` |
| `supabase.from(…)` / `functions.invoke(…)` | существующий API-роут базы (таблица в Задаче 12) |
| хуки `useProductSettings`/`useProductInventory`/`useProductPrices` | удалить — цены/остатки уже в `Product` из Woo |
| `"use client"` | добавить в каждый интерактивный портированный компонент |

Компонент копируется из референса целиком (JSX и классы не перерисовывать!), затем механически применяется таблица. JSX-источник указан в каждой задаче.

### Задача 5: Каркас — Navbar, Footer, TopBanner, FreeShippingBar, Disclaimer

**Files:**
- Modify: `src/components/layout/Navbar.tsx` ← референс `src/components/Navbar.tsx` + `NavLink.tsx` + `TopBanner.tsx`
- Modify: `src/components/layout/Footer.tsx` ← референс `src/components/Footer.tsx`
- Create: `src/components/layout/FreeShippingBar.tsx`, `src/components/layout/Disclaimer.tsx` ← одноимённые в референсе
- Modify: `src/app/layout.tsx` (глобальные баннеры, как в референсном `src/App.tsx`)

- [ ] **Шаг 1:** Navbar: JSX из референса; счётчик корзины/открытие дровера — сохранить текущие вызовы `useCart()` базового Navbar, заменить только разметку.
- [ ] **Шаг 2:** Footer (`to=` → `href=`; формы подписки шлют POST `/api/subscribe`).
- [ ] **Шаг 3:** FreeShippingBar: порог из референса, сумма из `useCart()`.
- [ ] **Шаг 4:** Проверка: новые шапка/подвал на всех страницах, корзина работает.
- [ ] **Шаг 5: Коммит** — `git commit -m "feat: port new design navbar, footer, banners"`

### Задача 6: CartDrawer

**Files:**
- Modify: `src/components/cart/CartDrawer.tsx` ← референс `src/components/CartDrawer.tsx`

- [ ] **Шаг 1:** Выписать контракт текущего дровера (поля/методы `useCart()`).
- [ ] **Шаг 2:** JSX из референса; `useCartStore` → `useCart()`. Отображение бандл-скидки (2 шт = 5%, 3+ = 10%): перенести `aussie-peptide-hub-design/src/lib/bundleDiscount.ts` → `src/lib/bundleDiscount.ts` для показа; серверный расчёт в `/api/checkout/bacs` остаётся источником истины (сверить проценты!).
- [ ] **Шаг 3:** Проверка: добавление/изменение/удаление, сумма корректна.
- [ ] **Шаг 4: Коммит** — `git commit -m "feat: port new design cart drawer"`

### Задача 7: Карточка товара (worked example порта)

**Files:**
- Modify/Create: `src/components/products/ProductCard.tsx` ← референс `src/components/ShopifyProductCard.tsx`
- Modify: `src/components/products/ProductCardActions.tsx` (если меняются кнопки)

- [ ] **Шаг 1:** Создать карточку — разметка референса, данные из `Product`:

```tsx
"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import type { Product } from "@/types/product";
import ProductCardActions from "@/components/products/ProductCardActions";

interface ProductCardProps {
  product: Product;
  delay?: number;
}

export default function ProductCard({ product, delay = 0 }: ProductCardProps) {
  const onSale = product.originalPrice != null && product.originalPrice > product.price;

  return (
    /* JSX из ShopifyProductCard.tsx с заменами:
       node.title              → product.name
       node.handle             → product.slug
       getLocalProductImage(…) → product.img
       price.amount            → product.price
       compareAt / скидка      → product.originalPrice, product.discount
       isOutOfStock            → !product.inStock
       reviewStats             → product.reviews
       navigate(`/product/…`)  → <Link href={`/product/${product.slug}`}>
       Add to cart             → <ProductCardActions product={product} />
    */
    <Link href={`/product/${product.slug}`} className="group block" style={{ animationDelay: `${delay}ms` }}>
      {/* JSX из референса */}
    </Link>
  );
}
```

- [ ] **Шаг 2:** COA-hover: вторая картинка по hover — поле `product.coa` (поведение уже есть в базовом каталоге, перенести только стили).
- [ ] **Шаг 3:** Проверка: `/products` — новые карточки, реальные цены/остатки/sale-бейджи из Woo.
- [ ] **Шаг 4: Коммит** — `git commit -m "feat: port new design product card"`

### Задача 8: Каталог `/products`

**Files:**
- Modify: `src/app/products/page.tsx` ← референс `src/pages/Products.tsx`

- [ ] **Шаг 1:** Серверный фетч (категории + товары + вариации, in/out-of-stock) не менять; JSX — из референса. Статический `CATEGORIES` референса заменить динамическими WC-категориями (уже фетчатся).
- [ ] **Шаг 2:** Сетка: desktop 4 в ряд, mobile 2 (`grid-cols-2 lg:grid-cols-4`).
- [ ] **Шаг 3:** Клиентские поиск/фильтры — вынести в `"use client"`-компонент `src/components/products/CatalogueClient.tsx`, сервер передаёт `Product[]`.
- [ ] **Шаг 4:** Проверка: `?category=` работает, `pf-*` не видны, out-of-stock секция как в референсе.
- [ ] **Шаг 5: Коммит** — `git commit -m "feat: port new design catalogue page"`

### Задача 9: Страница товара `/product/[slug]`

**Files:**
- Modify: `src/app/product/[slug]/page.tsx`, `src/components/products/ProductDetailClient.tsx` ← референс `src/pages/ProductDetail.tsx`

- [ ] **Шаг 1:** Серверный фетч не трогать; JSX из референса. Shopify-вариации → `product.variations` (`{id, size, price, inStock}`), выбранная вариация уходит в корзину с `variation_id`.
- [ ] **Шаг 2:** COA/лаб-репорты из `public/lab-reports/`.
- [ ] **Шаг 3:** Блок отзывов — заглушка до Задачи 10.
- [ ] **Шаг 4:** Проверка: вариативный товар (Retatrutide) — независимые цены/остатки вариаций; out-of-stock вариация не добавляется.
- [ ] **Шаг 5: Коммит** — `git commit -m "feat: port new design product detail page"`

### Задача 10: Отзывы (статический сид вместо Supabase)

**Files:**
- Create: `src/data/reviews.json`, `scripts/extract-reviews.mjs`
- Modify: `src/components/products/ProductDetailClient.tsx`

- [ ] **Шаг 1: Скрипт извлечения отзывов из сид-миграций референса**

```js
// scripts/extract-reviews.mjs — вытащить отзывы из Supabase-миграций дизайн-референса.
// Запуск: node scripts/extract-reviews.mjs > /tmp/reviews-raw.json
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = '/mnt/ssd-sata/aussie-peptide-hub-design/supabase/migrations';
const reviews = [];
for (const f of readdirSync(dir).filter((f) => f.endsWith('.sql'))) {
  const sql = readFileSync(join(dir, f), 'utf8');
  for (const m of sql.matchAll(/INSERT INTO public\.reviews[^;]+;/gis)) reviews.push({ src: f, stmt: m[0] });
  for (const m of sql.matchAll(/UPDATE public\.reviews\s+SET\s+rating\s*=\s*(\d).*?text\s*=\s*'((?:[^']|'')*)'/gis)) {
    reviews.push({ src: f, rating: Number(m[1]), text: m[2].replaceAll("''", "'") });
  }
}
console.log(JSON.stringify(reviews, null, 2));
```

- [ ] **Шаг 2:** Привести к форме `{ [productSlug]: Array<{author, rating, text, date}> }` → `src/data/reviews.json`; соответствие отзыв→товар из INSERT'ов; слаги выровнять по Woo.
- [ ] **Шаг 3:** `ProductReviews` из референса читает `src/data/reviews.json` (фильтр по `product.slug`); хук `useReviews` не переносится.
- [ ] **Шаг 4: Коммит** — `git commit -m "feat: static product reviews ported from new design"`

### Задача 11: Главная страница

**Files:**
- Modify: `src/app/page.tsx`, `src/components/HomePageClient.tsx` ← референс `src/pages/Index.tsx`
- Create: `src/components/home/{Hero,TrustBanner,ProductsSection,CategoryShowcase,ScienceSection,ReviewsCarousel,AboutSection,FinalCTA}.tsx` ← одноимённые в референсе

- [ ] **Шаг 1:** `page.tsx` (server) фетчит featured-товары из Woo и передаёт в секции; `ProductsSection` → `Product[]` + `ProductCard`.
- [ ] **Шаг 2:** Остальные секции — порт 1:1; `ReviewsCarousel` — из `src/data/reviews.json`.
- [ ] **Шаг 3:** `CategoryShowcase` — ссылки `/products?category=<woo-slug>` (слаги передать пропсом из серверного фетча категорий).
- [ ] **Шаг 4:** Проверка + коммит — `git commit -m "feat: port new design home page"`

### Задача 12: Checkout + EmailPopup + auth/account/статика

**Files:**
- Modify: `src/app/checkout/page.tsx` ← референс `src/pages/Checkout.tsx` (только JSX!)
- Create: `src/components/AddressAutocomplete.tsx` ← референс (nominatim, как есть)
- Modify: `src/components/EmailPopup.tsx` ← референс `src/components/CouponPopup.tsx`
- Modify: `src/app/{login,signup,account}/**` ← референс `Login.tsx`, `Signup.tsx`, `Account.tsx`
- Modify: статика `src/app/{about,faq,research,lab-reports,contact,shipping-returns,privacy-policy,terms-of-service}` ← одноимённые `src/pages/*.tsx`
- Modify: `src/app/order-lookup/page.tsx` — разметка по новому дизайну (логика лукапа не трогается)

Замены data-слоя:

| Референс (Supabase) | API-роут базы |
|---|---|
| `orders`/`order_items` insert + RPC | `POST /api/checkout/bacs` (submit-обработчик базы сохранить, поменять разметку) |
| `validateDiscountCode` | `POST /api/validate-coupon` |
| Supabase auth | `/api/auth/{register,login,me,logout}`, Google — `/api/auth/google` |
| `profiles` | `/api/account/{profile,address}` |
| история заказов | `GET /api/orders` |
| контакт-форма | `POST /api/contact` |
| подписка WELCOME15 | `POST /api/subscribe` |

- [ ] **Шаг 1:** Checkout: state/handlers/fetch базы не трогать, разметка референсная. Валидация AU-телефона и серверная проверка остатков уже в `/api/checkout/bacs` + `src/lib/{phone,checkoutStock}.ts` — не дублировать.
- [ ] **Шаг 2:** `utmCapture`/`affiliateTracking` референса НЕ переносить (атрибуция — GoAffPro).
- [ ] **Шаг 3:** Auth/Account: разметка референса, обработчики базы.
- [ ] **Шаг 4:** Статика — порт 1:1.
- [ ] **Шаг 5:** Проверка: каталог → товар → корзина → checkout до кнопки сабмита (реальный заказ — в Задаче 17 по чек-листу); login/signup/account работают.
- [ ] **Шаг 6: Коммит** — `git commit -m "feat: port new design checkout, auth, account and static pages"`

### Задача 13: Чистка ресторанных остатков

- [ ] **Шаг 1:** Удалить `src/app/{menu,wine,reserve,events}`, компоненты `AO*.tsx`, `MN*.tsx`, `PangoShop.tsx`, `CountryMarquee.tsx`, `GallerySlideshow.tsx`, `ExploreStories.tsx`, `HeroVideo.tsx` и прочие неиспользуемые — перед удалением каждого: `grep -rln "<имя>" src` (пусто → удалять). `npm run build` после каждой пачки.
- [ ] **Шаг 2:** Из референса НЕ переносится: `src/pages/{affiliate,admin}/*` (админка остаётся базовая), `src/integrations/*`, `supabase/*`, `src/lib/{shopify,localProducts,productImages}.ts`, хуки `useProductSettings`/`useReviews`/`useAffiliateAuth`/`useCartSync`.
- [ ] **Шаг 3:** `npx playwright test` — не хуже baseline. Коммит — `git commit -m "chore: remove legacy restaurant routes and dead components"`

---

## Фаза 3 — Проверка готовых интеграций и конфигурация

Все интеграции уже реализованы в базе — здесь только конфигурация и верификация. При наличии `pureform-products-export-{raw.json,woocommerce.csv}` в корне базы — это экспорт каталога (15 товаров), использовать как справочник в Задаче 16.

### Задача 14: Email-leads, admin-пароль, BACS — верификация

- [ ] **Шаг 1:** Подтвердить v2-схему: `grep -n "pf-admin-auth-v2\|pf_admin_password_hash" src/lib/adminPasswordStore.ts` и `grep -n "pf-email-leads-v2\|pf_email_leads_v1" src/lib/emailLeads.ts` — SKU/meta совпадают с объектами в Woo.
- [ ] **Шаг 2:** Dev-проверка админки: логин паролем владельца (хэш из Woo) → вкладки Orders/Products/Coupons/Email Leads/Password/Analytics открываются; Email Leads: sync/поиск/CSV/remove.
- [ ] **Шаг 3:** Попап подписки на витрине → купон `WELCOME15-XXXXXX` создаётся в Woo (15%, individual use, лимит 1, 30 дней, restricted email), письмо доходит, лид появился с source `coupon`.
- [ ] **Шаг 4:** BACS-детали: `GET /api/bank-details` отдаёт реквизиты из `payment_gateways/bacs` (JSON в `settings.instructions` → поля BACS → env-фоллбэк, см. `src/lib/bankDetails.ts`).
- [ ] **Шаг 5:** Зафиксировать результаты в `progress/`, коммит при любых фиксах.

### Задача 15: GoAffPro — конфигурация

- [ ] **Шаг 1:** `NEXT_PUBLIC_GOAFFPRO_SHOP_ID=xwsrpxrlzd` уже в `.env`; запросить у владельца `GOAFFPRO_PAYLOAD_SECRET` (GoAffPro dashboard → Settings → secure order tracking). До получения фича деградирует штатно (проверить: success-страница не падает при отказе `/api/goaffpro/conversion`).
- [ ] **Шаг 2:** `npx playwright test tests/goaffpro.spec.ts` — зелёный.
- [ ] **Шаг 3:** После получения секрета: e2e при тестовом заказе (Задача 17) — лоадер грузится, conversion-роут подписывает payload, `window.goaffproTrackConversion` вызывается, конверсия видна в дашборде GoAffPro.

### Задача 16: AusPost-трекинг — конфигурация

- [ ] **Шаг 1:** Запросить у владельца `AUSPOST_TRACKING_API_KEY` (+ `AUSPOST_TRACKING_{COOKIE,USER_AGENT,NEWRELIC,TRACEPARENT,TRACESTATE}` при необходимости — см. `src/lib/auspostTracking.ts`).
- [ ] **Шаг 2:** Без кредов: страница `/order-lookup` должна штатно показывать ошибку/внешнюю ссылку на auspost.com.au — проверить, не падает.
- [ ] **Шаг 3:** С кредами: лукап по реальному трек-номеру отдаёт статус + историю событий.

### Задача 17: Тестовый заказ (разрешён владельцем) и пиксели

- [ ] **Шаг 1:** TikTok Pixel `D7HC8S3C77UBV63HR5D0` подтверждён владельцем, остаётся захардкоженным в `src/app/layout.tsx` — не менять. Google Tag НЕ подключать: `NEXT_PUBLIC_GOOGLE_TAG_ID` не задан; проверить, что `src/lib/googleTag.ts` no-op при пустом env (если нет — добавить guard `if (!id) return null`).
- [ ] **Шаг 2:** С TikTok Pixel Helper пройти: товар (ViewContent) → корзина (AddToCart) → checkout (InitiateCheckout).
- [ ] **Шаг 3:** **Один** тестовый BACS-заказ на dev (купон, вариативный товар, телефон `04…`): заказ появился в Woo (`on-hold`, `set_paid:false`, корректные line_items/variation_id/coupon_lines/адреса/суммы с бандл-скидкой), письма дошли (админу + клиенту с реквизитами), лид source `order`, PlaceAnOrder событие. Затем перевести заказ в `cancelled` через админку (заодно проверка смены статуса + письма).
- [ ] **Шаг 4:** Результаты в `progress/`, коммит фиксов.

### Задача 18: Аудит захардкоженных значений

- [ ] **Шаг 1:**

```bash
cd /mnt/ssd-sata/pureform-peptides-client
rg -n "pureformpeptides\.(co|com\.au)|wpcomstaging|xwsrpxrlzd|AW-|D7HC|gmail\.com|noreply@|zebopowa" src public --glob '!*.map' | sort
```

- [ ] **Шаг 2:** Каждое совпадение: вынести в env или подтвердить намеренность (бренд/пиксель/shop-id — намеренные, владелец подтвердил). Особо `src/lib/email.ts`: FROM-домен = верифицированный `pureformpeptides.co`, ссылки в письмах из `NEXT_PUBLIC_SITE_URL`, админ-ссылка на Woo из `WC_URL`.
- [ ] **Шаг 3:** `npm run build && grep -r "cs_" .next/static` — пусто (секрет не в клиенте). Коммит — `git commit -m "chore: hardcoded-value audit"`

---

## Фаза 4 — Каталог

### Задача 16к: Сверка каталога Woo с новым сайтом

**Files:**
- Create: `scripts/catalog-audit.mjs`
- Modify (по результатам): `src/lib/mapWCProduct.ts` (маппинги картинок/COA)

- [ ] **Шаг 1: Скрипт сверки**

```js
// scripts/catalog-audit.mjs — сравнить каталог Woo с каталогом нового сайта.
// Запуск: node scripts/catalog-audit.mjs
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(readFileSync('.env', 'utf8').split('\n')
  .filter((l) => l.includes('=') && !l.startsWith('#'))
  .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const auth = Buffer.from(`${env.WC_CONSUMER_KEY}:${env.WC_CONSUMER_SECRET}`).toString('base64');

const wc = await (await fetch(`${env.WC_URL}/wp-json/wc/v3/products?per_page=100&status=publish`, {
  headers: { Authorization: `Basic ${auth}` },
})).json();
const wcSlugs = new Set(wc.map((p) => p.slug));

const src = readFileSync('/mnt/ssd-sata/aussie-peptide-hub-design/src/lib/localProducts.ts', 'utf8');
const designSlugs = new Set([...src.matchAll(/handle:\s*["']([^"']+)["']/g)].map((m) => m[1]));

console.log('В дизайне, но НЕТ в Woo:', [...designSlugs].filter((s) => !wcSlugs.has(s)));
console.log('В Woo, но НЕТ в дизайне:', [...wcSlugs].filter((s) => !designSlugs.has(s)));
console.log('Woo-товары без картинки:', wc.filter((p) => !p.images?.length).map((p) => p.slug));
```

- [ ] **Шаг 2:** Расхождения согласовать с владельцем: недостающие товары добавить в Woo (WP Admin или `api.post('products', …)`, образец полей — `pureform-products-export-raw.json`), картинки из `public/products/`. Слаги Woo не менять — маппинги картинок/COA в `mapWCProduct.ts` подгонять под Woo-слаги.
- [ ] **Шаг 3:** `sitemap.xml`/`robots.txt` из референса перенести с боевым доменом.
- [ ] **Шаг 4: Коммит** — `git commit -m "feat: align catalogue images/COA mappings with Woo products"`

---

## Фаза 5 — QA

### Задача 19к: Playwright-тесты редизайна

**Files:**
- Create/Modify: `tests/catalogue.spec.ts`, `tests/checkout-ui.spec.ts`, `tests/admin-ui.spec.ts`

- [ ] **Шаг 1:** Каталог: ≥1 карточка; нет «PF Admin Auth»/«PF Email Leads»; фильтр категории работает; mobile 2 колонки / desktop 4.
- [ ] **Шаг 2:** Checkout UI (без реального заказа): `page.route('**/api/checkout/bacs', …)` мок → payload содержит line_items с variation_id, нормализованный телефон, coupon_lines; редирект на success.
- [ ] **Шаг 3:** Admin: логин, вкладки, таблица заказов.
- [ ] **Шаг 4:** `npx playwright test` — все зелёные (вкл. существующие юнит-тесты). Коммит — `git commit -m "test: e2e coverage for redesigned UI"`

### Задача 20к: Ручной чек-лист (Required Tests из инструкции)

- [ ] Woo: `node scripts/wc-smoke.mjs` — всё 200; `grep -r "cs_" .next/static` — пусто.
- [ ] Каталог: товары/категории = Woo; скрытые не видны; вариативные с опциями; картинки/COA соответствуют; поиск/фильтры.
- [ ] Цены: regular; активный sale (sale + зачёркнутый regular); истёкший sale откатывается (тестовому товару `date_on_sale_to` = вчера); правки из админки уходят в Woo; out-of-stock вариация не покупается; вариации независимы.
- [ ] Checkout: `04…` нормализуется; валидный купон применяется; просроченный отклоняется; (тестовый заказ уже сделан в Задаче 17).
- [ ] Админка: логин/логаут; смена пароля переживает редеплой (хэш в `pf-admin-auth-v2`); правки товара/вариации; CRUD купонов; статусы/payment/tracking/cancellation; Email Leads; Analytics.
- [ ] Письма: welcome-купон, заказ админу, подтверждение клиенту, контакт, tracking, статус, magic-link.
- [ ] Интеграции: GoAffPro (если секрет получен), TikTok события, AusPost (если креды получены), аккаунты/история заказов.
- [ ] Результаты → `progress/2026-06-XX-qa-report.md`.

---

## Фаза 6 — Деплой и вывод старого сайта

### Задача 21к: Деплой на Vercel

- [ ] **Шаг 1:** `vercel link` → новый проект `pureform-peptides-client` в аккаунте `teng0kuy`.
- [ ] **Шаг 2:** Env (Production + Preview): `WC_URL`, `WC_CONSUMER_KEY`, `WC_CONSUMER_SECRET`, `JWT_SECRET`, `ADMIN_SECRET`, `NEXT_PUBLIC_SITE_URL` (пока `https://<проект>.vercel.app`), `RESEND_API_KEY`, `ADMIN_EMAIL`, `NEXT_PUBLIC_GOAFFPRO_SHOP_ID`, `GOAFFPRO_PAYLOAD_SECRET` (когда будет), `AUSPOST_TRACKING_*` (когда будут). ⚠️ `JWT_SECRET` — тот же, что на старом проде (сессии клиентов).
- [ ] **Шаг 3:** `vercel deploy` (preview) → чек-лист Задачи 20к на preview → `vercel deploy --prod`.
- [ ] **Шаг 4:** Прод-смоук на `*.vercel.app`: HTTPS, cookies (`pf_session`, админская), каталог, checkout-форма, админка, письма.

### Задача 22к: Домен (отложено владельцем — «подключим позже»)

Выполнять только по команде владельца:

- [ ] **Шаг 1:** Уточнить домен (`pureformpeptides.com.au` сейчас на Shopify, `pureformpeptides.co` — на старом Vercel-аккаунте) и доступ к DNS.
- [ ] **Шаг 2:** `vercel domains add <домен>` → смена DNS у регистратора → сертификат.
- [ ] **Шаг 3:** `NEXT_PUBLIC_SITE_URL` = боевой домен → редеплой → письма со ссылками на боевой домен.
- [ ] **Шаг 4:** Второй домен — 308-редирект на основной. Смоук на боевом домене.

### Задача 23к: Вывод старого сайта из эксплуатации

Данные WordPress/WooCommerce НЕ трогаем (решение владельца).

- [ ] **Шаг 1:** После переключения DNS старый Vercel-деплой теряет трафик автоматически. Если владелец даст доступ к старому Vercel-аккаунту — снять кастомные домены; проект не удалять 7 дней (окно отката).
- [ ] **Шаг 2:** Shopify-стор (`v9fd9k-dq.myshopify.com`): судьбу решает владелец вместе с доменом — **ничего не делать без явного подтверждения**.
- [ ] **Шаг 3:** Через 7 дней стабильной работы: удалить старый деплой (при доступе), отозвать неиспользуемые ключи (Shopify Storefront token), задокументировать в `progress/`.

### Задача 24к: Итоговый отчёт (Completion Report из инструкции)

- [ ] `progress/2026-06-XX-completion-report.md`: URL Woo и storefront; счётчики товаров/вариаций/категорий/купонов/скрытых объектов; список env-имён (без значений); заменённые/подтверждённые хардкоды; результаты тестов; ограничения (GoAffPro/AusPost — если креды так и не получены; домен — отложен); подтверждение отсутствия секретов в клиенте.

---

## Порядок и зависимости

```
0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13   (последовательно)
14, 15, 16, 17, 18 — после 13 (17 после 14-15; 14-16, 18 можно параллельно)
16к — в любой момент после 1 (лучше раньше: расхождения каталога влияют на 7–9)
19к → 20к → 21к → [22к → 23к по команде владельца] → 24к
```

**Оставшиеся блокеры (нужны от владельца):**
1. `GOAFFPRO_PAYLOAD_SECRET` — для атрибуции конверсий (Задача 15; сайт работает и без него).
2. `AUSPOST_TRACKING_API_KEY` (+cookie/UA при необходимости) — для лукапа трекинга на сайте (Задача 16; без него — внешняя ссылка).
3. `ADMIN_SECRET` — прежнее прод-значение, либо согласие на новое (Задача 1).
4. Команда на подключение домена + доступ к DNS и старому Vercel-аккаунту (Задачи 22к–23к).
5. Судьба Shopify-стора — вместе с доменом.

## Замечания для портирования (от ревью Задач 3–4)

- Референс `pages/LabReports.tsx` импортирует шесть lovable-дескрипторов `@/assets/coa/*.asset.json`, а `components/Footer.tsx` импортирует `@/assets/logo-footer.png`. В таргете `src/assets` НЕ создаём: при портировании этих файлов заменить импорты на пути `public/lab-reports/*.jpeg` (для COA) и `public/images/logo-footer.png` (для логотипа футера) соответственно.
- `animate-scale-in`, используемый в референсном `ProductDetail.tsx`, не определён даже в самом референсе (молчаливый no-op) — не пытаться его использовать при портировании.
