import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { isAdminAuthed } from '@/lib/adminAuth';
import { getStoredAdminPasswordHash, setStoredAdminPasswordHash } from '@/lib/adminPasswordStore';

const ADMIN_SECRET = process.env.ADMIN_SECRET;

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json() as { oldPassword?: string; newPassword?: string };
  const { oldPassword, newPassword } = body;

  if (!oldPassword || !newPassword) {
    return NextResponse.json({ error: 'Both passwords are required' }, { status: 400 });
  }
  if (newPassword.length < 8) {
    return NextResponse.json({ error: 'New password must be at least 8 characters' }, { status: 400 });
  }

  const storedHash = await getStoredAdminPasswordHash();
  const adminSecret = ADMIN_SECRET?.trim() || null;

  let valid = !!adminSecret && oldPassword === adminSecret;
  if (!valid && storedHash) {
    valid = await bcrypt.compare(oldPassword, storedHash);
  }

  if (!valid) {
    return NextResponse.json({ error: 'Current password is incorrect' }, { status: 401 });
  }

  const hash = await bcrypt.hash(newPassword, 12);

  try {
    await setStoredAdminPasswordHash(hash);
  } catch (err) {
    const details = err && typeof err === 'object' && 'response' in err
      ? JSON.stringify((err as { response?: { data?: unknown } }).response?.data)
      : null;
    const message = err instanceof Error ? err.message : String(err);
    const suffix = details ? ` (${details})` : '';
    return NextResponse.json({ error: `Failed to save new password: ${message}${suffix}` }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
