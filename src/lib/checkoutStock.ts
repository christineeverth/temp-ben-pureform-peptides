import api from '@/lib/woocommerce';

export interface StockLike {
  stock_status?: 'instock' | 'outofstock' | 'onbackorder';
  backorders?: 'no' | 'notify' | 'yes';
  manage_stock?: boolean;
  stock_quantity?: number | null;
}

export interface CheckoutStockItem {
  slug: string;
  variationId?: number;
  name?: string;
  qty: number;
}

export class CheckoutStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CheckoutStockError';
  }
}

export function isPurchasableStock(stock: StockLike, qty: number): boolean {
  if (stock.stock_status !== 'instock') return false;
  if (typeof stock.stock_quantity === 'number' && stock.stock_quantity < qty) {
    return false;
  }
  return true;
}

export function getStockBlockReason(name: string, stock: StockLike, qty: number): string {
  if (stock.stock_status !== 'instock') {
    return `${name} is out of stock.`;
  }
  if (typeof stock.stock_quantity === 'number' && stock.stock_quantity < qty) {
    return `Only ${stock.stock_quantity} ${name} left in stock.`;
  }
  return `${name} is not available.`;
}

export async function assertCheckoutItemsPurchasable(items: CheckoutStockItem[]): Promise<void> {
  for (const item of items) {
    let slug = item.slug;
    const suffixMatch = slug.match(/^(.+)-(\d+)$/);
    const variationId = item.variationId ?? (suffixMatch ? Number.parseInt(suffixMatch[2], 10) : undefined);
    if (suffixMatch) slug = suffixMatch[1];

    const { data: products } = await api.get('products', { slug, per_page: 1, status: 'any' });
    const product = (products as Array<StockLike & { id: number; name?: string }>)[0];
    if (!product) {
      throw new Error(`Product not found: ${item.name || item.slug}`);
    }

    const stock = variationId
      ? ((await api.get(`products/${product.id}/variations/${variationId}`)).data as StockLike & { name?: string })
      : product;
    const name = item.name || product.name || item.slug;

    if (!isPurchasableStock(stock, item.qty)) {
      throw new CheckoutStockError(getStockBlockReason(name, stock, item.qty));
    }
  }
}
