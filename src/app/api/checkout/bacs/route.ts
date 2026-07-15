import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';
import { sendCustomerOrderConfirmationEmail, sendOrderEmail } from '@/lib/email';
import { recordEmailLead } from '@/lib/emailLeads';
import { assertCheckoutItemsPurchasable, CheckoutStockError } from '@/lib/checkoutStock';
import { normalizeAustralianPhone } from '@/lib/phone';
import { getBundleDiscountPercent } from '@/lib/bundleDiscount';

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

interface BacsRequest {
  formData: FormData;
  items: CartItem[];
  couponCode?: string;
  shippingCost?: number;
}

/** Bundle discount fraction (e.g. 0.10 for 10% off) for a given unit count. */
function bundleDiscount(qty: number): number {
  return getBundleDiscountPercent(qty) / 100;
}

interface WCCustomer {
  id: number;
  email: string;
}

/**
 * Find existing WooCommerce customer by email, or create a new one.
 * Returns the customer ID (> 0), or 0 if creation fails (order continues as guest).
 */
async function upsertCustomer(formData: FormData): Promise<number> {
  try {
    // 1. Look up existing customer by email
    const { data: found } = await api.get('customers', { email: formData.email, per_page: 1 });
    const existing = found as WCCustomer[];
    if (existing.length > 0) {
      console.log('[bacs/checkout] existing customer found', { id: existing[0].id });
      return existing[0].id;
    }

    // 2. No existing customer — create one
    const username = formData.email.split('@')[0].replace(/[^a-z0-9]/gi, '_').toLowerCase()
      + '_' + Math.random().toString(36).slice(2, 7);

    const { data: created } = await api.post('customers', {
      email: formData.email,
      first_name: formData.firstName,
      last_name: formData.lastName,
      username,
      billing: {
        first_name: formData.firstName,
        last_name: formData.lastName,
        address_1: formData.address,
        address_2: formData.address2 || '',
        city: formData.city,
        state: formData.state,
        postcode: formData.postcode,
        country: 'AU',
        email: formData.email,
        phone: formData.phone || '',
      },
      shipping: {
        first_name: formData.firstName,
        last_name: formData.lastName,
        address_1: formData.address,
        address_2: formData.address2 || '',
        city: formData.city,
        state: formData.state,
        postcode: formData.postcode,
        country: 'AU',
      },
    });

    const newCustomer = created as WCCustomer;
    console.log('[bacs/checkout] customer created', { id: newCustomer.id, email: newCustomer.email });
    return newCustomer.id;
  } catch (err) {
    // Non-fatal — order proceeds as guest if customer upsert fails
    console.error('[bacs/checkout] customer upsert failed (order continues as guest):', err);
    return 0;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { formData, items, couponCode, shippingCost = 0 } = (await req.json()) as BacsRequest;

    const normalizedPhone = normalizeAustralianPhone(formData.phone ?? '');
    if (!normalizedPhone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }
    if (!normalizedPhone.startsWith('+')) {
      return NextResponse.json({ error: 'Enter a valid phone number, e.g. +61 400 000 000 or 0400 000 000' }, { status: 400 });
    }
    formData.phone = normalizedPhone;

    console.log('[bacs/checkout] incoming order', { email: formData.email, itemCount: items.length });

    await assertCheckoutItemsPurchasable(
      items.map((item) => ({
        slug: item.slug,
        variationId: item.variationId,
        name: item.name,
        qty: item.qty,
      })),
    );

    // Resolve WC product IDs by slug + upsert customer — run in parallel
    const [lineItems, customerId] = await Promise.all([
      Promise.all(
        items.map(async (item) => {
          // First try the slug as-is; if not found, check if slug has an appended variation ID
          // (format: `${parentSlug}-${variationId}`) and retry with the parent slug.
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
        })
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

    const { data: order } = await api.post('orders', {
      payment_method: 'bacs',
      payment_method_title: 'Direct Bank Transfer',
      set_paid: false,
      status: 'on-hold',
      customer_id: customerId,
      customer_note: formData.notes?.trim() || '',
      billing: { ...address, email: formData.email, phone: formData.phone || '' },
      shipping: address,
      line_items: lineItems,
      coupon_lines: couponCode ? [{ code: couponCode }] : [],
      shipping_lines: shippingCost > 0 ? [
        {
          method_id: 'flat_rate',
          method_title: 'Australia Post Express',
          total: shippingCost.toFixed(2),
        },
      ] : [],
    });

    const wcOrder = order as {
      id: number;
      number: string;
      total: string;
      line_items: Array<{ name: string; quantity: number; total: string }>;
    };
    console.log('[bacs/checkout] order created', {
      orderId: wcOrder.id,
      orderNumber: wcOrder.number,
      customerId,
    });

    const emailLineItems = wcOrder.line_items.map((li) => ({
      name: li.name,
      quantity: li.quantity,
      total: li.total,
    }));

    const emailResults = await Promise.allSettled([
      sendOrderEmail({
        orderNumber: wcOrder.number,
        orderId: wcOrder.id,
        total: wcOrder.total,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone || '',
        address: formData.address,
        address2: formData.address2 || '',
        city: formData.city,
        state: formData.state,
        postcode: formData.postcode,
        couponCode: couponCode ?? '',
        lineItems: emailLineItems,
      }),
      sendCustomerOrderConfirmationEmail({
        orderNumber: wcOrder.number,
        total: wcOrder.total,
        firstName: formData.firstName,
        email: formData.email,
        lineItems: emailLineItems,
        paymentMethod: 'bacs',
      }),
      recordEmailLead({
        email: formData.email,
        source: 'order',
        firstName: formData.firstName,
        lastName: formData.lastName,
      }),
    ]);
    emailResults.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.error(
          index === 0
            ? '[bacs/checkout] admin email failed:'
            : index === 1
              ? '[bacs/checkout] customer email failed:'
              : '[bacs/checkout] lead record failed:',
          result.reason,
        );
      }
    });

    return NextResponse.json({ orderId: wcOrder.id, orderNumber: wcOrder.number });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[bacs/checkout] failed to create order:', message);
    return NextResponse.json({ error: message }, { status: err instanceof CheckoutStockError ? 400 : 500 });
  }
}
