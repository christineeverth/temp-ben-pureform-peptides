import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import api from '@/lib/woocommerce';

interface WCOrder {
  id: number;
  number: string;
  status: string;
  date_created: string;
  total: string;
  billing: {
    email: string;
    first_name: string;
    last_name: string;
    address_1: string;
    address_2: string;
    city: string;
    state: string;
    postcode: string;
    country: string;
  };
  line_items: Array<{
    id: number;
    name: string;
    quantity: number;
    total: string;
    price: number;
  }>;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const { data } = await api.get(`orders/${id}`);
    const order = data as WCOrder;

    // Security: ensure this order belongs to the logged-in user
    if (order.billing.email.toLowerCase() !== session.email.toLowerCase()) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ order });
  } catch (err: unknown) {
    const wcStatus = (err as { status?: number })?.status;
    if (wcStatus === 404) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    console.error('[orders/id]', err);
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 });
  }
}
