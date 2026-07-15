// src/app/api/auth/verify/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, signToken } from '@/lib/auth';
import api from '@/lib/woocommerce';

export async function GET(req: NextRequest) {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://pureformpeptides.com.au';
  const token = req.nextUrl.searchParams.get('token');

  if (!token) {
    return NextResponse.redirect(new URL('/account?error=invalid-link', base));
  }

  try {
    const payload = await verifyToken(token);

    if (payload.purpose !== 'magic-link' || typeof payload.email !== 'string') {
      throw new Error('Invalid token purpose');
    }

    // Look up WC customer ID so session token includes it
    // Use role=all so WordPress admins/editors are found too
    let customerId = 0;
    const lookupEmail = payload.email.toLowerCase().trim();
    for (const role of ['all', 'customer'] as const) {
      try {
        const { data } = await api.get('customers', { email: lookupEmail, role, per_page: 1 });
        const customers = data as Array<{ id: number; email: string }>;
        const match = customers.find((c) => c.email.toLowerCase() === lookupEmail);
        if (match) { customerId = match.id; break; }
      } catch { /* try next role */ }
    }

    // Issue a 7-day session token
    const sessionToken = await signToken({ id: customerId, email: payload.email }, '7d');
    const response = NextResponse.redirect(new URL('/account', base));

    response.cookies.set('pf_session', sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
      path: '/',
    });

    return response;
  } catch {
    return NextResponse.redirect(new URL('/account?error=invalid-link', base));
  }
}
