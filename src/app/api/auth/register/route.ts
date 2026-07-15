import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import api from '@/lib/woocommerce';
import { signToken } from '@/lib/auth';
import { cookies } from 'next/headers';
import { recordEmailLead } from '@/lib/emailLeads';

const RegisterSchema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().max(50).optional().default(''),
  email: z.email(),
  password: z.string().min(8),
});

interface WCCustomer {
  id: number;
  email: string;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first?.message ?? 'Invalid input' }, { status: 400 });
  }

  const { firstName, lastName, email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  // Check for existing customer
  try {
    const { data: found } = await api.get('customers', {
      email: normalizedEmail,
      per_page: 1,
    });
    if ((found as WCCustomer[]).length > 0) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }
  } catch (err) {
    console.error('[auth/register] WC lookup error', err);
    return NextResponse.json({ error: 'Service unavailable. Please try again.' }, { status: 503 });
  }

  // Hash password
  const hash = await bcrypt.hash(password, 12);

  // Create WC customer with password hash in meta_data
  let customerId: number;
  try {
    const username =
      normalizedEmail.split('@')[0].replace(/[^a-z0-9]/gi, '_').toLowerCase() +
      '_' +
      Math.random().toString(36).slice(2, 7);

    const { data: created } = await api.post('customers', {
      email: normalizedEmail,
      first_name: firstName,
      last_name: lastName,
      username,
      meta_data: [
        { key: 'pf_password_hash', value: hash },
      ],
    });
    customerId = (created as WCCustomer).id;
  } catch (err) {
    console.error('[auth/register] WC create error', err);
    return NextResponse.json({ error: 'Could not create account. Please try again.' }, { status: 500 });
  }

  // Issue session cookie
  const token = await signToken({ id: customerId, email: normalizedEmail }, '30d');
  const jar = await cookies();
  jar.set('pf_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  recordEmailLead({
    email: normalizedEmail,
    source: 'signup',
    firstName,
    lastName,
  }).catch((err) => console.error('[auth/register] lead record failed', err));

  return NextResponse.json({ ok: true }, { status: 201 });
}
