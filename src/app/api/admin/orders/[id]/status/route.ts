import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';
import { sendStatusEmail } from '@/lib/email';
import { pfToWooStatus } from '@/lib/orderStatus';

type Props = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Props) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json() as { pfStatus?: string; cancellationReason?: string };
  const { pfStatus, cancellationReason } = body;

  if (!pfStatus) {
    return NextResponse.json({ error: 'pfStatus is required' }, { status: 400 });
  }

  const wcStatus = pfToWooStatus(pfStatus);

  // Build meta update
  const meta_data: Array<{ key: string; value: string }> = [
    { key: 'pf_order_status', value: pfStatus },
  ];
  if (cancellationReason !== undefined) {
    meta_data.push({ key: 'pf_cancellation_reason', value: cancellationReason });
  }

  // Fetch order first for customer email
  interface OrderInfo { number: string; billing: { email: string; first_name: string } }
  let order: OrderInfo | null = null;
  try {
    const { data } = await api.get(`orders/${id}`);
    order = data as OrderInfo;
  } catch { /* non-fatal */ }

  await api.put(`orders/${id}`, { status: wcStatus, meta_data });

  // Send email on meaningful status changes
  if (order && ['confirmed', 'shipped', 'delivered', 'cancelled'].includes(pfStatus)) {
    sendStatusEmail({
      orderNumber: order.number,
      firstName: order.billing.first_name || 'Customer',
      email: order.billing.email,
      status: pfStatus,
    }).catch(() => { /* non-fatal */ });
  }

  return NextResponse.json({ ok: true });
}
