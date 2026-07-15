import type { WCProduct, WCVariation } from '@/types/woocommerce';
import type { Product, ProductVariation } from '@/types/product';

const HIDDEN_STOREFRONT_KEYS = new Set([
  'pf-admin-auth-v2',
  'pf-admin-config-v1',
  'pf-email-leads-v2',
  'pf-admin-auth',
  'pf-admin-config',
  'pf-email-leads',
]);

/**
 * COA images are local static files — managed by dev, not the client.
 * Key = SKU (matches URL slug), Value = public path.
 */
/**
 * Local product images — used when WC has no image uploaded for a product.
 * Key = WC slug.
 */
const LOCAL_IMAGES: Record<string, string> = {
  'bac-water':            '/products/bac-water-10ml.jpeg',
  'bac-water-3ml':        '/products/bac-water-10ml.jpeg',
  'bpc-157-tb-500':       '/products/bpc157-tb500-10mg.jpeg',
  'cjc-1295-ipamorelin':  '/products/cjc-ipamorelin-10mg.jpeg',
  'ghk-cu':               '/products/ghk-cu-50mg.jpeg',
  'ghk-cu-50mg':          '/products/ghk-cu-50mg.jpeg',
  'ahk-cu-50mg':          '/products/ahk-cu-50mg.jpeg',
  'glow-70mg':            '/products/glow-70mg.jpeg',
  'melanotan-2':          '/products/melanotan-10mg.jpeg',
  'retatrutide':          '/products/retatrutide-10mg.jpeg',
  'retatrutide-10mg':     '/products/retatrutide-10mg.jpeg',
  'retatrutide-20mg':     '/products/retatrutide-20mg.jpeg',
  'mots-c':               '/products/mots-c-10mg.jpeg',
  'mots-c-10mg':          '/products/mots-c-10mg.jpeg',
  'mots-c-20mg':          '/products/mots-c-20mg.jpeg',
  'mots-c-40mg':          '/products/mots-c-40mg.jpeg',
  'dsip-10mg':            '/products/dsip-10mg.jpeg',
  'kpv-10mg':             '/products/kpv-10mg.webp',
  'nad-500mg':            '/products/nad-500mg.jpeg',
  'selank-10mg':          '/products/selank-10mg.jpeg',
  'semax-10mg':           '/products/semax-10mg.jpeg',
  'sermorelin-10mg':      '/products/sermorelin-10mg.jpeg',
  'tesamorelin-10mg':     '/products/tesamorelin-20mg.jpeg',
  'tesamorelin-20mg':     '/products/tesamorelin-20mg.jpeg',
};

/**
 * Resolve the dedicated image for a selected variation size, driven by LOCAL_IMAGES.
 * Maps a base product slug + size (e.g. "mots-c" + "40mg") to its sized slug
 * ("mots-c-40mg") and returns that image path if one exists. Falls back to the
 * base slug's image, then undefined so callers can use their own default.
 * Single source of truth for size→image rules (used by the PDP variant selector).
 */
export function resolveVariantImage(slug: string, size?: string): string | undefined {
  if (size) {
    const digits = size.match(/\d+/)?.[0];
    if (digits) {
      const sizedSlug = `${slug}-${digits}mg`;
      if (LOCAL_IMAGES[sizedSlug]) return LOCAL_IMAGES[sizedSlug];
    }
  }
  return LOCAL_IMAGES[slug];
}

const COA_PATHS: Record<string, string> = {
  'cjc-1295-ipamorelin': '/lab-reports/cjc1295-ipa.png',
  'ghk-cu': '/lab-reports/ghk-cu.png',
  'bpc-157-tb-500': '/lab-reports/bpc157-tb500.png',
  'retatrutide': '/lab-reports/retatrutide-10mg.png',
  'melanotan-2': '/lab-reports/melanotan2.png',
  'dsip-10mg': '/lab-reports/dsip-10mg.jpeg',
  'nad-500mg': '/lab-reports/nad-500mg.jpeg',
  'selank-10mg': '/lab-reports/selank-10mg.jpeg',
  'semax-10mg': '/lab-reports/semax-10mg.jpeg',
  'sermorelin-10mg': '/lab-reports/sermorelin-10mg.jpeg',
  'tesamorelin-10mg': '/lab-reports/tesamorelin-20mg.jpeg',
  'tesamorelin-20mg': '/lab-reports/tesamorelin-20mg.jpeg',
};

function parsePositivePrice(value: string | undefined): number | undefined {
  const parsed = Number.parseFloat(value ?? '');
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function normalizeHiddenKey(value: string | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, '-');
}

export function isStorefrontVisibleProduct(product: {
  slug?: string;
  sku?: string;
  name?: string;
  status?: string;
  catalog_visibility?: string;
}): boolean {
  if (product.status && product.status !== 'publish') {
    return false;
  }

  if (product.catalog_visibility === 'hidden') {
    return false;
  }

  const keys = [
    normalizeHiddenKey(product.slug),
    normalizeHiddenKey(product.sku),
    normalizeHiddenKey(product.name),
  ];

  return !keys.some((key) => HIDDEN_STOREFRONT_KEYS.has(key));
}

function isSaleActive(wc: WCProduct, regularPrice?: number, salePrice?: number): boolean {
  if (!wc.on_sale || !regularPrice || !salePrice || salePrice >= regularPrice) {
    return false;
  }

  if (wc.date_on_sale_to) {
    const saleEndsAt = Date.parse(wc.date_on_sale_to);
    if (Number.isFinite(saleEndsAt) && saleEndsAt <= Date.now()) {
      return false;
    }
  }

  return true;
}

function isVariationSaleActive(variation: WCVariation, regularPrice?: number, salePrice?: number): boolean {
  if (!regularPrice || !salePrice || salePrice >= regularPrice) {
    return false;
  }

  if (variation.date_on_sale_to) {
    const saleEndsAt = Date.parse(variation.date_on_sale_to);
    if (Number.isFinite(saleEndsAt) && saleEndsAt <= Date.now()) {
      return false;
    }
  }

  return variation.on_sale || Boolean(variation.sale_price);
}

export function mapWCProduct(wc: WCProduct, wcVariations?: WCVariation[]): Product {
  const regularPrice = parsePositivePrice(wc.regular_price);
  const salePrice = parsePositivePrice(wc.sale_price);
  const currentPrice = parsePositivePrice(wc.price);
  const saleActive = isSaleActive(wc, regularPrice, salePrice);
  const price: number = saleActive
    ? salePrice ?? regularPrice ?? currentPrice ?? 0
    : regularPrice ?? currentPrice ?? salePrice ?? 0;
  const originalPrice = saleActive ? regularPrice : undefined;

  let discount: string | undefined;
  if (saleActive && originalPrice && price < originalPrice) {
    const pct = Math.round((1 - price / originalPrice) * 100);
    discount = `${pct}% OFF`;
  }

  // Use WC slug (auto-generated from product name) as the URL slug.
  const slug = wc.slug || wc.sku;

  // Hover image: prefer 2nd gallery image uploaded in WP Admin (admin-manageable),
  // fallback to hardcoded COA paths for existing products.
  const hoverImg = wc.images[1]?.src ?? COA_PATHS[slug] ?? COA_PATHS[wc.sku];

  const variations: ProductVariation[] | undefined = wcVariations?.length
    ? wcVariations.map((v) => {
        const variationRegularPrice = parsePositivePrice(v.regular_price);
        const variationSalePrice = parsePositivePrice(v.sale_price);
        const variationCurrentPrice = parsePositivePrice(v.price);
        const variationSaleActive = isVariationSaleActive(v, variationRegularPrice, variationSalePrice);
        return {
          id: v.id,
          size: v.attributes[0]?.option ?? '',
          price: variationSaleActive
            ? variationSalePrice ?? variationRegularPrice ?? variationCurrentPrice ?? 0
            : variationRegularPrice ?? variationCurrentPrice ?? variationSalePrice ?? 0,
          originalPrice: variationSaleActive ? variationRegularPrice : undefined,
          saleEndsAt: variationSaleActive && v.date_on_sale_to ? v.date_on_sale_to : undefined,
          inStock: v.stock_status === 'instock' || v.stock_status === 'onbackorder',
        };
      })
    : undefined;

  // For variable products without a set price, use the cheapest variation price
  const effectivePrice =
    !isNaN(price) && price > 0
      ? price
      : variations?.[0]?.price ?? 0;

  return {
    slug,
    name: wc.name,
    shortName: wc.name,
    price: effectivePrice,
    originalPrice,
    discount,
    // Display uses static src/data/reviews.json via src/lib/reviews.ts; WC rating_count intentionally not shown. Field kept for type compat.
    reviews: wc.rating_count,
    img: LOCAL_IMAGES[slug] ?? LOCAL_IMAGES[wc.sku] ?? wc.images[0]?.src ?? '/products/placeholder.png',
    alt: wc.images[0]?.alt ?? wc.name,
    coa: hoverImg,
    inStock: wc.stock_status === 'instock' || wc.stock_status === 'onbackorder' || (variations?.some((v) => v.inStock) ?? false),
    hasOptions: wc.type === 'variable',
    description: wc.short_description.replace(/<[^>]+>/g, '').trim(),
    researchNote: wc.purchase_note,
    specs: wc.attributes
      .filter((a) => a.visible && !a.variation)
      .map((a) => ({ label: a.name, value: a.options.join(', ') })),
    categories: wc.categories.map((c) => c.slug),
    saleEndsAt: saleActive && wc.date_on_sale_to ? wc.date_on_sale_to : undefined,
    variations,
  };
}
