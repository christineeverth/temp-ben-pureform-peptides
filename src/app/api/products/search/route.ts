import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';
import { isStorefrontVisibleProduct, mapWCProduct } from '@/lib/mapWCProduct';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get('q')?.trim() ?? '';

  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const { data } = await api.get('products', {
      search: query,
      per_page: 8,
      orderby: 'menu_order',
      order: 'asc',
      status: 'publish',
    });

    const results = (data as Parameters<typeof mapWCProduct>[0][])
      .filter((product) => isStorefrontVisibleProduct(product))
      .map((product) => mapWCProduct(product))
      .sort((a, b) => Number(b.inStock) - Number(a.inStock))
      .map((product) => ({
        slug: product.slug,
        name: product.name,
        price: product.price,
        img: product.img,
        alt: product.alt,
        inStock: product.inStock,
      }));

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] }, { status: 200 });
  }
}
