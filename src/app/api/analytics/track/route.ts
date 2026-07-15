import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';

export const dynamic = 'force-dynamic';

const ADMIN_EMAIL = 'pf-analytics@pureformpeptides.co';
const META_KEY = 'pf_pixel_events';
const MAX_EVENTS = 200;

export interface PixelEvent {
  type: string;
  value?: number;
  currency?: string;
  productName?: string;
  orderId?: string;
  timestamp: string;
}

interface WCCustomer {
  id: number;
  meta_data: Array<{ key: string; value: string }>;
}

async function getOrCreateAdminCustomerId(): Promise<number | null> {
  try {
    const { data } = await api.get('customers', { email: ADMIN_EMAIL, per_page: 1 });
    const list = data as WCCustomer[];
    if (list[0]) return list[0].id;

    // Create the admin customer if it doesn't exist yet
    const username = 'pf_admin_analytics_' + Math.random().toString(36).slice(2, 7);
    const { data: created } = await api.post('customers', {
      email: ADMIN_EMAIL,
      username,
      password: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2),
      first_name: 'PureForm',
      last_name: 'Analytics',
    });
    return (created as WCCustomer).id ?? null;
  } catch {
    return null;
  }
}

async function getEvents(customerId: number): Promise<PixelEvent[]> {
  const { data } = await api.get(`customers/${customerId}`, {});
  const customer = data as WCCustomer;
  const meta = customer.meta_data?.find((m) => m.key === META_KEY);
  if (!meta?.value) return [];
  try { return JSON.parse(meta.value) as PixelEvent[]; } catch { return []; }
}

async function saveEvents(customerId: number, events: PixelEvent[]): Promise<void> {
  await api.put(`customers/${customerId}`, {
    meta_data: [{ key: META_KEY, value: JSON.stringify(events) }],
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as PixelEvent;
    if (!body.type) return NextResponse.json({ ok: false }, { status: 400 });

    const event: PixelEvent = {
      type: body.type,
      value: body.value,
      currency: body.currency,
      productName: body.productName,
      orderId: body.orderId,
      timestamp: new Date().toISOString(),
    };

    const customerId = await getOrCreateAdminCustomerId();
    if (!customerId) return NextResponse.json({ ok: true });

    const events = await getEvents(customerId);
    const updated = [event, ...events].slice(0, MAX_EVENTS);
    await saveEvents(customerId, updated);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true }); // fire-and-forget, never fail
  }
}
