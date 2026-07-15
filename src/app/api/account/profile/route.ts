import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import api from '@/lib/woocommerce';
import { getSession, resolveCustomerId } from '@/lib/auth';

const Schema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().max(50).optional().default(''),
});

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });

  let customerId: number;
  try {
    customerId = await resolveCustomerId(session);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Customer lookup failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const { firstName, lastName } = parsed.data;

  try {
    await api.put(`customers/${customerId}`, {
      first_name: firstName,
      last_name: lastName,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[account/profile]', err);
    return NextResponse.json({ error: 'Failed to save profile' }, { status: 500 });
  }
}
