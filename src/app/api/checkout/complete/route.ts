import { NextRequest, NextResponse } from 'next/server';
import stripe from '@/lib/stripe';
import api from '@/lib/woocommerce';
import { sendCustomerOrderConfirmationEmail, sendOrderEmail } from '@/lib/email';
import { recordEmailLead } from '@/lib/emailLeads';
import { assertCheckoutItemsPurchasable, CheckoutStockError } from '@/lib/checkoutStock';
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
}

interface CompleteRequest {
  paymentIntentId: string;
  formData: FormData;
}

export async function POST(req: NextRequest) {
  const { paymentIntentId, formData } = (await req.json()) as CompleteRequest;

  // 1. Verify Stripe payment actually succeeded
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (pi.status !== 'succeeded') {
    return NextResponse.json({ error: 'Payment not completed' }, { status: 400 });
  }

  // 2. Prevent duplicate orders — idempotency via PI ID in meta
  const existing = await api.get('orders', {
    meta_key: '_stripe_payment_intent',
    meta_value: paymentIntentId,
  });
  if ((existing.data as unknown[]).length > 0) {
    const order = (existing.data as Array<{ id: number; number: string }>)[0];
    return NextResponse.json({ orderId: order.id, orderNumber: order.number });
  }

  // 3. Parse items from PI metadata
  const items: Array<{ sku: string; qty: number; unitPrice: number; variationId?: number }> = JSON.parse(pi.metadata.items);
  const couponCode: string = pi.metadata.couponCode;
  const shippingCost: number = Number(pi.metadata.shippingCost ?? 0);

  try {
    await assertCheckoutItemsPurchasable(
      items.map((item) => ({
        slug: item.sku,
        variationId: item.variationId,
        qty: item.qty,
      })),
    );
  } catch (err) {
    if (err instanceof CheckoutStockError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }

  // 4. Resolve WC product IDs by slug and apply bundle discount to line item prices
  const lineItems = await Promise.all(
    items.map(async ({ sku, qty, unitPrice, variationId }) => {
      // First try the slug as-is; if not found, check for appended variation ID suffix
      // (format: `${parentSlug}-${variationId}`) and retry with the parent slug.
      let result = await api.get('products', { slug: sku, per_page: 1 });
      let products = result.data as Array<{ id: number }>;
      let resolvedVariationId = variationId;

      if (!products[0]) {
        const match = sku.match(/^(.+)-(\d+)$/);
        if (match) {
          resolvedVariationId = resolvedVariationId ?? parseInt(match[2], 10);
          result = await api.get('products', { slug: match[1], per_page: 1 });
          products = result.data as Array<{ id: number }>;
        }
      }

      if (!products[0]) throw new Error(`Product not found for slug: ${sku}`);
      const discount = getBundleDiscountPercent(qty) / 100;
      const subtotal = (unitPrice * qty).toFixed(2);
      const total = (unitPrice * (1 - discount) * qty).toFixed(2);
      return {
        product_id: products[0].id,
        quantity: qty,
        subtotal,
        total,
        ...(resolvedVariationId ? { variation_id: resolvedVariationId } : {}),
      };
    })
  );

  // 5. Build address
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

  // 6. Create WC order
  const { data: order } = await api.post('orders', {
    payment_method: 'stripe',
    payment_method_title: 'Credit Card (Stripe)',
    set_paid: true,
    status: 'processing',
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
    meta_data: [{ key: '_stripe_payment_intent', value: paymentIntentId }],
  });

  const wcOrder = order as {
    id: number;
    number: string;
    total: string;
    line_items: Array<{ name: string; quantity: number; total: string }>;
  };

  const emailLineItems = wcOrder.line_items || [];
  const emailResults = await Promise.allSettled([
    sendOrderEmail({
      orderNumber: wcOrder.number,
      orderId: wcOrder.id,
      total: wcOrder.total,
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      address2: formData.address2,
      city: formData.city,
      state: formData.state,
      postcode: formData.postcode,
      couponCode,
      lineItems: emailLineItems,
    }),
    sendCustomerOrderConfirmationEmail({
      orderNumber: wcOrder.number,
      total: wcOrder.total,
      firstName: formData.firstName,
      email: formData.email,
      lineItems: emailLineItems,
      paymentMethod: 'stripe',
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
          ? '[checkout/complete] admin email failed:'
          : index === 1
            ? '[checkout/complete] customer email failed:'
            : '[checkout/complete] lead record failed:',
        result.reason,
      );
    }
  });

  console.log(`[checkout/complete] order created orderId=${wcOrder.id} orderNumber=${wcOrder.number} total=${wcOrder.total}`);
  return NextResponse.json({ orderId: wcOrder.id, orderNumber: wcOrder.number });
}
