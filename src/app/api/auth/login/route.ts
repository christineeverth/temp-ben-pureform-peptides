import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import api from '@/lib/woocommerce';
import { signToken } from '@/lib/auth';
import { cookies } from 'next/headers';

const LoginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

interface WCMeta {
  key: string;
  value: string;
}

interface WCCustomer {
  id: number;
  email: string;
  meta_data: WCMeta[];
}

const INVALID = 'Invalid email or password.';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: INVALID }, { status: 401 });
  }

  const { email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  let customer: WCCustomer | undefined;
  try {
    const { data } = await api.get('customers', {
      email: normalizedEmail,
      per_page: 1,
    });
    customer = (data as WCCustomer[])[0];
  } catch (err) {
    console.error('[auth/login] WC lookup error', err);
    return NextResponse.json({ error: 'Service unavailable. Please try again.' }, { status: 503 });
  }

  if (!customer) {
    return NextResponse.json({ error: INVALID }, { status: 401 });
  }

  // Extract stored hash from meta_data
  const hashMeta = customer.meta_data.find((m) => m.key === 'pf_password_hash');
  if (!hashMeta?.value) {
    // Account exists but was created via magic link — no password set
    return NextResponse.json({ error: INVALID }, { status: 401 });
  }

  const valid = await bcrypt.compare(password, hashMeta.value);
  if (!valid) {
    return NextResponse.json({ error: INVALID }, { status: 401 });
  }

  // Issue session cookie
  const token = await signToken({ id: customer.id, email: normalizedEmail }, '30d');
  const jar = await cookies();
  jar.set('pf_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  return NextResponse.json({ ok: true });
}
