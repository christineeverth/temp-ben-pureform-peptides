import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed, isValidAdminBearerToken } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';
import { AusPostTrackingError, fetchAusPostTracking } from '@/lib/auspostTracking';

type Props = { params: Promise<{ id: string }> };

interface AdminTrackingOrder {
  meta_data: Array<{ key: string; value: string }>;
}

export async function GET(req: NextRequest, { params }: Props) {
  if (!(await isAdminAuthed()) && !isValidAdminBearerToken(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  let trackingNumber = '';
  try {
    const { data } = await api.get(`orders/${id}`);
    const order = data as AdminTrackingOrder;
    trackingNumber = order.meta_data.find((meta) => meta.key === 'pf_tracking_number')?.value?.trim() ?? '';
  } catch {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  if (!trackingNumber) {
    return NextResponse.json({ error: 'Tracking number is not saved for this order.' }, { status: 400 });
  }

  try {
    const tracking = await fetchAusPostTracking(trackingNumber);
    return NextResponse.json({ tracking });
  } catch (err) {
    if (err instanceof AusPostTrackingError) {
      return NextResponse.json({
        error: err.message,
        trackingNumber,
        externalUrl: `https://auspost.com.au/mypost/track/#/search?search=${encodeURIComponent(trackingNumber)}`,
      }, { status: err.statusCode === 404 ? 404 : 502 });
    }

    console.error('[admin/tracking-status] AusPost lookup failed', err);
    return NextResponse.json({ error: 'Tracking lookup failed' }, { status: 502 });
  }
}
