import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';

type Props = { params: Promise<{ id: string }> };

interface PatchBody {
  name?: string;
  stock_quantity?: number;
  manage_stock?: boolean;
  sale_price?: string;
  regular_price?: string;
  date_on_sale_to?: string | null;
}

export async function PATCH(req: NextRequest, { params }: Props) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json() as PatchBody;

  await api.put(`products/${id}`, body);

  return NextResponse.json({ ok: true });
}
