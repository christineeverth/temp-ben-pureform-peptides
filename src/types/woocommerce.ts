export interface WCImage {
  id: number;
  src: string;
  alt: string;
}

export interface WCAttribute {
  id: number;
  name: string;
  position: number;
  visible: boolean;
  variation: boolean;
  options: string[];
}

export interface WCProductCategory {
  id: number;
  name: string;
  slug: string;
}

export interface WCCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  count: number;
  parent: number;
}

export interface WCVariation {
  id: number;
  price: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  date_on_sale_to: string | null;
  stock_status: 'instock' | 'outofstock' | 'onbackorder';
  attributes: Array<{ name: string; option: string }>;
}

export interface WCProduct {
  type: string;
  id: number;
  name: string;
  slug: string;
  status?: string;
  sku: string;
  catalog_visibility?: 'visible' | 'catalog' | 'search' | 'hidden';
  description: string;
  short_description: string;
  price: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  date_on_sale_to: string | null;
  stock_status: 'instock' | 'outofstock' | 'onbackorder';
  stock_quantity: number | null;
  images: WCImage[];
  average_rating: string;
  rating_count: number;
  attributes: WCAttribute[];
  purchase_note: string;
  categories: WCProductCategory[];
}

export interface WCCoupon {
  id: number;
  code: string;
  discount_type: 'percent' | 'fixed_cart' | 'fixed_product';
  amount: string;
  minimum_amount: string;
  maximum_amount: string;
  date_expires: string | null;
  usage_limit: number | null;
  usage_count: number;
}

export interface WCOrder {
  id: number;
  number: string;
  status: string;
}

export interface WCAddress {
  first_name: string;
  last_name: string;
  address_1: string;
  address_2: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  email?: string;
  phone?: string;
}

export interface WCOrderLineItem {
  product_id: number;
  quantity: number;
}

export interface WCOrderPayload {
  payment_method: string;
  payment_method_title: string;
  set_paid: boolean;
  status: 'processing';
  billing: WCAddress;
  shipping: WCAddress;
  line_items: WCOrderLineItem[];
  coupon_lines: Array<{ code: string }>;
  meta_data: Array<{ key: string; value: string }>;
}
