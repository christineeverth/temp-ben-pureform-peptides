'use client';

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { getBundleDiscountPercent, getBundleMultiplier } from '@/lib/bundleDiscount';

export interface CartItem {
  slug: string;
  /** WooCommerce variation ID — set for variable products (e.g. different sizes). */
  variationId?: number;
  name: string;
  img: string;
  originalPrice: number;  // single-unit base price, never discounted
  qty: number;            // total units in cart
}

/** Discount fraction (e.g. 0.10 for 10% off) for a given unit count. */
export function bundleDiscount(qty: number): number {
  return getBundleDiscountPercent(qty) / 100;
}

/** Effective per-unit price after applying bundle discount. */
export function effectiveUnitPrice(item: CartItem): number {
  return item.originalPrice * getBundleMultiplier(item.qty);
}

/** Human-readable discount label, or undefined if no discount. */
export function discountLabel(qty: number): string | undefined {
  const pct = getBundleDiscountPercent(qty);
  return pct > 0 ? `-${pct}%` : undefined;
}

interface CartContextValue {
  items: CartItem[];
  hydrated: boolean;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, 'qty'>, addQty?: number) => void;
  removeItem: (slug: string) => void;
  setQty: (slug: string, qty: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalUnits: number;
  totalPrice: number;
  discountCode: string;
  setDiscountCode: (code: string) => void;
}

const STORAGE_KEY = 'pureform_cart';

function loadCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    // Migrate old cart format (had price, bundleQty, discountLabel)
    const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;
    return parsed.map((item) => ({
      slug: String(item.slug ?? ''),
      variationId: item.variationId != null ? Number(item.variationId) : undefined,
      name: String(item.name ?? ''),
      img: String(item.img ?? ''),
      originalPrice: Number(item.originalPrice ?? item.price ?? 0),
      qty: Number(item.qty ?? 1) * Number(item.bundleQty ?? 1),
    }));
  } catch {
    return [];
  }
}

function saveCart(items: CartItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [discountCode, setDiscountCode] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setItems(loadCart());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveCart(items);
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((newItem: Omit<CartItem, 'qty'>, addQty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.slug === newItem.slug);
      if (existing) {
        return prev.map((i) =>
          i.slug === newItem.slug ? { ...i, qty: i.qty + addQty } : i,
        );
      }
      return [...prev, { ...newItem, qty: addQty }];
    });
  }, []);

  const removeItem = useCallback((slug: string) => {
    setItems((prev) => prev.filter((i) => i.slug !== slug));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const setQty = useCallback((slug: string, qty: number) => {
    if (qty < 1) {
      setItems((prev) => prev.filter((i) => i.slug !== slug));
    } else {
      setItems((prev) => prev.map((i) => (i.slug === slug ? { ...i, qty } : i)));
    }
  }, []);

  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
  const totalUnits = totalItems;
  const totalPrice = items.reduce(
    (sum, i) => sum + effectiveUnitPrice(i) * i.qty,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        items,
        hydrated,
        isOpen,
        openCart,
        closeCart,
        addItem,
        removeItem,
        setQty,
        clearCart,
        totalItems,
        totalUnits,
        totalPrice,
        discountCode,
        setDiscountCode,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
