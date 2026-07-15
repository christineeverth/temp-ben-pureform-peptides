import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { setAdminSession } from '@/lib/adminAuth';
import { getStoredAdminPasswordHash } from '@/lib/adminPasswordStore';

const ADMIN_SECRET = process.env.ADMIN_SECRET;

export async function POST(req: NextRequest) {
  const body = await req.json() as { password?: string };
  const { password } = body;

  if (!password) {
    return NextResponse.json({ error: 'Wrong password' }, { status: 401 });
  }

  const storedHash = await getStoredAdminPasswordHash();
  const adminSecret = ADMIN_SECRET?.trim() || null;

  let valid = !!adminSecret && password === adminSecret;
  if (!valid && storedHash) {
    valid = await bcrypt.compare(password, storedHash);
  }

  if (!valid) {
    return NextResponse.json({ error: 'Wrong password' }, { status: 401 });
  }

  try {
    await setAdminSession();
  } catch {
    return NextResponse.json({ error: 'Admin auth is not configured' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
