import { NextRequest, NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';
import api from '@/lib/woocommerce';
import { recordEmailLead } from '@/lib/emailLeads';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');

  const origin = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    `https://${req.headers.get('host') ?? 'pureformpeptides.co'}`
  ).trim();

  if (!code) {
    return NextResponse.redirect(new URL('/login?error=google_cancelled', origin));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
  const redirectUri = `${origin}/api/auth/google/callback`;

  // Exchange code for tokens
  let email: string;
  let firstName: string;
  let lastName: string;

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      throw new Error('Token exchange failed');
    }

    const tokens = (await tokenRes.json()) as { access_token: string };

    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userInfoRes.ok) {
      throw new Error('User info fetch failed');
    }

    const userInfo = (await userInfoRes.json()) as {
      email: string;
      given_name?: string;
      family_name?: string;
    };

    if (!userInfo.email) throw new Error('No email from Google');

    email = userInfo.email;
    firstName = userInfo.given_name ?? '';
    lastName = userInfo.family_name ?? '';
  } catch {
    return NextResponse.redirect(new URL('/login?error=google_failed', origin));
  }

  // Find or create WooCommerce customer
  let customerId: number;
  try {
    const { data: customers } = (await api.get('customers', {
      email,
      per_page: 1,
    })) as { data: Array<{ id: number }> };

    if (customers.length > 0) {
      customerId = customers[0].id;
      await api.put(`customers/${customerId}`, {
        meta_data: [{ key: 'pf_auth_provider', value: 'google' }],
      }).catch(() => {});
    } else {
      const username =
        email.split('@')[0].replace(/[^a-z0-9]/gi, '_').toLowerCase() +
        '_' + Math.random().toString(36).slice(2, 6);

      const { data: newCustomer } = (await api.post('customers', {
        email,
        first_name: firstName,
        last_name: lastName,
        username,
        meta_data: [{ key: 'pf_auth_provider', value: 'google' }],
      })) as { data: { id: number } };
      customerId = newCustomer.id;
    }
  } catch {
    return NextResponse.redirect(new URL('/login?error=google_account', origin));
  }

  // Issue session cookie
  const token = await signToken({ id: customerId, email }, '30d');

  const response = NextResponse.redirect(new URL('/account', origin));
  response.cookies.set('pf_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });
  recordEmailLead({
    email,
    source: 'signup',
    firstName,
    lastName,
  }).catch(() => {});
  return response;
}
