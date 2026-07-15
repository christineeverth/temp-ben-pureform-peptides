import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';
import type { PixelEvent } from '../track/route';

export const dynamic = 'force-dynamic';

const ADMIN_EMAIL = 'pf-analytics@pureformpeptides.co';
const META_KEY = 'pf_pixel_events';

interface WCCustomer {
  id: number;
  meta_data: Array<{ key: string; value: string }>;
}

export async function GET(_req: NextRequest) {
  const authed = await isAdminAuthed();
  if (!authed) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { data: found } = await api.get('customers', { email: ADMIN_EMAIL, per_page: 1 });
    const list = found as WCCustomer[];
    if (!list[0]) return NextResponse.json({ events: [] });

    const { data } = await api.get(`customers/${list[0].id}`, {});
    const customer = data as WCCustomer;
    const meta = customer.meta_data?.find((m) => m.key === META_KEY);
    let events: PixelEvent[] = [];
    if (meta?.value) {
      try { events = JSON.parse(meta.value) as PixelEvent[]; } catch { /* empty */ }
    }

    return NextResponse.json({ events });
  } catch {
    return NextResponse.json({ events: [] });
  }
}
