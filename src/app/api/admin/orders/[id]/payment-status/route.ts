import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';

type Props = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Props) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json() as { paymentStatus?: string };
  const { paymentStatus } = body;

  if (!paymentStatus || !['paid', 'unpaid', 'refunded'].includes(paymentStatus)) {
    return NextResponse.json({ error: 'Invalid payment status' }, { status: 400 });
  }

  await api.put(`orders/${id}`, {
    meta_data: [{ key: 'pf_payment_status', value: paymentStatus }],
  });

  return NextResponse.json({ ok: true });
}
