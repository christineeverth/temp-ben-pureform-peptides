import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';
import { isStorefrontVisibleProduct } from '@/lib/mapWCProduct';

// Same local image map as mapWCProduct — avoids external WC CDN requests
const LOCAL_IMAGES: Record<string, string> = {
  'bac-water-3ml':        '/products/bac-water-3ml.png',
  'bpc-157-tb-500':       '/products/bpc157-tb500-10mg.png',
  'cjc-1295-ipamorelin':  '/products/cjc-ipamorelin-10mg.png',
  'ghk-cu':               '/products/ghk-cu-50mg.png',
  'ghk-cu-50mg':          '/products/ghk-cu-50mg.jpeg',
  'ahk-cu-50mg':          '/products/ahk-cu-50mg.jpeg',
  'glow-70mg':            '/products/glow-70mg.jpeg',
  'melanotan-2':          '/products/melanotan-ii.png',
  'retatrutide':          '/products/retatrutide-10mg.jpeg',
  'retatrutide-10mg':     '/products/retatrutide-10mg.jpeg',
  'retatrutide-20mg':     '/products/retatrutide-20mg.jpeg',
  'mots-c':               '/products/mots-c-10mg.jpeg',
  'mots-c-10mg':          '/products/mots-c-10mg.jpeg',
  'mots-c-20mg':          '/products/mots-c-20mg.jpeg',
  'mots-c-40mg':          '/products/mots-c-40mg.jpeg',
  'dsip-10mg':            '/products/dsip-10mg.webp',
  'kpv-10mg':             '/products/kpv-10mg.webp',
  'nad-500mg':            '/products/nad-500mg.webp',
  'selank-10mg':          '/products/selank-10mg.webp',
  'semax-10mg':           '/products/semax-10mg.webp',
  'sermorelin-10mg':      '/products/sermorelin-10mg.webp',
  'tesamorelin-10mg':     '/products/tesamorelin-10mg.webp',
  'melanotan-2-10mg':     '/products/melanotan-ii.png',
};

interface WCProduct {
  id: number;
  name: string;
  slug: string;
  sku: string;
  price: string;
  images: Array<{ src: string }>;
  stock_status: string;
}

// GET /api/suggestions?exclude=slug1,slug2
// Cached at the edge for 5 minutes — avoids WC round-trip on every cart open
export const revalidate = 300;

export async function GET(req: NextRequest) {
  const exclude = req.nextUrl.searchParams.get('exclude')?.split(',') ?? [];

  try {
    const { data } = await api.get('products', {
      per_page: 20,
      stock_status: 'instock',
      status: 'publish',
    });

    const products = data as WCProduct[];

    const matches = products.filter(
      (p) => !exclude.includes(p.slug) && p.stock_status === 'instock' && isStorefrontVisibleProduct(p)
    );

    const DOSAGE_RE = /(\d+\s?(?:mg|ml|mcg))/i;

    const toSuggestion = (p: WCProduct) => {
      // Use local image — same domain, already cached by browser, no external round-trip
      const img = LOCAL_IMAGES[p.slug] ?? LOCAL_IMAGES[p.sku] ?? p.images[0]?.src ?? '/products/placeholder.png';
      // Dosage chip: variable products (e.g. "Retatrutide") have no dosage in the
      // name, so derive it from the resolved image filename (retatrutide-10mg →
      // "10mg"); fall back to the name (e.g. "Glow 70mg").
      const dosage = (img.match(DOSAGE_RE)?.[1] ?? p.name.match(DOSAGE_RE)?.[1])?.toLowerCase();
      return {
        slug: p.slug,
        name: p.name,
        price: parseFloat(p.price) || 0,
        img,
        ...(dosage ? { dosage } : {}),
      };
    };

    const suggestions = matches.slice(0, 2).map(toSuggestion);

    return NextResponse.json(
      {
        // `suggestion` (singular) kept for backwards compatibility with any caller
        // still reading a single suggestion; `suggestions` (plural) drives the
        // "Others also purchased" 2-row block in the cart drawer.
        suggestion: suggestions[0] ?? null,
        suggestions,
      },
      {
        headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60' },
      }
    );
  } catch (err) {
    console.error('[suggestions]', err);
    return NextResponse.json({ suggestion: null, suggestions: [] });
  }
}
