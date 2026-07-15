import { notFound } from 'next/navigation';
import api from '@/lib/woocommerce';
import { isStorefrontVisibleProduct, mapWCProduct } from '@/lib/mapWCProduct';
import ProductDetailClient from '@/components/products/ProductDetailClient';
import { getProductReviews } from '@/lib/reviews';
import type { WCProduct, WCVariation } from '@/types/woocommerce';

export const revalidate = 60;

export async function generateStaticParams() {
  if (!process.env.WC_URL) return [];
  try {
    const { data } = await api.get('products', { per_page: 100, status: 'publish' });
    return (data as Array<{ slug: string; sku?: string; name?: string }>)
      .filter((p) => isStorefrontVisibleProduct(p))
      .map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [{ data: found }, { data: allWC }] = await Promise.all([
    api.get('products', { slug, per_page: 1, status: 'publish' }),
    api.get('products', { per_page: 100, status: 'publish' }),
  ]);

  const wcProduct = (found as WCProduct[])[0];
  if (!wcProduct || !isStorefrontVisibleProduct(wcProduct)) notFound();

  // Fetch variations for variable products
  let wcVariations: WCVariation[] | undefined;
  if (wcProduct.type === 'variable') {
    try {
      const { data: vars } = await api.get(`products/${wcProduct.id}/variations`, {
        per_page: 100,
        orderby: 'menu_order',
      });
      wcVariations = vars as WCVariation[];
    } catch {
      wcVariations = undefined;
    }
  }

  const product = mapWCProduct(wcProduct, wcVariations);
  const related = (allWC as WCProduct[])
    .filter((p) => isStorefrontVisibleProduct(p))
    .map((p) => mapWCProduct(p))
    .filter((p) => p.slug !== slug && p.inStock)
    .slice(0, 4);

  return (
    <>
      {/* Preload "You may also like" images — browser fetches them before render */}
      {related.map((p) => (
        <link key={p.slug} rel="preload" as="image" href={p.img} />
      ))}
      {/* key remounts the client on product change so per-product state resets cleanly */}
      <ProductDetailClient
        key={product.slug}
        product={product}
        related={related}
        reviews={getProductReviews(product.slug)}
      />
    </>
  );
}
