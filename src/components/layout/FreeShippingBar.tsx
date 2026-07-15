'use client';

import { Progress } from '@/components/ui/progress';
import { Truck } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { FREE_SHIPPING_THRESHOLD } from '@/lib/bundleDiscount';

interface FreeShippingBarProps {
  /** Optional override; defaults to the live cart total. */
  subtotal?: number;
}

export const FreeShippingBar = ({ subtotal }: FreeShippingBarProps) => {
  const { totalPrice } = useCart();
  const amount = subtotal ?? totalPrice;
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - amount);
  const progress = Math.min(100, (amount / FREE_SHIPPING_THRESHOLD) * 100);
  const qualified = remaining === 0;

  return (
    <div className="space-y-2">
      <p className="text-sm text-center text-muted-foreground">
        {qualified ? (
          <span className="text-primary font-semibold flex items-center justify-center gap-1.5">
            <Truck className="h-4 w-4" />
            You&apos;ve unlocked free shipping!
          </span>
        ) : (
          <>
            Add <span className="font-semibold text-primary">${remaining.toFixed(2)}</span> to cart and get free shipping!
          </>
        )}
      </p>
      <Progress value={progress} className="h-2 bg-muted" />
    </div>
  );
};

export default FreeShippingBar;
