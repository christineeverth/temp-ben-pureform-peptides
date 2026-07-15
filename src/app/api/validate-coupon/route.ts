import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';
import type { WCCoupon } from '@/types/woocommerce';

export async function POST(req: NextRequest) {
  const { code, cartTotal } = (await req.json()) as { code: string; cartTotal: number };

  if (!code?.trim()) {
    return NextResponse.json({ error: 'No coupon code provided' }, { status: 400 });
  }

  const { data } = await api.get('coupons', { code: code.trim().toLowerCase() });
  const coupon: WCCoupon | undefined = data[0];

  if (!coupon) {
    return NextResponse.json({ error: 'Invalid coupon code' }, { status: 404 });
  }

  if (coupon.date_expires && new Date(coupon.date_expires) < new Date()) {
    return NextResponse.json({ error: 'This coupon has expired' }, { status: 400 });
  }

  const minAmount = parseFloat(coupon.minimum_amount || '0');
  if (minAmount > 0 && cartTotal < minAmount) {
    return NextResponse.json(
      { error: `Minimum order of AUD ${minAmount.toFixed(2)} required for this coupon` },
      { status: 400 }
    );
  }

  if (coupon.usage_limit !== null && coupon.usage_count >= coupon.usage_limit) {
    return NextResponse.json({ error: 'This coupon has reached its usage limit' }, { status: 400 });
  }

  return NextResponse.json({
    code: coupon.code,
    discountType: coupon.discount_type,
    amount: parseFloat(coupon.amount),
  });
}
