import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';
import {
  AusPostTrackingError,
  fetchAusPostTracking,
  sameTrackingNumber,
} from '@/lib/auspostTracking';

interface TrackingLookupOrder {
  id: number;
  number: string;
  status: string;
  date_created: string;
  total: string;
  billing: { email: string; first_name: string; last_name: string };
  meta_data: Array<{ key: string; value: string }>;
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function getTracking(order: TrackingLookupOrder): string {
  return order.meta_data.find((meta) => meta.key === 'pf_tracking_number')?.value ?? '';
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as { trackingNumber?: string; email?: string } | null;
  const trackingNumber = body?.trackingNumber?.trim() ?? '';
  const email = body?.email?.trim().toLowerCase() ?? '';

  if (!trackingNumber || !email) {
    return NextResponse.json({ error: 'Tracking number and email address are required.' }, { status: 400 });
  }

  if (!isEmail(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  let matchingOrder: TrackingLookupOrder | undefined;

  try {
    const { data } = await api.get('orders', {
      search: email,
      per_page: 100,
      status: 'any',
    });

    matchingOrder = (data as TrackingLookupOrder[]).find((order) =>
      order.billing.email?.toLowerCase() === email
      && sameTrackingNumber(getTracking(order), trackingNumber),
    );
  } catch (err) {
    console.error('[tracking/lookup] WooCommerce lookup failed', err);
    return NextResponse.json({ error: 'Order lookup is temporarily unavailable.' }, { status: 502 });
  }

  if (!matchingOrder) {
    return NextResponse.json(
      { error: "We couldn't find an order matching that tracking number and email address." },
      { status: 404 },
    );
  }

  try {
    const tracking = await fetchAusPostTracking(trackingNumber);
    return NextResponse.json({
      order: {
        id: matchingOrder.id,
        number: matchingOrder.number,
        status: matchingOrder.status,
        date: matchingOrder.date_created,
        total: matchingOrder.total,
      },
      tracking,
    });
  } catch (err) {
    if (err instanceof AusPostTrackingError) {
      return NextResponse.json({
        order: {
          id: matchingOrder.id,
          number: matchingOrder.number,
          status: matchingOrder.status,
          date: matchingOrder.date_created,
          total: matchingOrder.total,
        },
        trackingUnavailable: true,
        externalUrl: `https://auspost.com.au/mypost/track/#/search?search=${encodeURIComponent(trackingNumber)}`,
        error: err.message,
      }, { status: err.statusCode === 404 ? 404 : 200 });
    }

    console.error('[tracking/lookup] AusPost lookup failed', err);
    return NextResponse.json({ error: 'Tracking lookup is temporarily unavailable.' }, { status: 502 });
  }
}
