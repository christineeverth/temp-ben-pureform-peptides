export const GOAFFPRO_SHOP_ID = process.env.NEXT_PUBLIC_GOAFFPRO_SHOP_ID ?? 'xwsrpxrlzd';

export interface GoAffProLineItem {
  name: string;
  quantity: number;
  price: number;
  sku?: string;
  product_id: string;
  tax: number;
  discount: number;
}

export interface GoAffProOrderPayload {
  id: string;
  number: string;
  total: number;
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  currency: string;
  date?: string;
  customer: {
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
  };
  coupons: string[];
  line_items: GoAffProLineItem[];
  forceSDK: true;
}

export interface WCOrderForGoAffPro {
  id: number | string;
  number: string;
  total: string | number;
  subtotal?: string | number;
  discount_total?: string | number;
  total_tax?: string | number;
  shipping_total?: string | number;
  currency?: string;
  date_created_gmt?: string;
  billing: {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
  };
  coupon_lines?: Array<{ code?: string }>;
  line_items?: Array<{
    name?: string;
    quantity?: number;
    price?: string | number;
    sku?: string;
    product_id?: number | string;
    total_tax?: string | number;
    subtotal?: string | number;
    total?: string | number;
  }>;
}

function money(value: string | number | undefined): number {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value ?? '0');
  return Number.isFinite(parsed) ? Number(parsed.toFixed(2)) : 0;
}

export function buildGoAffProOrderPayload(order: WCOrderForGoAffPro): GoAffProOrderPayload {
  const lineItems = order.line_items ?? [];
  const lineItemsSubtotal = lineItems.reduce((sum, item) => sum + money(item.subtotal), 0);
  const subtotal = money(order.subtotal) || lineItemsSubtotal;

  return {
    id: String(order.id),
    number: order.number.startsWith('#') ? order.number : `#${order.number}`,
    total: money(order.total),
    subtotal,
    discount: money(order.discount_total),
    tax: money(order.total_tax),
    shipping: money(order.shipping_total),
    currency: order.currency ?? 'AUD',
    date: order.date_created_gmt ? `${order.date_created_gmt.replace(/Z$/, '')}Z` : undefined,
    customer: {
      first_name: order.billing.first_name ?? '',
      last_name: order.billing.last_name ?? '',
      email: order.billing.email ?? '',
      phone: order.billing.phone || undefined,
    },
    coupons: (order.coupon_lines ?? [])
      .map((coupon) => coupon.code?.trim().toUpperCase())
      .filter((code): code is string => Boolean(code)),
    line_items: lineItems.map((item) => ({
      name: item.name ?? '',
      quantity: item.quantity ?? 0,
      price: money(item.price),
      sku: item.sku || undefined,
      product_id: String(item.product_id ?? ''),
      tax: money(item.total_tax),
      discount: Math.max(0, money(item.subtotal) - money(item.total)),
    })),
    forceSDK: true,
  };
}

export async function signGoAffProOrderPayload(
  payload: GoAffProOrderPayload,
  secret: string,
): Promise<string> {
  const { SignJWT } = await import('jose');
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .sign(new TextEncoder().encode(secret));
}
