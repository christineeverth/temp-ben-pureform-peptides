# Integration Verification — 2026-06-11 (Задачи 14, 17, 18)

Branch: `feature/new-design-2026`. WooCommerce: pureformpeptidesstore (live staging). All
destructive test artifacts cleaned up. No secret values recorded in this file.

## Задача 14 — Готовые интеграции (VERIFIED)

- **v2 storage schema** — matches plan:
  - `adminPasswordStore.ts`: `CURRENT_CONFIG_SKU = 'pf-admin-auth-v2'`, `HASH_META_KEY = 'pf_admin_password_hash'`
  - `emailLeads.ts`: `CURRENT_STORE_SKU = 'pf-email-leads-v2'`, `STORE_META_KEY = 'pf_email_leads_v1'`
- **Admin auth** — `POST /api/admin/auth` with `{password: ADMIN_SECRET}` → `{"ok":true}` + `pf_admin` HttpOnly session cookie. Unauthed admin API → 401 (guard confirmed).
- **Admin UI** (`/admin`, server component) renders 200 with live WC data (orders/products/coupons loaded server-side via props). Tabs: Orders, Products, Coupons, Emails (Email Leads), Password, Analytics.
  - Note: there is no `GET /api/admin/orders` or `/api/admin/products` list route (those 404 by design — data is SSR'd). `GET /api/admin/coupons` is 405 (POST-only create); coupon deletes go through `/api/admin/coupons/[id]`. `GET /api/admin/email-leads` returns 200 JSON.
- **Subscribe flow** — `POST /api/subscribe {email:"delivered@resend.dev"}` → `{ok:true, results:[lead_recorded, coupon_created, email_sent]}`.
  - Coupon (id 698, since DELETED): 15% percent, individual_use, usage_limit 1, usage_limit_per_user 1, expiry +30d, email_restrictions=[delivered@resend.dev], free_shipping false. ✓
  - Lead recorded with source `coupon`, then soft-removed via admin DELETE API. ✓
- **BACS bank details** — `GET /api/bank-details` returns bank/accountName/bsb/account. Source: Woo `payment_gateways/bacs` has no JSON instructions configured, so values come from `FALLBACK_BANK_DETAILS` (env / hardcoded default). Account number masked: ...6954.

## Задача 17 — Тестовый заказ + пиксели

- **TikTok pixel** — `ttq.load('D7HC8S3C77UBV63HR5D0')` in `layout.tsx` (owner-confirmed). ✓
- **Google Tag — FIX APPLIED**: `layout.tsx` previously injected gtag unconditionally with a hardcoded
  fallback ID. Now gated on `NEXT_PUBLIC_GOOGLE_TAG_ID` being set; unset → no script injected, no
  `AW-…` reference, `googleTag.ts` helpers no-op via `window.gtag` guard. Verified at runtime: homepage
  has 0 googletagmanager refs, 0 `AW-` refs, TikTok pixel still present.
- **TikTok events wired** (all 4 present after redesign):
  - ViewContent — `src/components/products/ProductDetailClient.tsx:129`
  - AddToCart — `src/components/products/ProductDetailClient.tsx:152`
  - InitiateCheckout — `src/app/checkout/page.tsx:296`
  - PlaceAnOrder — `src/app/checkout/success/page.tsx:132`
- **TEST ORDER** (authorized, exactly one): order **#699**, product DSIP 10MG (id 81) qty 1.
  - Created status `on-hold`, set_paid false, payment_method `bacs`, line total $59.95 (qty 1 → no bundle
    discount), shipping $14.95 (subtotal <$200), total $74.90. Phone `0412345678` normalized to
    `+61412345678`. Email delivered@resend.dev. ✓
  - Side effects: admin notification + customer confirmation emails attempted (no failures logged), order
    lead recorded. ✓
  - Status transition: PATCH → `confirmed` (pf_order_status meta = confirmed, WC native = processing) →
    PATCH → `cancelled` (pf_order_status = cancelled, WC native = cancelled). ✓
  - **Stock**: 5 → 4 on creation → restored to 5 on cancellation. ✓

## Задача 18 — Аудит захардкоженных значений

| Category | Hits |
|---|---|
| (a) Intentional brand/copy | `noreply@pureformpeptides.co` FROM (verified domain); `pureformpeptides.store@gmail.com` support email (contact/faq/policy pages, email templates); `pureformpeptides.com.au` / `hello@…` brand copy in static pages + footer; `pureformpeptides.co` JSON-LD/footer text; `D7HC8S3C77UBV63HR5D0` TikTok (owner-confirmed); `xwsrpxrlzd` GoAffPro shop-id fallback (owner default); `pf-analytics@pureformpeptides.co` internal sentinel; auth route `host`-derived base with `.co` fallback |
| (b) Moved to env — FIXED | `email.ts` Shop-Now link → `NEXT_PUBLIC_SITE_URL`; `email.ts` WooCommerce admin order link → `WC_URL` |
| (b) Pre-existing env fallback, left as-is | `auth/{logout,magic,verify}` use `NEXT_PUBLIC_SITE_URL ?? 'https://pureformpeptides.com.au'` — already env-driven, fallback acceptable |
| (c) Suspicious | None |

- The `AW-18134223277` hardcoded Google Tag fallback (was category b/c) is removed — handled by the Задача 17 guard fix.
- **GoAffPro** (deferred, no creds): `/api/goaffpro/conversion` returns 500 "secure payload is not
  configured" when `GOAFFPRO_PAYLOAD_SECRET` absent; success page wraps the call in try/catch → degrades
  silently. Graceful. ✓
- **Build**: `npm run build` exit 0.
- **Client bundle secret scan** (`.next/static`): no `cs_`, no WC_CONSUMER_SECRET, no ADMIN_SECRET, no
  Resend `re_` key, no JWT_SECRET. Clean. ✓

## Cleanup confirmation
- Test coupon (id 698) deleted from Woo (force). ✓
- Test email lead delivered@resend.dev soft-removed via admin API (0 active entries). ✓
- Test customer (id 279484195, delivered@resend.dev) deleted from Woo (force). ✓
- Test order #699 cancelled; stock restored. ✓
