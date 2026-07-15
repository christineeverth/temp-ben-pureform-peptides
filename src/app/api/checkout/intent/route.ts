import { NextRequest, NextResponse } from 'next/server';
import stripe from '@/lib/stripe';
import type { CartItem } from '@/contexts/CartContext';
import { assertCheckoutItemsPurchasable, CheckoutStockError } from '@/lib/checkoutStock';

interface IntentRequest {
  items: CartItem[];
  cartTotal: number;
  couponCode: string;
  shippingCost: number;
}

export async function POST(req: NextRequest) {
  const { items, cartTotal, couponCode, shippingCost = 0 } = (await req.json()) as IntentRequest;

  if (!items?.length) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
  }

  if (cartTotal <= 0) {
    return NextResponse.json({ error: 'Invalid cart total' }, { status: 400 });
  }

  try {
    await assertCheckoutItemsPurchasable(
      items.map((item) => ({
        slug: item.slug,
        variationId: item.variationId,
        name: item.name,
        qty: item.qty,
      })),
    );
  } catch (err) {
    if (err instanceof CheckoutStockError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }

  const amountInCents = Math.round(cartTotal * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: 'aud',
    automatic_payment_methods: { enabled: true },
    metadata: {
      items: JSON.stringify(
        items.map((i) => ({
          sku: i.slug,
          qty: i.qty,
          unitPrice: i.originalPrice,
          variationId: i.variationId,
        }))
      ),
      couponCode: couponCode || '',
      shippingCost: String(shippingCost),
    },
  });

  return NextResponse.json({ clientSecret: paymentIntent.client_secret });
}
