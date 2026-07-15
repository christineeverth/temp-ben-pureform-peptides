# Pure Form Peptides

Production storefront built with Next.js 16, React 19, and WooCommerce/Stripe integrations.

## Requirements

- Node.js 20+
- npm 10+

## Local development

```bash
npm ci
npm run dev
```

## Production checks

```bash
npm run lint
npm run build
```

## Environment variables

Copy `.env.local.example` to `.env.local` for local work.

Required:

- `WC_URL`
- `WC_CONSUMER_KEY`
- `WC_CONSUMER_SECRET`
- `STRIPE_SECRET_KEY`
- `RESEND_API_KEY`
- `JWT_SECRET`
- `NEXT_PUBLIC_SITE_URL`
- `ADMIN_SECRET`

Optional, depending on enabled features:

- `ADMIN_EMAIL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `NEXT_PUBLIC_BANK_NAME`
- `NEXT_PUBLIC_BANK_ACCOUNT_NAME`
- `NEXT_PUBLIC_BANK_BSB`
- `NEXT_PUBLIC_BANK_ACCOUNT`

## Notes

- Local secret files are intentionally excluded from the client delivery bundle.
- `node_modules`, build output, tests, internal notes, and agent/worktree files are intentionally omitted.
