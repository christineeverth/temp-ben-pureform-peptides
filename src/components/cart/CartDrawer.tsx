'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  Tag,
  Lock,
  Truck,
  FlaskConical,
  ArrowRight,
  PackageCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useCart } from '@/contexts/CartContext';
import { applyBundleDiscount, FREE_SHIPPING_THRESHOLD, getBundleDiscountPercent } from '@/lib/bundleDiscount';
import { trackGoogleAddToCart } from '@/lib/googleTag';

const CURRENCY = 'AUD';

interface Suggestion {
  slug: string;
  name: string;
  price: number;
  img: string;
  dosage?: string;
}

export default function CartDrawer() {
  const router = useRouter();
  const {
    items,
    isOpen,
    closeCart,
    addItem,
    removeItem,
    setQty,
    totalUnits,
    totalPrice,
    discountCode,
    setDiscountCode,
  } = useCart();

  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const subtotal = totalPrice;
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const qualifiesFreeShipping = remaining === 0 && subtotal > 0;

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && closeCart();
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, closeCart]);

  // Lock body scroll when open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Pre-fetch suggestions whenever cart items change.
  useEffect(() => {
    if (items.length === 0) { setSuggestions([]); return; }
    const exclude = items.map((i) => i.slug).join(',');
    fetch(`/api/suggestions?exclude=${exclude}`)
      .then((r) => r.json())
      .then((d: { suggestions?: Suggestion[]; suggestion?: Suggestion | null }) =>
        setSuggestions(d.suggestions ?? (d.suggestion ? [d.suggestion] : [])))
      .catch(() => setSuggestions([]));
  }, [items]);

  function handleAddSuggestion(s: Suggestion) {
    addItem({ slug: s.slug, name: s.name, originalPrice: s.price, img: s.img });
    trackGoogleAddToCart({ item_id: s.slug, item_name: s.name, price: s.price, quantity: 1 });
    setSuggestions((prev) => prev.filter((x) => x.slug !== s.slug));
  }

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-foreground/50 backdrop-blur-sm animate-fade-in"
        onClick={closeCart}
        aria-hidden
      />

      {/* Drawer panel */}
      <div
        className="fixed right-0 top-0 bottom-0 z-50 w-full sm:max-w-md bg-background flex flex-col h-full shadow-2xl motion-reduce:[&_*]:!animate-none"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
      >
        {/* Header */}
        <div className="flex-shrink-0 px-5 sm:px-6 pt-5 pb-4 border-b border-border/60 bg-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <ShoppingBag className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold leading-tight text-foreground">Your cart</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {totalUnits === 0
                    ? 'No items yet'
                    : `${totalUnits} item${totalUnits !== 1 ? 's' : ''} · ${CURRENCY} ${subtotal.toFixed(2)}`}
                </p>
              </div>
            </div>
            <button
              onClick={closeCart}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex-shrink-0"
              aria-label="Close cart"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-col flex-1 min-h-0 bg-background">
          {items.length === 0 ? (
            /* ============ EMPTY STATE ============ */
            <div className="flex-1 flex items-center justify-center px-6 py-10 animate-fade-in">
              <div className="text-center max-w-xs">
                <div className="relative mx-auto mb-5 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <ShoppingBag className="h-7 w-7 text-primary" />
                  <span className="absolute inset-0 rounded-full ring-1 ring-primary/20" />
                </div>
                <p className="font-display text-lg font-semibold text-foreground mb-1.5">Your cart is empty</p>
                <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
                  Browse the research catalogue to add laboratory materials.
                </p>
                <div className="space-y-2">
                  <Button
                    onClick={() => {
                      closeCart();
                      router.push('/products');
                    }}
                    className="w-full"
                  >
                    View Catalogue
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={closeCart}
                    className="w-full text-muted-foreground"
                  >
                    Continue Browsing
                  </Button>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />RUO Supply</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />Per-Lot COA</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />Secure Checkout</span>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* ============ ITEMS LIST ============ */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-4">
                <ul className="divide-y divide-border/60">
                  {items.map((item) => {
                    const unitPrice = item.originalPrice;
                    const bundledPrice = applyBundleDiscount(unitPrice, item.qty);
                    const bundlePct = getBundleDiscountPercent(item.qty);

                    return (
                      <li
                        key={item.slug}
                        className="py-4 first:pt-0 last:pb-0 flex gap-3.5 group animate-fade-in"
                      >
                        <div className="relative w-[68px] h-[68px] flex-shrink-0">
                          <div className="w-full h-full bg-muted/60 border border-border/60 rounded-lg overflow-hidden">
                            {item.img && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.img}
                                alt={item.name}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                loading="lazy"
                              />
                            )}
                          </div>
                          <span className="absolute -top-1.5 -right-1.5 bg-foreground/85 text-white text-[10px] font-semibold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow-sm">
                            {item.qty}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-medium text-sm text-foreground leading-tight line-clamp-2">
                                {item.name}
                              </h4>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                <span className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                  <FlaskConical className="h-2.5 w-2.5" /> RUO supply
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.slug)}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-colors flex-shrink-0"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-2">
                            {/* Quantity controls */}
                            <div className="inline-flex items-center rounded-md border border-border/80 bg-white">
                              <button
                                type="button"
                                onClick={() => setQty(item.slug, item.qty - 1)}
                                className="h-7 w-7 flex items-center justify-center text-foreground hover:bg-muted active:scale-95 transition-all rounded-l-md"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-8 text-center text-sm font-semibold tabular-nums">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => setQty(item.slug, item.qty + 1)}
                                className="h-7 w-7 flex items-center justify-center text-foreground hover:bg-muted active:scale-95 transition-all rounded-r-md"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <div className="text-right">
                              <div className="flex items-center gap-1.5 justify-end">
                                {bundlePct > 0 && (
                                  <span className="text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                                    −{bundlePct}%
                                  </span>
                                )}
                                <p className="font-semibold text-sm text-foreground tabular-nums">
                                  {CURRENCY} {(bundledPrice * item.qty).toFixed(2)}
                                </p>
                              </div>
                              {item.qty > 1 && (
                                <p className="text-[10px] text-muted-foreground tabular-nums mt-0.5">
                                  {CURRENCY} {bundledPrice.toFixed(2)} ea
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Others also purchased */}
                {suggestions.length > 0 ? (
                  <div className="mt-5 rounded-xl border border-border/60 bg-white p-3.5 animate-fade-in">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Sparkles className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground leading-tight">
                            Others also purchased
                          </p>
                          <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                            Add essentials before checkout.
                          </p>
                        </div>
                      </div>
                      <span className="flex-shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                        <Truck className="h-2.5 w-2.5" /> Free ship at A${FREE_SHIPPING_THRESHOLD}
                      </span>
                    </div>
                    <ul className="space-y-2">
                      {suggestions.map((s) => {
                        // Size chip: prefer the dosage resolved by the API (covers
                        // variable products like Retatrutide), else parse the name.
                        const sizeChip = s.dosage ?? s.name.match(/(\d+\s?(?:mg|ml|mcg))/i)?.[1];
                        return (
                        <li key={s.slug} className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg overflow-hidden bg-muted/60 border border-border/60 shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={s.img}
                              alt={s.name}
                              width={44}
                              height={44}
                              loading="eager"
                              className="w-full h-full object-cover"
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate leading-tight">{s.name}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {sizeChip && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-foreground/80">{sizeChip}</span>
                              )}
                              <span className="text-xs text-muted-foreground tabular-nums">{CURRENCY} {s.price.toFixed(2)}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddSuggestion(s)}
                            className="shrink-0 h-8 px-3 rounded-lg border border-border bg-background text-xs font-semibold text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all inline-flex items-center gap-1"
                          >
                            <Plus className="h-3 w-3" /> Add
                          </button>
                        </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}

                {/* Compact trust mini-card */}
                <div className="mt-5 rounded-lg border border-border/60 bg-white p-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { icon: Lock, label: 'Secure checkout' },
                      { icon: Truck, label: 'Tracked dispatch' },
                      { icon: PackageCheck, label: 'Packed securely' },
                    ].map(({ icon: Icon, label }) => (
                      <div key={label} className="flex flex-col items-center gap-1">
                        <Icon className="h-3.5 w-3.5 text-primary" />
                        <span className="text-[10px] text-muted-foreground leading-tight">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* ============ STICKY FOOTER ============ */}
              <div className="flex-shrink-0 border-t border-border/60 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85 px-5 sm:px-6 py-4 space-y-3">
                {/* Free shipping bar */}
                {qualifiesFreeShipping ? (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-primary animate-fade-in">
                    <Truck className="h-3 w-3" /> Free shipping unlocked
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>
                        Add{' '}
                        <span className="font-semibold text-foreground tabular-nums">
                          {CURRENCY} {remaining.toFixed(2)}
                        </span>{' '}
                        for free shipping
                      </span>
                      <span className="tabular-nums opacity-70">A${FREE_SHIPPING_THRESHOLD}</span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-border/70 overflow-hidden">
                      <div
                        className="h-full bg-primary/70 rounded-full transition-[width] duration-500 ease-out"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Discount code */}
                <div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                      <Input
                        ref={inputRef}
                        placeholder="Discount code"
                        value={discountCode}
                        onChange={(e) => setDiscountCode(e.target.value)}
                        className="pl-9 h-10 bg-white"
                      />
                    </div>
                    <Button variant="outline" className="h-10 px-4">
                      Apply
                    </Button>
                  </div>
                </div>

                <Separator className="bg-border/60" />

                {/* Order summary */}
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span className="text-foreground tabular-nums">
                      {CURRENCY} {subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Shipping</span>
                    <span className="text-foreground tabular-nums text-xs">
                      {qualifiesFreeShipping ? 'Free' : 'Calculated at checkout'}
                    </span>
                  </div>
                </div>

                <div className="flex items-end justify-between pt-1">
                  <span className="text-sm font-medium text-muted-foreground">Total</span>
                  <div className="text-right">
                    <span className="text-xl font-bold text-foreground tabular-nums">
                      {CURRENCY} {subtotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Checkout CTA */}
                <Button
                  onClick={closeCart}
                  className="w-full h-12 text-sm font-semibold tracking-wide group transition-all duration-300 hover:shadow-lg disabled:opacity-60"
                  size="lg"
                  disabled={items.length === 0}
                  render={<Link href="/checkout" />}
                >
                  <span className="flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    Proceed to Secure Checkout
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </Button>

                <button
                  type="button"
                  onClick={closeCart}
                  className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
                >
                  Continue Shopping
                </button>

                {/* Trust microcopy */}
                <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Lock className="h-2.5 w-2.5 text-primary" /> Encrypted checkout</span>
                  <span className="opacity-40">·</span>
                  <span className="inline-flex items-center gap-1"><Truck className="h-2.5 w-2.5 text-primary" /> AusPost Express</span>
                  <span className="opacity-40">·</span>
                  <span className="inline-flex items-center gap-1"><FlaskConical className="h-2.5 w-2.5 text-primary" /> RUO supply</span>
                </div>
                <p className="text-center text-[10px] text-muted-foreground/80 leading-relaxed">
                  Research-use only · Not for human or animal consumption
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
