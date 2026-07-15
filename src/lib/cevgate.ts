import crypto from 'crypto';

/**
 * Thin REST client for the CevGate hosted-checkout API.
 *
 * Our store is headless: WooCommerce only holds products/orders, the storefront
 * and checkout live in this Next.js app. The CevGate WooCommerce *plugin* only
 * works on the standard WC checkout page (which we don't render), so we talk to
 * the CevGate REST API directly from our server instead — the same way the
 * (now dead) Stripe scaffold was wired.
 *
 * Docs: https://cevgate.com/developers#quick-start
 *   Base:      https://cevgate.com/wp-json/cevgate/v1   (WordPress REST on their side)
 *   Auth:      Authorization: Bearer <secret key>   (cg_secret_… / cg_test_…)
 *   Rate limit 120 req/min  (X-RateLimit-Remaining header)
 *   Idempotency via the Idempotency-Key header
 */

const API_BASE = (process.env.CEVGATE_API_BASE ?? 'https://cevgate.com/wp-json/cevgate/v1').replace(/\/+$/, '');

/**
 * Server-side calls (create session, refund) require the SECRET key.
 * A publishable key (cg_live_pub_… / cg_test_pub_…) is NOT authorized for these
 * and CevGate will respond 401/403. We prefer CEVGATE_SECRET_KEY and fall back
 * to CEVGATE_API_KEY only for convenience — but the value must be a secret key.
 */
function secretKey(): string {
  const key = (process.env.CEVGATE_SECRET_KEY ?? process.env.CEVGATE_API_KEY ?? '').trim();
  if (!key) throw new Error('CevGate secret key is not configured (set CEVGATE_SECRET_KEY)');
  return key;
}

export interface CreateCheckoutSessionParams {
  /** Amount in the smallest currency unit (cents). */
  amount: number;
  /** ISO currency code, lowercase (e.g. "usd"). */
  currency: string;
  /** Required by CevGate. Shown on the hosted checkout page. */
  description: string;
  successUrl: string;
  cancelUrl: string;
  customerEmail?: string;
  metadata?: Record<string, string>;
  /** Dedupe key so a retried request never creates a second session/charge. */
  idempotencyKey?: string;
}

export interface CheckoutSession {
  id: string;
  status: string;
  amount: number;
  currency: string;
  checkout_url: string;
  metadata?: Record<string, string>;
  expires_at?: string;
  created_at?: string;
}

/** POST /checkout/sessions → hosted checkout session we redirect the buyer to. */
export async function createCheckoutSession(params: CreateCheckoutSessionParams): Promise<CheckoutSession> {
  const headers: Record<string, string> = {
    'Authorization': `Bearer ${secretKey()}`,
    'Content-Type': 'application/json',
  };
  if (params.idempotencyKey) headers['Idempotency-Key'] = params.idempotencyKey;

  const res = await fetch(`${API_BASE}/checkout/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      amount: params.amount,
      currency: params.currency,
      description: params.description,
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      ...(params.customerEmail ? { customer_email: params.customerEmail } : {}),
      ...(params.metadata ? { metadata: params.metadata } : {}),
    }),
    cache: 'no-store',
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`CevGate create session failed (${res.status}): ${text.slice(0, 500)}`);
  }
  return JSON.parse(text) as CheckoutSession;
}

/**
 * Verify a CevGate webhook signature.
 *
 * Header: `CevGate-Signature: t=<unix_ts>,v1=<hex_hmac>`
 * Signed payload: `${t}.${rawBody}` with HMAC-SHA256 keyed by the webhook secret.
 * Compared with timingSafeEqual to avoid leaking timing.
 *
 * @param rawBody  The exact request body bytes (read BEFORE JSON parsing).
 * @param header   Value of the CevGate-Signature header.
 * @param secret   CEVGATE_WEBHOOK_SECRET (returned when the endpoint is registered).
 */
export function verifyWebhookSignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header || !secret) return false;

  const parts = Object.fromEntries(
    header.split(',').map((kv) => {
      const idx = kv.indexOf('=');
      return [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()];
    }),
  ) as { t?: string; v1?: string };

  if (!parts.t || !parts.v1) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${parts.t}.${rawBody}`)
    .digest('hex');

  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(parts.v1, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/** Shape of the CevGate webhook event body (see docs §Webhooks). */
export interface CevGateWebhookEvent {
  id: string;
  type: string;
  created: number;
  data: {
    session_id?: string;
    transaction_id?: string;
    amount?: number;
    currency?: string;
    payment_status?: string;
    customer_email?: string;
    metadata?: Record<string, string>;
  };
}
