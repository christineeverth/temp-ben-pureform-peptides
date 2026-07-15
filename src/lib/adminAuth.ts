import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const ADMIN_COOKIE_NAME = 'pf_admin';
const ADMIN_SESSION_VERSION = 'v1';
const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8;

function getAdminSecret(): string | null {
  const secret = process.env.ADMIN_SECRET?.trim();
  return secret ? secret : null;
}

function signAdminSession(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyAdminSessionToken(token?: string | null, nowMs = Date.now()): boolean {
  if (!token) {
    return false;
  }

  const secret = getAdminSecret();
  if (!secret) {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return false;
  }

  const [version, expiresAtRaw, signature] = parts;
  if (version !== ADMIN_SESSION_VERSION) {
    return false;
  }

  const expiresAt = Number(expiresAtRaw);
  if (!Number.isInteger(expiresAt) || expiresAt <= Math.floor(nowMs / 1000)) {
    return false;
  }

  const payload = `${version}.${expiresAtRaw}`;
  const expectedSignature = signAdminSession(payload, secret);
  return safeEqual(signature, expectedSignature);
}

export async function isAdminAuthed(): Promise<boolean> {
  const store = await cookies();
  return verifyAdminSessionToken(store.get(ADMIN_COOKIE_NAME)?.value);
}

export async function setAdminSession(): Promise<void> {
  const secret = getAdminSecret();
  if (!secret) {
    throw new Error('ADMIN_SECRET is not configured');
  }

  const expiresAt = Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS;
  const payload = `${ADMIN_SESSION_VERSION}.${expiresAt}`;
  const token = `${payload}.${signAdminSession(payload, secret)}`;

  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    maxAge: ADMIN_SESSION_TTL_SECONDS,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
}

export async function clearAdminSession(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    maxAge: 0,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
}

export function isValidAdminBearerToken(authHeader: string | null | undefined): boolean {
  const secret = getAdminSecret();
  if (!secret || !authHeader?.startsWith('Bearer ')) {
    return false;
  }

  return safeEqual(authHeader.slice(7), secret);
}
