export interface ProductVariation {
  id: number;
  size: string;
  price: number;
  originalPrice?: number;
  saleEndsAt?: string;
  inStock: boolean;
}

export interface Product {
  slug: string;
  name: string;
  shortName: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  reviews: number;
  img: string;
  alt: string;
  /** Hover image (COA or second gallery image uploaded in WP Admin) */
  coa?: string;
  inStock: boolean;
  hasOptions?: boolean;
  specs: { label: string; value: string }[];
  description: string;
  researchNote: string;
  /**
   * Dynamic category slugs from WooCommerce Admin.
   * Adding/removing categories in WC Admin updates this automatically — no code changes needed.
   */
  categories: string[];
  /** ISO date string from WC date_on_sale_to — used for countdown timer */
  saleEndsAt?: string;
  /** For variable products — size/price options fetched from WC variations */
  variations?: ProductVariation[];
}
