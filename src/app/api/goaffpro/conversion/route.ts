import { NextRequest, NextResponse } from 'next/server';
import {
  buildGoAffProOrderPayload,
  signGoAffProOrderPayload,
  type WCOrderForGoAffPro,
} from '@/lib/goaffpro';
import api from '@/lib/woocommerce';

interface ConversionRequest {
  orderNumber?: string;
  email?: string;
}

export async function POST(req: NextRequest) {
  const secret = process.env.GOAFFPRO_PAYLOAD_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'GoAffPro secure payload is not configured' }, { status: 500 });
  }

  const { orderNumber, email } = (await req.json()) as ConversionRequest;
  const cleanOrderNumber = orderNumber?.replace(/^#/, '').trim();
  const cleanEmail = email?.trim().toLowerCase();

  if (!cleanOrderNumber || !cleanEmail) {
    return NextResponse.json({ error: 'Order number and email are required' }, { status: 400 });
  }

  const { data } = await api.get('orders', {
    search: cleanOrderNumber,
    status: 'any',
    per_page: 10,
  });

  const orders = data as WCOrderForGoAffPro[];
  const order = orders.find(
    (candidate) =>
      candidate.number === cleanOrderNumber &&
      candidate.billing?.email?.trim().toLowerCase() === cleanEmail,
  );

  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const payload = buildGoAffProOrderPayload(order);
  const token = await signGoAffProOrderPayload(payload, secret);

  return NextResponse.json({
    token,
    orderNumber: payload.number,
    total: payload.total,
    coupons: payload.coupons,
  });
}
