import reviewsData from '@/data/reviews.json';

export interface Review {
  author: string;
  rating: number;
  text: string;
  date: string;
}

const DATA = reviewsData as Record<string, Review[]>;

/** All reviews for a product slug (empty array if none). */
export function getProductReviews(slug: string): Review[] {
  return DATA[slug] ?? [];
}

/**
 * Deterministic display review count for a product slug, in the inclusive
 * range [5, 30]. Derived from a stable hash of the slug — NO Math.random, so
 * server and client always agree (hydration-safe). This is the single source
 * of truth for the "(N)" shown next to the always-5-star rating across the
 * catalogue, product cards, and the product detail page.
 */
export function getDisplayReviewCount(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    // Rolling 32-bit hash, deterministic per slug.
    hash = (hash * 31 + slug.charCodeAt(i)) | 0;
  }
  const span = 30 - 5 + 1; // 26 possible values: 5..30 inclusive
  return 5 + (Math.abs(hash) % span);
}

/** Flatten every review with its product slug (for carousels / aggregate views). */
export function getAllReviews(): { slug: string; review: Review }[] {
  const all: { slug: string; review: Review }[] = [];
  for (const slug of Object.keys(DATA)) {
    for (const review of DATA[slug]) {
      all.push({ slug, review });
    }
  }
  return all;
}
