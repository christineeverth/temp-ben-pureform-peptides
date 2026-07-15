import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';

type Props = { params: Promise<{ id: string; variationId: string }> };

interface PatchBody {
  stock_quantity?: number | null;
  manage_stock?: boolean;
  regular_price?: string;
  sale_price?: string;
  date_on_sale_to?: string | null;
}

export async function PATCH(req: NextRequest, { params }: Props) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id, variationId } = await params;
  const body = await req.json() as PatchBody;
  const stockQuantity = body.stock_quantity;
  const payload: PatchBody = {};

  if ('stock_quantity' in body) {
    payload.stock_quantity = stockQuantity;
    payload.manage_stock = body.manage_stock ?? true;
  }

  if (typeof body.regular_price === 'string') {
    payload.regular_price = body.regular_price;
  }

  if (typeof body.sale_price === 'string') {
    payload.sale_price = body.sale_price;
  }

  if ('date_on_sale_to' in body) {
    payload.date_on_sale_to = body.date_on_sale_to;
  }

  await api.put(`products/${id}/variations/${variationId}`, payload);

  return NextResponse.json({ ok: true });
}
