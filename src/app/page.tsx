import api from '@/lib/woocommerce';
import { isStorefrontVisibleProduct, mapWCProduct } from '@/lib/mapWCProduct';
import { getAllReviews } from '@/lib/reviews';
import type { Product } from '@/types/product';
import type { WCProduct } from '@/types/woocommerce';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Hero, { type HeroProductInfo } from '@/components/home/Hero';
import TrustBanner from '@/components/home/TrustBanner';
import CategoryShowcase from '@/components/home/CategoryShowcase';
import ProductsSection from '@/components/home/ProductsSection';
import AboutSection from '@/components/home/AboutSection';
import ReviewsCarousel, { type CarouselReview } from '@/components/home/ReviewsCarousel';
import FinalCTA from '@/components/home/FinalCTA';

export const revalidate = 60;

export default async function Page() {
  let allProducts: Product[] = [];

  // Products — featured set for ProductsSection (storefront-visible, in-stock first).
  try {
    const { data } = await api.get('products', {
      per_page: 100,
      orderby: 'menu_order',
      order: 'asc',
      status: 'publish',
    });
    allProducts = (data as WCProduct[])
      .filter((p) => isStorefrontVisibleProduct(p))
      .map((p) => mapWCProduct(p));
  } catch {
    // WC not configured yet — render empty catalogue
  }

  // Featured products: in-stock first, capped at 6 for the section grid.
  const featured = [...allProducts.filter((p) => p.inStock), ...allProducts.filter((p) => !p.inStock)].slice(0, 6);

  // Live commerce data for the Hero vial carousel — keyed by slug so prices/names
  // never drift from WooCommerce. Hero hides the price line for any slug not found.
  const heroPriceMap = new Map<string, HeroProductInfo>(
    allProducts.map((p) => [p.slug, { name: p.name, price: p.price }]),
  );

  // Reviews carousel — flatten all static reviews, resolve product display names.
  const slugToName = new Map(allProducts.map((p) => [p.slug, p.name]));
  const carouselReviews: CarouselReview[] = getAllReviews().map(({ slug, review }) => ({
    author: review.author,
    rating: review.rating,
    text: review.text,
    product: slugToName.get(slug) ?? slug,
  }));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main">
        <Hero priceMap={heroPriceMap} />
        <TrustBanner />
        <CategoryShowcase />
        <ProductsSection products={featured} />
        <AboutSection />
        <ReviewsCarousel reviews={carouselReviews} />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
