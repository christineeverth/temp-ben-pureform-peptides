// src/app/api/auth/magic/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';
import { sendMagicLinkEmail } from '@/lib/email';
import { checkRateLimit, retryAfterSeconds } from '@/lib/rateLimiter';

const EMAIL_LIMIT = 3;  // max 3 magic links per email per hour
const IP_LIMIT = 5;     // max 5 requests from same IP per hour

export async function POST(req: NextRequest) {
  const body = await req.json() as { email?: string };
  const email = body.email?.trim().toLowerCase() ?? '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: 'Invalid email' }, { status: 400 });
  }

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    'unknown';

  if (!checkRateLimit(`ip:${ip}`, IP_LIMIT)) {
    const retry = retryAfterSeconds(`ip:${ip}`);
    return NextResponse.json(
      { ok: false, error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(retry) } }
    );
  }

  if (!checkRateLimit(`email:${email}`, EMAIL_LIMIT)) {
    const retry = retryAfterSeconds(`email:${email}`);
    return NextResponse.json(
      { ok: false, error: 'Too many requests for this email. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(retry) } }
    );
  }

  const token = await signToken({ email, purpose: 'magic-link' }, '15m');
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://pureformpeptides.com.au';
  const link = `${base}/api/auth/verify?token=${encodeURIComponent(token)}`;

  try {
    await sendMagicLinkEmail(email, link);
  } catch (err) {
    console.error('[auth/magic]', err);
    // Still return ok:true — don't reveal send failures (avoids email enumeration)
  }

  return NextResponse.json({ ok: true });
}
