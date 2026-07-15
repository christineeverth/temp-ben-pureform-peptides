'use client';

import { useRouter } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import type { Product } from '@/types/product';
import { trackGoogleAddToCart } from '@/lib/googleTag';

interface Props {
  product: Product;
}

export default function ProductCardActions({ product }: Props) {
  const { addItem } = useCart();
  const router = useRouter();

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (product.hasOptions) {
      router.push(`/product/${product.slug}`);
      return;
    }
    addItem({
      slug: product.slug,
      name: product.name,
      img: product.img,
      originalPrice: product.price,
    });
    trackGoogleAddToCart({
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      quantity: 1,
    });
  }

  function handleBuyNow(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (product.hasOptions) {
      router.push(`/product/${product.slug}`);
      return;
    }
    addItem({
      slug: product.slug,
      name: product.name,
      img: product.img,
      originalPrice: product.price,
    });
    trackGoogleAddToCart({
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      quantity: 1,
    });
    router.push('/checkout');
  }

  if (!product.inStock) {
    return (
      <div className="flex gap-2">
        <span className="flex-1 inline-flex items-center justify-center h-9 rounded-md px-2 text-xs font-medium border border-input bg-background opacity-50 cursor-not-allowed sm:px-3 sm:text-sm">
          Sold Out
        </span>
        <span className="flex-1 inline-flex items-center justify-center h-9 rounded-md px-2 text-xs font-medium bg-primary text-primary-foreground opacity-50 cursor-not-allowed sm:px-3 sm:text-sm">
          Sold Out
        </span>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={handleAddToCart}
        className="flex-1 inline-flex items-center justify-center h-9 rounded-md px-2 text-xs font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground active:scale-[0.97] transition-all sm:px-3 sm:text-sm"
      >
        {product.hasOptions ? 'Choose options' : 'Add to Cart'}
      </button>
      <button
        onClick={handleBuyNow}
        className="flex-1 inline-flex items-center justify-center h-9 rounded-md px-2 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.97] transition-all sm:px-3 sm:text-sm"
      >
        {product.hasOptions ? 'Choose options' : 'Buy Now'}
      </button>
    </div>
  );
}
