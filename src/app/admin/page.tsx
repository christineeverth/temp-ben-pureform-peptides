import { redirect } from 'next/navigation';
import { isAdminAuthed } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';
import AdminShell from './AdminShell';

export const dynamic = 'force-dynamic';

export interface WCOrder {
  id: number;
  number: string;
  status: string;
  date_created: string;
  total: string;
  billing: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    address_1: string;
    city: string;
    state: string;
    postcode: string;
  };
  line_items: Array<{ name: string; quantity: number; total: string }>;
  meta_data: Array<{ key: string; value: string }>;
  coupon_lines: Array<{ code: string }>;
  payment_method_title: string;
}

export interface WCProduct {
  id: number;
  name: string;
  stock_quantity: number | null;
  manage_stock: boolean;
  stock_status: 'instock' | 'outofstock' | 'onbackorder';
  sale_price: string;
  regular_price: string;
  on_sale: boolean;
  date_on_sale_to: string | null;
  type: 'simple' | 'variable';
  variations: number[];
  stock_variations?: WCProductVariation[];
}

export interface WCProductVariation {
  id: number;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  date_on_sale_to: string | null;
  stock_quantity: number | null;
  manage_stock: boolean;
  stock_status: 'instock' | 'outofstock' | 'onbackorder';
  attributes: Array<{ name: string; option: string }>;
}

export interface WCCoupon {
  id: number;
  code: string;
  discount_type: 'percent' | 'fixed_cart' | 'fixed_product';
  amount: string;
  date_expires: string | null;
  usage_count: number;
  usage_limit: number | null;
  email_restrictions: string[];
}

export default async function AdminPage() {
  const authed = await isAdminAuthed();
  if (!authed) {
    redirect('/admin/login');
  }

  const [ordersRes, productsRes, couponsRes] = await Promise.all([
    api.get('orders', { per_page: 50 }),
    api.get('products', { per_page: 100, status: 'publish' }),
    api.get('coupons', { per_page: 100 }),
  ]);

  const orders = ordersRes.data as WCOrder[];
  const rawProducts = productsRes.data as WCProduct[];
  const products = await Promise.all(
    rawProducts.map(async (product) => {
      if (product.type !== 'variable' || product.variations.length === 0) {
        return product;
      }

      try {
        const { data } = await api.get(`products/${product.id}/variations`, {
          per_page: 100,
          orderby: 'menu_order',
          order: 'asc',
        });
        return { ...product, stock_variations: data as WCProductVariation[] };
      } catch {
        return { ...product, stock_variations: [] };
      }
    }),
  );
  const coupons = couponsRes.data as WCCoupon[];

  return <AdminShell orders={orders} products={products} coupons={coupons} />;
}
