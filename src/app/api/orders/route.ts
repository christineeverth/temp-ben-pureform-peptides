import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import api from '@/lib/woocommerce';

interface WCOrder {
  id: number;
  number: string;
  status: string;
  date_created: string;
  total: string;
  billing: { email: string; first_name: string; last_name: string };
  line_items: Array<{ id: number; name: string; quantity: number; total: string }>;
}

export async function GET(_req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { data } = await api.get('orders', {
      search: session.email,
      per_page: 20,
    });

    // Filter to only orders belonging to this email (search can return partial matches)
    const orders = (data as WCOrder[]).filter(
      (o) => o.billing.email.toLowerCase() === session.email.toLowerCase(),
    );

    return NextResponse.json({
      orders: orders.map((o) => ({
        id: o.id,
        number: o.number,
        status: o.status,
        date: o.date_created,
        total: o.total,
        itemCount: o.line_items.length,
      })),
    });
  } catch (err) {
    console.error('[orders]', err);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}
