import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';

interface CouponBody {
  code: string;
  discount_type: 'percent' | 'fixed_cart' | 'fixed_product';
  amount: string;
  email_restrictions?: string[];
  date_expires?: string;
}

interface WCCouponResponse {
  id: number;
}

function normalizeDateExpires(value?: string): string | undefined {
  const clean = value?.trim();
  if (!clean) return undefined;

  const auDate = clean.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (auDate) {
    const [, day, month, year] = auDate;
    return `${year}-${month}-${day}`;
  }

  return clean;
}

function getWooErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { data?: { message?: string } } }).response;
    if (response?.data?.message) return response.data.message;
  }
  return err instanceof Error ? err.message : 'Failed to save coupon.';
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json() as CouponBody;

  if (!body.code || !body.amount) {
    return NextResponse.json({ error: 'code and amount are required' }, { status: 400 });
  }

  const code = body.code.trim().toLowerCase();
  const payload: Record<string, unknown> = {
    code,
    discount_type: body.discount_type,
    amount: body.amount,
  };

  if (body.email_restrictions && body.email_restrictions.length > 0) {
    payload.email_restrictions = body.email_restrictions;
  }

  const dateExpires = normalizeDateExpires(body.date_expires);
  if (dateExpires) {
    payload.date_expires = dateExpires;
  }

  try {
    const { data: existing } = await api.get('coupons', { code, per_page: 1 });
    const found = (existing as WCCouponResponse[])[0];

    if (found?.id) {
      const { data } = await api.put(`coupons/${found.id}`, payload);
      return NextResponse.json(data);
    }

    const { data } = await api.post('coupons', payload);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: getWooErrorMessage(err) }, { status: 400 });
  }
}
