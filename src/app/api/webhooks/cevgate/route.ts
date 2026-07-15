import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';
import { verifyWebhookSignature, type CevGateWebhookEvent } from '@/lib/cevgate';
import { sendCustomerOrderConfirmationEmail, sendOrderEmail } from '@/lib/email';

/**
 * CevGate webhook receiver.
 *
 * CevGate POSTs events here (registered via POST /webhooks/endpoints). We verify
 * the HMAC signature against CEVGATE_WEBHOOK_SECRET, then reconcile the Woo order:
 *
 *   checkout.session.completed / payment.succeeded → paid + processing (+ emails)
 *   payment.failed                                 → failed
 *   refund.succeeded                               → refunded
 *   dispute.created                                → admin note
 *
 * The signature requires the EXACT raw body, so we read req.text() before any
 * JSON parsing. Order id travels in metadata.order_id (set when we created the
 * session). Flipping the order to `processing` makes the success-page timeline
 * light up "Payment confirmed" on its own (see lib/orderStatus.ts).
 */

interface WCOrder {
  id: number;
  number: string;
  status: string;
  total: string;
  billing: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    address_1: string;
    address_2: string;
    city: string;
    state: string;
    postcode: string;
  };
  line_items: Array<{ name: string; quantity: number; total: string }>;
  coupon_lines: Array<{ code: string }>;
}

/** Idempotently mark the order paid + processing and send confirmation emails. */
async function markOrderPaid(orderId: string, event: CevGateWebhookEvent): Promise<void> {
  const { data } = await api.get(`orders/${orderId}`);
  const order = data as WCOrder;

  // Idempotency: if already moved past pending into a paid state, do nothing.
  if (['processing', 'completed'].includes(order.status)) {
    console.log('[webhooks/cevgate] order already paid, skipping', { orderId, status: order.status });
    return;
  }

  const meta: Array<{ key: string; value: string }> = [];
  if (event.data.session_id) meta.push({ key: '_cevgate_session_id', value: event.data.session_id });
  if (event.data.transaction_id) meta.push({ key: '_cevgate_transaction_id', value: event.data.transaction_id });

  await api.put(`orders/${orderId}`, {
    set_paid: true,
    status: 'processing',
    ...(meta.length ? { meta_data: meta } : {}),
  });
  console.log('[webhooks/cevgate] order marked paid', { orderId, orderNumber: order.number });

  const lineItems = order.line_items.map((li) => ({ name: li.name, quantity: li.quantity, total: li.total }));
  const results = await Promise.allSettled([
    sendOrderEmail({
      orderNumber: order.number,
      orderId: order.id,
      total: order.total,
      firstName: order.billing.first_name,
      lastName: order.billing.last_name,
      email: order.billing.email,
      phone: order.billing.phone || '',
      address: order.billing.address_1,
      address2: order.billing.address_2 || '',
      city: order.billing.city,
      state: order.billing.state,
      postcode: order.billing.postcode,
      couponCode: order.coupon_lines?.[0]?.code ?? '',
      lineItems,
    }),
    sendCustomerOrderConfirmationEmail({
      orderNumber: order.number,
      total: order.total,
      firstName: order.billing.first_name,
      email: order.billing.email,
      lineItems,
      paymentMethod: 'cevgate',
    }),
  ]);
  results.forEach((r, i) => {
    if (r.status === 'rejected') {
      console.error(i === 0 ? '[webhooks/cevgate] admin email failed:' : '[webhooks/cevgate] customer email failed:', r.reason);
    }
  });
}

async function setOrderStatus(orderId: string, status: string, note?: string): Promise<void> {
  await api.put(`orders/${orderId}`, { status });
  if (note) {
    await api.post(`orders/${orderId}/notes`, { note, customer_note: false });
  }
  console.log('[webhooks/cevgate] order status updated', { orderId, status });
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const secret = (process.env.CEVGATE_WEBHOOK_SECRET ?? '').trim();

  if (!verifyWebhookSignature(rawBody, req.headers.get('CevGate-Signature'), secret)) {
    console.warn('[webhooks/cevgate] invalid or missing signature');
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  let event: CevGateWebhookEvent;
  try {
    event = JSON.parse(rawBody) as CevGateWebhookEvent;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const orderId = event.data?.metadata?.order_id;
  console.log('[webhooks/cevgate] event', { type: event.type, id: event.id, orderId });

  if (!orderId) {
    // Events without our order_id (e.g. payout.completed) — acknowledge and ignore.
    return NextResponse.json({ received: true });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'payment.succeeded':
        await markOrderPaid(orderId, event);
        break;
      case 'payment.failed':
        await setOrderStatus(orderId, 'failed', 'CevGate: payment failed.');
        break;
      case 'checkout.session.expired':
        await setOrderStatus(orderId, 'cancelled', 'CevGate: checkout session expired.');
        break;
      case 'refund.succeeded':
        await setOrderStatus(orderId, 'refunded', 'CevGate: refund succeeded.');
        break;
      case 'dispute.created':
        await setOrderStatus(orderId, 'on-hold', 'CevGate: dispute opened — funds may be held.');
        break;
      default:
        console.log('[webhooks/cevgate] unhandled event type', event.type);
    }
  } catch (err) {
    // Return 500 so CevGate retries (transient Woo errors shouldn't drop the event).
    console.error('[webhooks/cevgate] handler error:', err);
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
