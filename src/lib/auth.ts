// src/lib/auth.ts
import { SignJWT, jwtVerify, type JWTPayload } from 'jose';
import { cookies } from 'next/headers';

function getSecret(): Uint8Array {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_SECRET is not set');
  return new TextEncoder().encode(s);
}

export async function signToken(
  payload: Record<string, unknown>,
  expiresIn: string,
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecret());
}

export async function verifyToken(
  token: string,
): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, getSecret());
  return payload;
}

// Resolves a WC customer ID from email when the session token lacks one.
// Searches all WP user roles (not just 'customer') so admins/editors are found too.
// Imported by account API routes.
import api from '@/lib/woocommerce';
export async function resolveCustomerId(session: { id: number; email: string }): Promise<number> {
  if (session.id > 0) return session.id;

  const normalizedEmail = session.email.toLowerCase().trim();

  // 1. Search across ALL roles (default is 'customer' which misses admins/editors)
  for (const role of ['all', 'customer'] as const) {
    try {
      const { data } = await api.get('customers', {
        email: normalizedEmail,
        role,
        per_page: 1,
      });
      const customers = data as Array<{ id: number; email: string }>;
      // Exact case-insensitive match
      const match = customers.find(
        (c) => c.email.toLowerCase() === normalizedEmail,
      );
      if (match) {
        console.log('[resolveCustomerId] found via role=' + role, { id: match.id });
        return match.id;
      }
    } catch (err) {
      console.error('[resolveCustomerId] lookup role=' + role + ' failed:', err);
    }
  }

  // 2. Customer not found in WC — create a minimal record with a random password
  try {
    const username =
      normalizedEmail.split('@')[0].replace(/[^a-z0-9]/gi, '_').toLowerCase() +
      '_' + Math.random().toString(36).slice(2, 6);
    const randomPassword = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    const { data } = await api.post('customers', {
      email: normalizedEmail,
      username,
      password: randomPassword,
    });
    const created = data as { id: number };
    console.log('[resolveCustomerId] auto-created customer', { id: created.id });
    return created.id;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[resolveCustomerId] auto-create failed:', msg);
    // Last resort: try role=all search one more time in case there was a race
    try {
      const { data } = await api.get('customers', { email: normalizedEmail, role: 'all', per_page: 5 });
      const customers = data as Array<{ id: number; email: string }>;
      const match = customers.find((c) => c.email.toLowerCase() === normalizedEmail);
      if (match) return match.id;
    } catch { /* give up */ }
    throw new Error('Could not link your account. Please sign out and sign in again.');
  }
}

// Reads the pf_session cookie from any Next.js server context.
// Returns { email } if valid, null if missing or expired.
export async function getSession(): Promise<{ id: number; email: string } | null> {
  const store = await cookies();
  const token = store.get('pf_session')?.value;
  if (!token) return null;
  try {
    const payload = await verifyToken(token);
    if (typeof payload.email !== 'string') return null;
    return { id: Number(payload.id) || 0, email: payload.email };
  } catch {
    return null;
  }
}
