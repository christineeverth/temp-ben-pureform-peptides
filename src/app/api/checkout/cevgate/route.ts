import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';
import { recordEmailLead } from '@/lib/emailLeads';
import { assertCheckoutItemsPurchasable, CheckoutStockError } from '@/lib/checkoutStock';
import { normalizeAustralianPhone } from '@/lib/phone';
import { getBundleDiscountPercent } from '@/lib/bundleDiscount';
import { createCheckoutSession } from '@/lib/cevgate';

/**
 * Card checkout via CevGate hosted checkout.
 *
 * Mirrors the order-assembly of `../bacs/route.ts` (stock check, bundle
 * discount, customer upsert), but creates the Woo order as `pending` and then
 * opens a CevGate checkout session. The buyer is redirected to CevGate's hosted
 * page; on success CevGate fires a webhook (../../webhooks/cevgate) that flips
 * the order to paid → the success-page timeline lights up on its own.
 *
 * Confirmation emails are intentionally NOT sent here — they're sent from the
 * webhook after payment actually succeeds, so abandoned card checkouts don't
 * receive a false "order confirmed" email.
 */

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  address2: string;
  city: string;
  state: string;
  postcode: string;
  notes?: string;
}

interface CartItem {
  slug: string;
  variationId?: number;
  name: string;
  originalPrice: number;
  qty: number;
}

interface CevgateRequest {
  formData: FormData;
  items: CartItem[];
  couponCode?: string;
  shippingCost?: number;
}

interface WCCustomer {
  id: number;
  email: string;
}

function bundleDiscount(qty: number): number {
  return getBundleDiscountPercent(qty) / 100;
}

/** Find existing WooCommerce customer by email, or create one. 0 = guest. */
async function upsertCustomer(formData: FormData): Promise<number> {
  try {
    const { data: found } = await api.get('customers', { email: formData.email, per_page: 1 });
    const existing = found as WCCustomer[];
    if (existing.length > 0) return existing[0].id;

    const username = formData.email.split('@')[0].replace(/[^a-z0-9]/gi, '_').toLowerCase()
      + '_' + Math.random().toString(36).slice(2, 7);

    const address = {
      first_name: formData.firstName,
      last_name: formData.lastName,
      address_1: formData.address,
      address_2: formData.address2 || '',
      city: formData.city,
      state: formData.state,
      postcode: formData.postcode,
      country: 'AU',
    };

    const { data: created } = await api.post('customers', {
      email: formData.email,
      first_name: formData.firstName,
      last_name: formData.lastName,
      username,
      billing: { ...address, email: formData.email, phone: formData.phone || '' },
      shipping: address,
    });
    return (created as WCCustomer).id;
  } catch (err) {
    console.error('[cevgate/checkout] customer upsert failed (order continues as guest):', err);
    return 0;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { formData, items, couponCode, shippingCost = 0 } = (await req.json()) as CevgateRequest;

    const normalizedPhone = normalizeAustralianPhone(formData.phone ?? '');
    if (!normalizedPhone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }
    if (!normalizedPhone.startsWith('+')) {
      return NextResponse.json({ error: 'Enter a valid phone number, e.g. +61 400 000 000 or 0400 000 000' }, { status: 400 });
    }
    formData.phone = normalizedPhone;

    await assertCheckoutItemsPurchasable(
      items.map((item) => ({ slug: item.slug, variationId: item.variationId, name: item.name, qty: item.qty })),
    );

    const [lineItems, customerId] = await Promise.all([
      Promise.all(
        items.map(async (item) => {
          let result = await api.get('products', { slug: item.slug, per_page: 1 });
          let products = result.data as Array<{ id: number }>;
          let variationId = item.variationId;

          if (!products[0]) {
            const match = item.slug.match(/^(.+)-(\d+)$/);
            if (match) {
              variationId = variationId ?? parseInt(match[2], 10);
              result = await api.get('products', { slug: match[1], per_page: 1 });
              products = result.data as Array<{ id: number }>;
            }
          }

          if (!products[0]) throw new Error(`Product not found: ${item.slug}`);
          const discount = bundleDiscount(item.qty);
          const subtotal = (item.originalPrice * item.qty).toFixed(2);
          const total = (item.originalPrice * (1 - discount) * item.qty).toFixed(2);
          return {
            product_id: products[0].id,
            quantity: item.qty,
            subtotal,
            total,
            ...(variationId ? { variation_id: variationId } : {}),
          };
        }),
      ),
      upsertCustomer(formData),
    ]);

    const address = {
      first_name: formData.firstName,
      last_name: formData.lastName,
      address_1: formData.address,
      address_2: formData.address2 || '',
      city: formData.city,
      state: formData.state,
      postcode: formData.postcode,
      country: 'AU',
    };

    // Order starts unpaid + pending; the webhook flips it to paid/processing.
    const { data: order } = await api.post('orders', {
      payment_method: 'cevgate',
      payment_method_title: 'Credit/Debit Card',
      set_paid: false,
      status: 'pending',
      customer_id: customerId,
      customer_note: formData.notes?.trim() || '',
      billing: { ...address, email: formData.email, phone: formData.phone || '' },
      shipping: address,
      line_items: lineItems,
      coupon_lines: couponCode ? [{ code: couponCode }] : [],
      shipping_lines: shippingCost > 0 ? [
        { method_id: 'flat_rate', method_title: 'Australia Post Express', total: shippingCost.toFixed(2) },
      ] : [],
    });

    const wcOrder = order as { id: number; number: string; total: string };

    // The CevGate merchant account processes AUD natively — send the order
    // total in AUD cents directly (no currency conversion).
    const audTotal = Number(wcOrder.total);
    const cents = Math.round(audTotal * 100);
    console.log('[cevgate/checkout] order created', {
      orderId: wcOrder.id, orderNumber: wcOrder.number, audTotal, audCents: cents,
    });

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/+$/, '');
    const successUrl =
      `${siteUrl}/checkout/success?order=${encodeURIComponent(wcOrder.number)}` +
      `&id=${wcOrder.id}` +
      `&email=${encodeURIComponent(formData.email)}` +
      `&total=${audTotal.toFixed(2)}`;

    const session = await createCheckoutSession({
      amount: cents,
      currency: 'aud',
      description: `Pureform Peptides order #${wcOrder.number}`,
      successUrl,
      cancelUrl: `${siteUrl}/checkout`,
      customerEmail: formData.email,
      metadata: {
        order_id: String(wcOrder.id),
        order_number: wcOrder.number,
        aud_total: audTotal.toFixed(2),
      },
      idempotencyKey: `order-${wcOrder.id}`,
    });

    // Capture the lead at intent time (email only — no confirmation yet).
    void recordEmailLead({
      email: formData.email,
      source: 'order',
      firstName: formData.firstName,
      lastName: formData.lastName,
    }).catch((e) => console.error('[cevgate/checkout] lead record failed:', e));

    return NextResponse.json({ checkout_url: session.checkout_url, orderId: wcOrder.id, orderNumber: wcOrder.number });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[cevgate/checkout] failed:', message);
    return NextResponse.json({ error: message }, { status: err instanceof CheckoutStockError ? 400 : 500 });
  }
}
