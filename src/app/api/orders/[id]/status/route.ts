import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

interface WCMeta { key: string; value: string }
interface WCLineItem {
  name: string;
  quantity: number;
  total: string;
  meta_data?: Array<{ key: string; value: string; display_key?: string; display_value?: string }>;
}
interface WCOrder {
  id: number;
  number: string;
  status: string;
  total: string;
  billing: { email: string };
  meta_data?: WCMeta[];
  line_items?: WCLineItem[];
}

function meta(order: WCOrder, key: string): string | undefined {
  return order.meta_data?.find((m) => m.key === key)?.value;
}

/**
 * Public order-status endpoint for the customer-facing "Order Received" page.
 *
 * Auth model: no session — the caller must supply the order's billing email as
 * `?email=`. We verify it case-insensitively against the order's billing email
 * and return 404 (not 403) on mismatch so we never confirm an order exists to a
 * stranger who only knows the id.
 *
 * Returns the data the success page needs to render its live 5-step timeline and
 * order summary: { wooStatus, pfOrderStatus, pfPaymentStatus, trackingNumber?, items }.
 */
export async function GET(req: NextRequest, { params }: Props) {
  const { id } = await params;
  const email = req.nextUrl.searchParams.get('email')?.trim().toLowerCase() ?? '';

  if (!email) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  let order: WCOrder;
  try {
    const { data } = await api.get(`orders/${id}`);
    order = data as WCOrder;
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (status === 404) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    console.error('[orders/id/status]', err);
    return NextResponse.json({ error: 'Failed to load order' }, { status: 500 });
  }

  // Don't leak existence: wrong email looks identical to a missing order.
  if ((order.billing?.email ?? '').toLowerCase() !== email) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const items = (order.line_items ?? []).map((li) => {
    // Variation attributes live in line-item meta; skip internal keys (start with "_").
    const variation = (li.meta_data ?? [])
      .filter((m) => !m.key.startsWith('_'))
      .map((m) => m.display_value ?? m.value)
      .join(' · ');
    return {
      name: li.name,
      quantity: li.quantity,
      total: li.total,
      variation: variation || null,
    };
  });

  return NextResponse.json(
    {
      wooStatus: order.status,
      pfOrderStatus: meta(order, 'pf_order_status') ?? null,
      pfPaymentStatus: meta(order, 'pf_payment_status') ?? null,
      trackingNumber: meta(order, 'pf_tracking_number') ?? null,
      trackingCarrier: meta(order, 'pf_tracking_carrier') ?? null,
      items,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
