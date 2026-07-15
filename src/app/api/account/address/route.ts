import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import api from '@/lib/woocommerce';
import { getSession, resolveCustomerId } from '@/lib/auth';

const Schema = z.object({
  phone: z.string().max(20).optional().default(''),
  address1: z.string().max(100).optional().default(''),
  address2: z.string().max(100).optional().default(''),
  city: z.string().max(50).optional().default(''),
  state: z.string().max(50).optional().default(''),
  postcode: z.string().max(10).optional().default(''),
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

  const { phone, address1, address2, city, state, postcode } = parsed.data;

  try {
    await api.put(`customers/${customerId}`, {
      billing: {
        phone,
        address_1: address1,
        address_2: address2,
        city,
        state,
        postcode,
        country: 'AU',
      },
      shipping: {
        address_1: address1,
        address_2: address2,
        city,
        state,
        postcode,
        country: 'AU',
      },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[account/address]', err);
    return NextResponse.json({ error: 'Failed to save address' }, { status: 500 });
  }
}
