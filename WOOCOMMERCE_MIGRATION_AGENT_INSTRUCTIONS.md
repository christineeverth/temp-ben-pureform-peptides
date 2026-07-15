# WooCommerce Integration Replication Instructions

## Objective

Replicate the existing Pureform storefront-to-WooCommerce integration in a second
storefront and WooCommerce instance. The target must preserve the same functional
behavior:

- WooCommerce is the source of truth for products, variations, categories, prices,
  sale dates, stock, customers, orders, coupons, and bank-transfer settings.
- The existing custom admin panel controls orders, products, variations, coupons,
  email leads, admin password, and internal analytics.
- Checkout creates real WooCommerce orders and validates live WooCommerce stock.
- Signup, order, coupon, status, tracking, and contact emails continue to work.
- GoAffPro coupon/referral attribution and conversion tracking continue to work.
- Email-lead collection and CSV export continue to work.
- Customer accounts, order history, tracking lookup, Google Tag, and TikTok Pixel
  continue to work.

Do not reuse source-store secrets, tokens, customer data, or tracking identifiers
unless the owner explicitly authorizes it. Replicate behavior and settings, then
insert target-store credentials and IDs.

## Source Project

Use the existing project as the implementation reference:

`pureform-peptides-client`

Important reference files:

- `src/lib/woocommerce.ts`: shared WooCommerce REST API client.
- `src/types/woocommerce.ts`: WooCommerce response contracts.
- `src/lib/mapWCProduct.ts`: maps Woo products/variations to storefront products.
- `src/app/products/page.tsx`: product catalogue, categories, filters, availability.
- `src/app/product/[slug]/page.tsx`: product details and variable products.
- `src/app/checkout/page.tsx`: cart checkout UI and coupon application.
- `src/app/api/checkout/bacs/route.ts`: bank-transfer order creation.
- `src/lib/checkoutStock.ts`: server-side stock validation.
- `src/app/admin/*`: custom admin UI.
- `src/app/api/admin/*`: custom admin API routes.
- `src/lib/emailLeads.ts`: email-lead aggregation and WooCommerce-backed storage.
- `src/lib/adminPasswordStore.ts`: admin password hash storage in WooCommerce.
- `src/lib/email.ts`: Resend email templates and notifications.
- `src/lib/goaffpro.ts`: GoAffPro conversion payload.
- `src/lib/auspostTracking.ts`: Australia Post tracking integration.
- `src/lib/auth.ts` and `src/app/api/auth/*`: customer authentication.
- `src/lib/orderStatus.ts`: custom-to-WooCommerce order-status mapping.
- `src/lib/bankDetails.ts`: WooCommerce BACS/bank-details integration.
- `src/app/api/analytics/*`: internal storefront event log stored in WooCommerce.

## Architecture

### WooCommerce is the database

The storefront does not maintain a separate application database. It uses
WooCommerce REST API `wc/v3` for:

- `products`
- `products/{id}/variations`
- `products/categories`
- `customers`
- `orders`
- `coupons`
- `payment_gateways/bacs`

All WooCommerce calls must remain server-side. Never expose the consumer secret to
browser/client code.

### Special WooCommerce-backed application storage

The project also stores application data in hidden/draft WooCommerce objects:

| Purpose | Woo object | Identifier | Meta key |
|---|---|---|---|
| Admin password hash | Hidden draft product | SKU `pf-admin-auth-v2`, name `PF Admin Auth` | `pf_admin_password_hash` |
| Email leads | Hidden draft product | SKU `pf-email-leads-v2`, name `PF Email Leads` | `pf_email_leads_v1` |
| Internal pixel events | Woo customer | Email `pf-analytics@pureformpeptides.co` | `pf_pixel_events` |

Legacy identifiers supported by the code:

- Admin config SKU `pf-admin-config-v1`
- Legacy email-lead customer `pf-email-leads@pureformpeptides.co`

The hidden products must have:

- `status: draft`
- `catalog_visibility: hidden`
- `type: simple`
- `regular_price: "0"`

They must never appear in the storefront catalogue. Preserve
`isStorefrontVisibleProduct()` filtering in `src/lib/mapWCProduct.ts`.

## Required Environment Variables

Create new target values and configure them in local environment and deployment
environment:

```env
# Required WooCommerce integration
WC_URL=https://target-wordpress-domain.example
WC_CONSUMER_KEY=ck_target_key
WC_CONSUMER_SECRET=cs_target_secret

# Required application auth
JWT_SECRET=strong-random-secret
ADMIN_SECRET=strong-initial-admin-password-and-session-secret
NEXT_PUBLIC_SITE_URL=https://target-storefront-domain.example

# Required email
RESEND_API_KEY=re_target_key
ADMIN_EMAIL=target-operations-email@example.com

# GoAffPro
NEXT_PUBLIC_GOAFFPRO_SHOP_ID=target-goaffpro-shop-id
GOAFFPRO_PAYLOAD_SECRET=target-goaffpro-secure-payload-secret

# Analytics
NEXT_PUBLIC_GOOGLE_TAG_ID=target-google-tag-id

# Optional Google login
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Optional Stripe flow
STRIPE_SECRET_KEY=

# Bank-details fallback
NEXT_PUBLIC_BANK_NAME=
NEXT_PUBLIC_BANK_ACCOUNT_NAME=
NEXT_PUBLIC_BANK_BSB=
NEXT_PUBLIC_BANK_ACCOUNT=

# Australia Post tracking
AUSPOST_TRACKING_API_KEY=
AUSPOST_TRACKING_COOKIE=
AUSPOST_TRACKING_USER_AGENT=
AUSPOST_TRACKING_NEWRELIC=
AUSPOST_TRACKING_TRACEPARENT=
AUSPOST_TRACKING_TRACESTATE=
```

Do not copy the source Vercel token, WooCommerce API keys, Resend key, GoAffPro
secret, Google IDs, TikTok Pixel ID, Australia Post cookies, or admin password.

## Mandatory Hardcoded-Value Audit

Before deployment, search the entire project for source-store identifiers:

```powershell
rg -n "pureform|pureformpeptides|wpcomstaging|GOAFFPRO|xwsrpxrlzd|AW-|D7HC|gmail.com|noreply@" src public
```

Replace or move to environment/config:

- Brand name and email sender.
- Support/admin email addresses.
- Storefront URLs in emails.
- WooCommerce admin order URL.
- GoAffPro shop ID.
- TikTok Pixel ID.
- Google Tag ID.
- Metadata title/description.
- Bank account fallback values.
- Analytics storage customer email.
- Static image and COA mappings where product slugs differ.

No source-store destination may remain unless explicitly required.

## WooCommerce Target Preparation

1. Install WordPress and WooCommerce on the target.
2. Enable HTTPS.
3. Set currency to AUD and configure Australian tax/shipping behavior as required.
4. Enable Direct Bank Transfer (`bacs`).
5. Create REST API keys with read/write permissions.
6. Verify the API:

```text
GET /wp-json/wc/v3/products
GET /wp-json/wc/v3/orders
GET /wp-json/wc/v3/coupons
GET /wp-json/wc/v3/customers
GET /wp-json/wc/v3/payment_gateways/bacs
```

7. Configure BACS details. The current code first reads
   `payment_gateways/bacs.settings.instructions` as JSON:

```json
{
  "bank": "Bank name",
  "accountName": "Account name",
  "bsb": "000 000",
  "account": "0000 0000"
}
```

It falls back to dedicated BACS fields and then environment variables.

## Data Migration

### Export from the source WooCommerce

Export these resources using the WooCommerce REST API, not only the basic
WooCommerce product CSV:

- Product categories.
- Products, including:
  - type
  - name
  - slug
  - SKU
  - status
  - catalogue visibility
  - descriptions
  - purchase note
  - regular price
  - sale price
  - sale start/end dates
  - stock settings and quantities
  - backorder setting
  - categories
  - attributes
  - gallery images
  - menu order
- Variations with:
  - attributes/options
  - regular price
  - sale price
  - sale end date
  - stock quantity/status
  - backorders
  - image
- Coupons and restrictions.
- BACS settings.
- Hidden application products and their meta data.

Only migrate historical customers, orders, email leads, and analytics if the owner
explicitly authorizes moving personal/customer data.

### Import order

Import in this sequence:

1. Categories.
2. Product attributes/options.
3. Parent products.
4. Product variations.
5. Product images/gallery.
6. Coupons.
7. BACS settings.
8. Hidden application products/meta.
9. Optional authorized customer/order history.

Maintain a source-ID to target-ID map. Woo IDs will change. Never hardcode source
Woo product IDs or variation IDs in the target.

### Slugs and SKUs

Preserve slugs and SKUs when possible because the storefront resolves products by
slug and uses SKU/slug for image fallbacks and hidden-object discovery.

If a slug changes:

- Update local image mapping in `src/lib/mapWCProduct.ts`.
- Update suggestion image mapping.
- Update any COA/static asset mapping.
- Test cart and checkout resolution.

## Product and Pricing Behavior

Preserve `mapWCProduct()` behavior:

- Woo regular price is the normal storefront price.
- Woo sale price is used only while the sale is active.
- Expired sales must revert to regular price.
- Variable products load all variations.
- Variable product cards use the first/available variation price when needed.
- Stock is considered purchasable only when `stock_status === "instock"`.
- Checkout must perform server-side stock validation before creating an order.
- Products with `catalog_visibility: hidden` or special internal SKUs must not
  appear in the catalogue.
- Product categories drive dynamic filters.

The storefront currently supports bundle discounts:

- Quantity 2: 5% discount.
- Quantity 3 or more: 10% discount.

These discounts are calculated in the storefront and written to Woo order line
item totals. Preserve this behavior or explicitly replace it with Woo-native rules.

## Checkout and Orders

Preserve the BACS checkout flow:

1. Validate and normalize Australian phone numbers.
2. Validate every cart item against live Woo stock.
3. Resolve product by slug and variation by variation ID.
4. Find/create Woo customer by email.
5. Create Woo order with:
   - `payment_method: "bacs"`
   - `set_paid: false`
   - `status: "on-hold"`
   - billing/shipping addresses
   - line items and variation IDs
   - coupon lines
   - shipping line
6. Send admin order notification.
7. Send customer confirmation with bank details.
8. Record email lead with source `order`.
9. Redirect to success page.
10. Trigger Google, TikTok, and GoAffPro conversion tracking.

Never trust price, stock, coupon validity, or order total from browser input
without server-side validation.

## Coupons and Referral Codes

Preserve:

- Public coupon validation route.
- Expiry, minimum order, and usage-limit validation.
- Admin create/update/delete coupon UI.
- Existing-code behavior: update coupon instead of failing with duplicate code.
- Email popup flow:
  - Generate unique `WELCOME15-XXXXXX` code.
  - Create 15% individual-use Woo coupon.
  - Restrict to subscriber email.
  - One use only.
  - Expires after 30 days.
  - Send coupon email.
  - Record email lead with source `coupon`.

### GoAffPro

Configure the target GoAffPro account separately:

- Install loader globally using target `NEXT_PUBLIC_GOAFFPRO_SHOP_ID`.
- Configure referral tracking.
- Configure coupon attribution.
- Configure commission and payout method in GoAffPro dashboard.
- Assign target coupon/referral codes to target affiliates.
- Configure target `GOAFFPRO_PAYLOAD_SECRET`.

On the success page:

1. Call `/api/goaffpro/conversion` with order number and billing email.
2. Server verifies the Woo order.
3. Server signs order payload.
4. Client calls `window.goaffproTrackConversion(token)`.

Verify the signed payload contains correct total, coupon codes, products, customer,
shipping, discounts, and currency.

## Custom Admin Panel

The target must expose the existing `/admin` panel and its tabs:

- Orders
- Products
- Coupons
- Email Leads
- Password
- Analytics

### Admin authentication

- Initial/fallback password comes from `ADMIN_SECRET`.
- Session cookie is HMAC-signed using `ADMIN_SECRET`.
- Updated password hash is stored in hidden Woo product SKU
  `pf-admin-auth-v2`, meta key `pf_admin_password_hash`.
- Hidden product must not appear in the catalogue.

### Product management

Admin APIs must update WooCommerce directly:

- Product name.
- Regular price.
- Sale price.
- Sale end date.
- Stock quantity.
- Stock status/stock management.
- Variation regular/sale prices.
- Variation stock.
- Variation sale end date.

Variable products must be editable per variation. Example: a discount or stock
change for 10mg must not affect 20mg.

### Order management

Preserve custom statuses:

- pending
- confirmed
- processing
- backorder
- shipped
- delivered
- cancelled

Woo-native status is stored normally; custom status is stored in order meta:

- `pf_order_status`
- `pf_cancellation_reason`
- `pf_payment_status`
- `pf_tracking_number`
- `pf_tracking_carrier`

Status, shipment, and tracking changes send customer emails where configured.

### Email leads and CSV export

Preserve email aggregation from:

- Coupon subscriptions.
- Account signups.
- Orders.

Email leads are stored in hidden product SKU `pf-email-leads-v2`, meta
`pf_email_leads_v1`.

Admin must support:

- Synchronize existing Woo customers/orders/coupon restrictions.
- Search by email/name/source.
- Source labels: `coupon`, `signup`, `order`.
- Remove/soft-delete email.
- Download CSV.

## Customer Accounts

Preserve:

- Email/password signup.
- Password hashes stored in Woo customer meta `pf_password_hash`.
- Google signup marker in Woo customer meta `pf_auth_provider=google`.
- JWT session cookie `pf_session`.
- Customer profile and address updates written to Woo customer.
- Customer order history read from Woo orders and filtered by exact billing email.
- Optional magic-link and Google login.

## Tracking

Preserve order tracking behavior:

- Admin saves tracking number/carrier to Woo order meta.
- Customer lookup requires both tracking number and billing email.
- Australia Post tracking response includes current status and full event history.
- Tracking email is sent after admin saves tracking number.

Use target Australia Post credentials/cookies. Do not copy stale source cookies.

## Analytics

Preserve:

- Google Tag loader and storefront events.
- TikTok Pixel loader and events:
  - ViewContent
  - AddToCart
  - InitiateCheckout
  - PlaceAnOrder
- Internal admin event table.

Internal event table is not TikTok Ads Manager. It stores the latest 200 events in
Woo customer meta `pf_pixel_events`. Use a target-specific analytics storage email
instead of the source email.

## Email Configuration

Use a target verified Resend sender domain. Replace all source-specific values in
`src/lib/email.ts`:

- `FROM`
- admin recipient
- support email
- brand name
- storefront URLs
- Woo admin order URL
- footer/legal copy

Test:

- Welcome coupon email.
- Admin order email.
- Customer order confirmation.
- Contact form email.
- Tracking email.
- Status email.
- Magic-link email.

Email failure must not prevent order creation, but must be logged.

## Deployment Procedure

1. Copy the cleaned source project.
2. Remove `.next`, `node_modules`, `.vercel`, logs, caches, test artifacts, and
   source secrets.
3. Replace brand-specific and source-store hardcoded values.
4. Configure target env variables locally.
5. Run:

```powershell
npm install
npm run build
npx playwright test
```

6. Deploy to the target Vercel project/account.
7. Add the same env variables to Vercel Production/Preview as required.
8. Connect target domain.
9. Verify HTTPS and cookies.

## Required Tests

### WooCommerce connectivity

- Products, categories, variations, customers, coupons, orders, and BACS API
  return successfully.
- REST keys are read/write and never exposed client-side.

### Catalogue

- Products and categories match target WooCommerce.
- Internal hidden products do not appear.
- Variable products show correct options.
- Product images and COAs match correct products.
- Desktop shows four products per row; mobile shows two.
- Search and filters work.

### Pricing and stock

- Regular price displays correctly.
- Active sale displays sale and regular price.
- Expired sale reverts to regular price.
- Stock updates from admin synchronize to Woo.
- Out-of-stock variation cannot be purchased.
- Different variations can have different stock/sale settings.

### Checkout

- AU local phone `04...` normalizes correctly.
- Valid coupon applies.
- Invalid/expired/limited coupon is rejected.
- BACS order is created in target WooCommerce.
- Correct products, variations, totals, coupon, shipping, customer, and address
  are stored.
- Out-of-stock checkout is blocked server-side.
- No test order is created during dry-run tests unless explicitly authorized.

### Admin

- Admin login/logout works.
- Password change survives redeployment.
- Product/variation name, price, sale, expiry, and stock updates work.
- Coupon create/update/delete works.
- Order status, payment status, backorder, tracking, and cancellation reason work.
- Email Leads sync/search/remove/CSV work.
- Analytics table reads events.

### Integrations

- Resend emails arrive.
- GoAffPro receives conversion and coupon attribution.
- Google and TikTok events fire.
- Australia Post tracking displays status and full history.
- Customer signup/login/account/order history work.

## Completion Report

The implementing agent must provide:

1. Target WooCommerce URL and storefront URL.
2. List of migrated resource counts:
   - categories
   - products
   - variations
   - coupons
   - hidden app-storage products
   - optional authorized customers/orders/leads
3. List of environment variable names configured, without secret values.
4. List of hardcoded source identifiers removed/replaced.
5. Test results and evidence.
6. Known limitations or failed migrations.
7. Confirmation that no source credentials or unauthorized personal data remain.

## Agent Execution Rule

Do not stop after producing a plan. Inspect the target project and WooCommerce,
implement the integration, migrate authorized data, run tests, fix failures, deploy,
and verify production end-to-end. Do not silently skip a failed WooCommerce,
email, referral, analytics, or tracking integration.
