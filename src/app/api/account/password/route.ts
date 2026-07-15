import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import api from '@/lib/woocommerce';
import { getSession, resolveCustomerId } from '@/lib/auth';

const Schema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'Invalid input';
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  let customerId: number;
  try {
    customerId = await resolveCustomerId(session);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Customer lookup failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const hash = await bcrypt.hash(parsed.data.password, 12);

  try {
    await api.put(`customers/${customerId}`, {
      meta_data: [{ key: 'pf_password_hash', value: hash }],
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[account/password]', err);
    return NextResponse.json({ error: 'Failed to update password' }, { status: 500 });
  }
}
