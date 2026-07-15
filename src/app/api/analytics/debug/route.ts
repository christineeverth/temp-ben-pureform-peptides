import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';

export const dynamic = 'force-dynamic';

const ADMIN_EMAIL = 'pf-analytics@pureformpeptides.co';

export async function GET(_req: NextRequest) {
  const authed = await isAdminAuthed();
  if (!authed) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const steps: Record<string, unknown> = {};

  // Step 1: find customer
  let customerId: number | null = null;
  try {
    const { data } = await api.get('customers', { email: ADMIN_EMAIL, per_page: 1 });
    const list = data as Array<{ id: number; email: string; meta_data: unknown[] }>;
    steps.findCustomer = { ok: true, found: list.length > 0, id: list[0]?.id };
    customerId = list[0]?.id ?? null;
  } catch (err) {
    steps.findCustomer = { ok: false, error: String(err) };
  }

  // Step 2: create if not found
  if (!customerId) {
    try {
      const username = 'pf_admin_analytics_' + Math.random().toString(36).slice(2, 7);
      const { data: created } = await api.post('customers', {
        email: ADMIN_EMAIL,
        username,
        password: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2),
        first_name: 'PureForm',
        last_name: 'Analytics',
      });
      customerId = (created as { id: number }).id ?? null;
      steps.createCustomer = { ok: true, id: customerId };
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: unknown; status?: number }; message?: string };
      steps.createCustomer = {
        ok: false,
        error: axiosErr?.message,
        status: axiosErr?.response?.status,
        wcError: axiosErr?.response?.data,
      };
    }
  }

  // Step 3: save test event
  if (customerId) {
    try {
      const testEvent = { type: 'DEBUG_TEST', timestamp: new Date().toISOString() };
      const { data: updated } = await api.put(`customers/${customerId}`, {
        meta_data: [{ key: 'pf_pixel_events', value: JSON.stringify([testEvent]) }],
      });
      const meta = (updated as { meta_data: Array<{ key: string; value: string }> })
        .meta_data?.find((m) => m.key === 'pf_pixel_events');
      steps.saveEvent = { ok: true, metaFound: !!meta, metaValue: meta?.value?.slice(0, 100) };
    } catch (err) {
      steps.saveEvent = { ok: false, error: String(err) };
    }
  }

  return NextResponse.json({ steps });
}
