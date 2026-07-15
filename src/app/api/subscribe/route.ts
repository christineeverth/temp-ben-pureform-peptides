import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';
import { sendSubscribeEmail } from '@/lib/email';
import { recordEmailLead } from '@/lib/emailLeads';

function generateCouponCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'WELCOME15-';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export async function POST(req: NextRequest) {
  try {
    const { email } = (await req.json()) as { email?: string };

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    }

    const couponCode = generateCouponCode();
    const results: string[] = [];

    try {
      await recordEmailLead({ email, source: 'coupon' });
      results.push('lead_recorded');
    } catch (leadErr) {
      console.error('[subscribe] lead record failed:', leadErr instanceof Error ? leadErr.message : leadErr);
      results.push('lead_skipped');
    }

    // ── 1. Create WooCommerce coupon ─────────────────────────────────────────
    try {
      const expires = new Date();
      expires.setDate(expires.getDate() + 30);

      await api.post('coupons', {
        code: couponCode,
        discount_type: 'percent',
        amount: '15',
        individual_use: true,
        usage_limit: 1,
        usage_limit_per_user: 1,
        email_restrictions: [email],
        date_expires: expires.toISOString(),
        description: `15% welcome discount for ${email}`,
        free_shipping: false,
      });
      results.push('coupon_created');
    } catch (wcErr) {
      console.error('[subscribe] WC coupon creation failed:', wcErr instanceof Error ? wcErr.message : wcErr);
      results.push('coupon_skipped');
    }

    // ── 2. Send coupon email via Resend ──────────────────────────────────────
    try {
      await sendSubscribeEmail(email, couponCode);
      results.push('email_sent');
    } catch (emailErr) {
      console.error('[subscribe] email failed:', emailErr instanceof Error ? emailErr.message : emailErr);
      results.push('email_skipped');
    }

    console.log('[subscribe] completed', { email: email.replace(/(.{2}).*@/, '$1***@'), results });
    return NextResponse.json({ ok: true, couponCode, results });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[subscribe] failed:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
