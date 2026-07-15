// src/app/api/auth/logout/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(_req: NextRequest) {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://pureformpeptides.com.au';
  const response = NextResponse.redirect(new URL('/account', base));
  response.cookies.delete('pf_session');
  return response;
}
