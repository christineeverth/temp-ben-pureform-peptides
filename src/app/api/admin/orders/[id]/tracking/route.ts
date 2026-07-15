import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed, isValidAdminBearerToken } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';
import { sendTrackingEmail } from '@/lib/email';

type Props = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Props) {
  if (!(await isAdminAuthed()) && !isValidAdminBearerToken(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json() as { tracking?: string; carrier?: string };
  const tracking = body.tracking?.trim();
  const carrier = body.carrier?.trim() || 'Australia Post';

  if (!tracking) {
    return NextResponse.json({ error: 'tracking is required' }, { status: 400 });
  }

  let order: {
    number: string;
    billing: { email: string; first_name: string };
  };
  try {
    const { data } = await api.get(`orders/${id}`);
    order = data as typeof order;
  } catch {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  await api.put(`orders/${id}`, {
    meta_data: [{ key: 'pf_tracking_number', value: tracking }, { key: 'pf_tracking_carrier', value: carrier }],
  });

  try {
    await sendTrackingEmail({
      orderNumber: order.number,
      firstName: order.billing.first_name || 'Customer',
      email: order.billing.email,
      tracking,
      carrier,
    });
  } catch {
    // Don't fail the whole request if email fails.
  }

  return NextResponse.json({ ok: true, tracking, carrier });
}
