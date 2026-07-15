import Link from 'next/link';
import { cn } from '@/lib/utils';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/products/ProductCard';
import ProductsSearchForm from '@/components/products/ProductsSearchForm';
import api from '@/lib/woocommerce';
import { isStorefrontVisibleProduct, mapWCProduct } from '@/lib/mapWCProduct';
import { CATEGORIES, getProductCategory, type ProductCategory } from '@/lib/productCategories';
import type { Product } from '@/types/product';

export const revalidate = 60;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string; availability?: string }>;
}) {
  const { category: categorySlug, search: rawSearch, availability: rawAvailability } = await searchParams;
  const searchQuery = rawSearch?.trim() ?? '';
  const selectedAvailability = rawAvailability === 'out-of-stock' ? 'out-of-stock' : rawAvailability === 'in-stock' ? 'in-stock' : '';

  // Research-pathway taxonomy (ported from the reference design). Sidebar filters and
  // ?category= use these static slugs; products are mapped via getProductCategory().
  const pathwayCategories = CATEGORIES.filter((c) => c.id !== 'all');
  const selectedPathway =
    categorySlug && categorySlug !== 'all'
      ? CATEGORIES.find((c) => c.id === categorySlug)
      : null;

  // All storefront-visible products (search-filtered only) — basis for sidebar pill counts.
  let allProducts: Product[] = [];
  let products: Product[] = [];
  let inStock: Product[] = [];
  let outOfStock: Product[] = [];

  // Fetch products independently
  try {
    const productQuery: Record<string, unknown> = {
      per_page: 100,
      orderby: 'menu_order',
      order: 'asc',
      status: 'publish',
    };
    if (searchQuery) {
      productQuery.search = searchQuery;
    }

    const { data } = await api.get('products', productQuery);
    allProducts = (data as Parameters<typeof mapWCProduct>[0][])
      .filter((p) => isStorefrontVisibleProduct(p))
      .map((p) => mapWCProduct(p));
    products = selectedPathway
      ? allProducts.filter((p) => getProductCategory(p) === selectedPathway.id)
      : allProducts;

    if (selectedAvailability === 'in-stock') {
      products = products.filter((p) => p.inStock);
    } else if (selectedAvailability === 'out-of-stock') {
      products = products.filter((p) => !p.inStock);
    }

    inStock = products.filter((p) => p.inStock);
    outOfStock = products.filter((p) => !p.inStock);
  } catch {
    // WC not configured yet — render empty catalogue
  }

  function filterHref(next: { category?: string; availability?: string }) {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (next.category) params.set('category', next.category);
    if (next.availability) params.set('availability', next.availability);
    const query = params.toString();
    return query ? `/products?${query}` : '/products';
  }

  // Sidebar pill counts use a consistent semantic: each pill shows how many products
  // you'd get if you clicked it — i.e. with the OTHER active filter applied but not its own.
  // Category pills apply the active availability filter (but not category); availability
  // pills apply the active category filter (but not availability).
  const matchesAvailability = (p: Product) =>
    selectedAvailability === 'in-stock' ? p.inStock
    : selectedAvailability === 'out-of-stock' ? !p.inStock
    : true;
  const matchesCategory = (p: Product) =>
    selectedPathway ? getProductCategory(p) === selectedPathway.id : true;

  // Category counts: availability applied, category NOT applied.
  const availabilityFiltered = allProducts.filter(matchesAvailability);
  const categoryCounts = new Map<string, number>();
  availabilityFiltered.forEach((product) => {
    const pathway = getProductCategory(product);
    categoryCounts.set(pathway, (categoryCounts.get(pathway) ?? 0) + 1);
  });
  // "All" category pill count: availability applied, no category restriction.
  const allCategoriesCount = availabilityFiltered.length;

  // Availability pill counts: category applied, availability NOT applied.
  const categoryFiltered = allProducts.filter(matchesCategory);
  const inStockCount = categoryFiltered.filter((p) => p.inStock).length;
  const outOfStockCount = categoryFiltered.filter((p) => !p.inStock).length;

  const totalCount = inStock.length + outOfStock.length;

  // Sidebar category + availability filter (reference pill design, dynamic WC data)
  const filterContent = (
    <div className="-mx-4 px-4 overflow-x-auto lg:mx-0 lg:px-0 lg:overflow-visible">
      <p className="hidden lg:block text-[10px] uppercase tracking-[0.25em] font-medium text-muted-foreground mb-3">
        Filter by category
      </p>
      <div className="flex lg:flex-col gap-2 min-w-max lg:min-w-0 pb-2 lg:pb-0">
        <Link
          href={filterHref({ availability: selectedAvailability })}
          className={cn(
            'px-4 py-2 rounded-full lg:rounded-md text-xs uppercase tracking-[0.15em] font-medium transition-colors border lg:text-left lg:flex lg:items-center lg:justify-between',
            !selectedPathway
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-background text-muted-foreground border-border hover:text-foreground hover:border-foreground/40',
          )}
        >
          <span>All</span>
          <span className={cn('ml-2 text-[10px]', !selectedPathway ? 'opacity-80' : 'opacity-60')}>{allCategoriesCount}</span>
        </Link>
        {pathwayCategories.map((cat) => {
          const active = selectedPathway?.id === cat.id;
          const count = categoryCounts.get(cat.id) ?? 0;
          return (
            <Link
              key={cat.id}
              href={filterHref({ category: active ? undefined : cat.id, availability: selectedAvailability })}
              className={cn(
                'px-4 py-2 rounded-full lg:rounded-md text-xs uppercase tracking-[0.15em] font-medium transition-colors border lg:text-left lg:flex lg:items-center lg:justify-between',
                active
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background text-muted-foreground border-border hover:text-foreground hover:border-foreground/40',
              )}
            >
              <span>{cat.shortLabel ?? cat.label}</span>
              <span className={cn('ml-2 text-[10px]', active ? 'opacity-80' : 'opacity-60')}>{count}</span>
            </Link>
          );
        })}
      </div>

      {/* Availability filter */}
      <div className="hidden lg:block mt-8">
        <p className="text-[10px] uppercase tracking-[0.25em] font-medium text-muted-foreground mb-3">Availability</p>
        <div className="flex flex-col gap-2">
          {[
            { label: 'In stock', value: 'in-stock', count: inStockCount },
            { label: 'Out of stock', value: 'out-of-stock', count: outOfStockCount },
          ].map((item) => {
            const active = selectedAvailability === item.value;
            return (
              <Link
                key={item.value}
                href={filterHref({ category: categorySlug, availability: active ? undefined : item.value })}
                className={cn(
                  'px-4 py-2 rounded-md text-xs uppercase tracking-[0.15em] font-medium transition-colors border text-left flex items-center justify-between',
                  active
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-muted-foreground border-border hover:text-foreground hover:border-foreground/40',
                )}
              >
                <span>{item.label}</span>
                <span className={cn('ml-2 text-[10px]', active ? 'opacity-80' : 'opacity-60')}>({item.count})</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-16 md:pt-20">
        <section className="relative overflow-hidden py-4 md:py-8">
          {/* Background: subtle radial sage glow + grid (matches Hero) */}
          <div className="absolute inset-0 -z-10 pointer-events-none">
            <div
              className="absolute inset-0 opacity-60"
              style={{
                background:
                  'radial-gradient(ellipse 80% 60% at 70% 40%, hsl(152 30% 85% / 0.55), transparent 70%)',
              }}
            />
            <div
              className="absolute inset-0 animate-grid-pulse"
              style={{
                backgroundImage:
                  'linear-gradient(hsl(150 10% 15% / 0.09) 1px, transparent 1px), linear-gradient(90deg, hsl(150 10% 15% / 0.09) 1px, transparent 1px)',
                backgroundSize: '56px 56px',
                maskImage:
                  'radial-gradient(ellipse 90% 80% at 50% 50%, black 55%, transparent 95%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 90% 80% at 50% 50%, black 55%, transparent 95%)',
              }}
            />
          </div>
          <div className="container mx-auto max-w-7xl px-4">
            <div className="mb-8 md:mb-10">
              <p className="text-[10px] md:text-xs uppercase tracking-[0.25em] font-medium text-primary mb-2.5">Research Catalogue · RUO</p>
              <h1 className="font-display text-[1.75rem] md:text-4xl font-semibold text-foreground mb-3 leading-tight">
                {selectedPathway ? selectedPathway.label : 'Research Peptides & Reference Materials'}
              </h1>
              <p className="text-muted-foreground text-[13px] md:text-sm max-w-2xl leading-relaxed">
                Browse our full range of batch-tested research peptides and laboratory reference
                materials, organised by signalling pathway. All products are supplied strictly for
                in-vitro laboratory research — not for human or veterinary consumption, therapeutic,
                diagnostic or cosmetic use. Not evaluated or approved by the TGA.
              </p>
              <ProductsSearchForm initialSearch={searchQuery} categorySlug={categorySlug} />
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
              {/* Sidebar filters */}
              <aside className="lg:w-56 lg:shrink-0">
                {filterContent}
              </aside>

              {/* Products area */}
              <div className="flex-1 min-w-0">
                <div className="mb-6 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    {totalCount} product{totalCount === 1 ? '' : 's'}
                  </p>
                  {(categorySlug || selectedAvailability || searchQuery) && (
                    <Link href="/products" className="text-xs text-primary underline">
                      Clear filters
                    </Link>
                  )}
                </div>

                {/* In Stock */}
                {inStock.length > 0 && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 md:gap-8">
                    {inStock.map((product, i) => (
                      <ProductCard key={product.slug} product={product} delay={100 + i * 80} />
                    ))}
                  </div>
                )}

                {/* Out of Stock / Coming Soon */}
                {outOfStock.length > 0 && (
                  <div className="mt-14">
                    <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground mb-6">Coming Soon</h2>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 md:gap-8">
                      {outOfStock.map((product, i) => (
                        <ProductCard key={product.slug} product={product} delay={i * 80} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty state */}
                {totalCount === 0 && (
                  <p className="text-center text-muted-foreground py-20">
                    {searchQuery
                      ? `No products found for "${searchQuery}".`
                      : 'No products found in this category.'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
