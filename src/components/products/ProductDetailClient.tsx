'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft, ShoppingBag, Info, Clock, Check, FileText,
  ShieldCheck, FlaskConical, Truck, Lock, BadgeCheck, Snowflake, MapPin,
  Beaker, ChevronRight, Star,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AnimatedCard } from '@/components/AnimatedCard';
import ProductReviews from '@/components/products/ProductReviews';
import type { Product } from '@/types/product';
import type { Review } from '@/lib/reviews';
import { useCart } from '@/contexts/CartContext';
import { FREE_SHIPPING_THRESHOLD, getBundleDiscountPercent } from '@/lib/bundleDiscount';
import { resolveVariantImage } from '@/lib/mapWCProduct';
import { getDisplayReviewCount } from '@/lib/reviews';
import { trackGoogleAddToCart, trackGoogleViewItem } from '@/lib/googleTag';

interface Props {
  product: Product;
  related: Product[];
  reviews?: Review[];
}

export default function ProductDetailClient({ product, related, reviews = [] }: Props) {
  const { addItem } = useCart();
  const [selectedVariationId, setSelectedVariationId] = useState<number | undefined>(
    product.variations?.find((v) => v.inStock)?.id ?? product.variations?.[0]?.id,
  );
  const [selectedQuantity, setSelectedQuantity] = useState(2);
  const [justAdded, setJustAdded] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');
  const coaRef = useRef<HTMLDivElement | null>(null);

  // State resets on product change via the `key={product.slug}` prop in the page route,
  // which remounts this component (no reset effect needed). Next.js handles scroll restoration.

  const activeVariation = product.variations?.find((v) => v.id === selectedVariationId);

  const basePrice = activeVariation?.price ?? product.price;
  const singleOriginalPrice = activeVariation?.originalPrice ?? product.originalPrice;
  const saleEndsAt = activeVariation?.saleEndsAt ?? product.saleEndsAt;
  const salePercent = singleOriginalPrice && singleOriginalPrice > basePrice
    ? Math.round((1 - basePrice / singleOriginalPrice) * 100)
    : 0;

  const isInStock = activeVariation ? activeVariation.inStock : product.inStock;
  const isOutOfStock = !isInStock;

  const itemName = activeVariation ? `${product.name} (${activeVariation.size})` : product.name;
  const itemSlug = activeVariation ? `${product.slug}-${activeVariation.id}` : product.slug;
  const displayImage = resolveVariantImage(product.slug, activeVariation?.size) ?? product.img;

  // Product-type detection for compliant labels
  const slugLower = product.slug.toLowerCase();
  const nameLower = product.name.toLowerCase();
  const isBacWater = slugLower.includes('bac-water') || nameLower.includes('bacteriostatic') || nameLower.includes('bac water');
  const isPeptide = !isBacWater;

  const purityFromSpecs = product.specs.find((s) => s.label === 'Purity')?.value || '≥99%';
  const storageFromSpecs = product.specs.find((s) => s.label === 'Storage Conditions' || s.label === 'Storage')?.value;

  const variantLabel = isBacWater ? 'Select Volume' : 'Select Format';

  // Always-on 5-star rating with a deterministic count (single source of truth).
  const reviewCount = getDisplayReviewCount(product.slug);

  const badges = isBacWater
    ? [
        { icon: ShieldCheck, label: 'RUO Only' },
        { icon: Beaker, label: 'Laboratory Supply' },
        { icon: Truck, label: 'AU Dispatch' },
        { icon: Lock, label: 'Secure Checkout' },
        { icon: Snowflake, label: 'Storage Guidance' },
      ]
    : [
        { icon: ShieldCheck, label: 'RUO Only' },
        { icon: BadgeCheck, label: 'Batch Tested' },
        { icon: FlaskConical, label: 'HPLC Verified' },
        { icon: Truck, label: 'AU Dispatch' },
        { icon: Lock, label: 'Secure Checkout' },
      ];

  const snapshot = isBacWater
    ? [
        { label: 'Format', value: 'Bacteriostatic water (laboratory supply)' },
        { label: 'Storage', value: storageFromSpecs || 'Cool, dry, away from light' },
        { label: 'Documentation', value: 'Available where provided' },
        { label: 'Status', value: 'Research use only' },
      ]
    : [
        { label: 'Format', value: 'Lyophilised research material' },
        { label: 'Storage', value: storageFromSpecs || '2–8°C, sealed, away from light' },
        { label: 'Documentation', value: 'Batch documentation where available' },
        { label: 'Status', value: 'Research use only' },
      ];

  // Sale countdown. timeLeft defaults to '' so we never call setState synchronously
  // in the effect body — clearing happens inside the interval callback only.
  useEffect(() => {
    if (!saleEndsAt) return;
    const target = new Date(saleEndsAt).getTime();
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) { setTimeLeft(''); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(d > 0 ? `${d}d ${h}h ${m}m ${s}s` : `${h}h ${m}m ${s}s`);
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [saleEndsAt]);

  // ViewContent tracking — fire once per product view, not on every variation click.
  // Payload values are read inside the effect so changing variations doesn't re-fire
  // duplicate product-level view events (GA / TikTok / analytics API). Intentionally
  // keyed on product.slug only; other product fields are stable per slug.
  useEffect(() => {
    trackGoogleViewItem({
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      quantity: 1,
    });
    window.ttq?.track('ViewContent', {
      content_id: product.slug,
      content_name: product.name,
      content_type: 'product',
      value: product.price,
      currency: 'AUD',
    });
    void fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'ViewContent', productName: product.name, value: product.price, currency: 'AUD' }),
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once per product (slug); other fields are stable per slug
  }, [product.slug]);

  function trackAddToCart() {
    trackGoogleAddToCart({
      item_id: itemSlug,
      item_name: itemName,
      item_variant: activeVariation?.size,
      price: basePrice,
      quantity: selectedQuantity,
    });
    window.ttq?.track('AddToCart', {
      content_id: itemSlug,
      content_name: itemName,
      content_type: 'product',
      quantity: selectedQuantity,
      value: basePrice * selectedQuantity,
      currency: 'AUD',
    });
    void fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'AddToCart', productName: itemName, value: basePrice * selectedQuantity, currency: 'AUD' }),
    }).catch(() => {});
  }

  function handleAddToCart() {
    if (!isInStock) return;
    addItem(
      { slug: itemSlug, variationId: activeVariation?.id, name: itemName, img: displayImage, originalPrice: basePrice },
      selectedQuantity,
    );
    trackAddToCart();
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  }

  const scrollToCoa = () => {
    coaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Bundle tiers — full reference table (1/2/3/5/10). Discounts are driven by
  // getBundleDiscountPercent so display matches the charged checkout pricing.
  const bundleTiers = [1, 2, 3, 5, 10].map((qty) => ({
    qty,
    discount: getBundleDiscountPercent(qty),
    label: qty === 1 ? 'Single' : `Save ${getBundleDiscountPercent(qty)}%`,
    tag: qty === 3 ? 'POPULAR' : qty === 10 ? 'BEST VALUE' : '',
  }));
  // Max tier drives the "Save up to N%" copy.
  const maxBundlePercent = getBundleDiscountPercent(10);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 md:pt-28 pb-36 md:pb-20">
        <Button variant="ghost" size="sm" render={<Link href="/products" />} className="mb-5 text-muted-foreground -ml-2">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to catalogue
        </Button>

        {/* === Above the fold === */}
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Image panel */}
          <AnimatedCard className="lg:col-span-7 lg:flex lg:flex-col lg:h-full">
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-card to-muted border border-border/60 shadow-[0_30px_80px_-40px_hsl(var(--foreground)/0.3)] mb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayImage}
                alt={product.alt}
                loading="eager"
                className="w-full h-full object-cover animate-fade-in"
              />
              {!isBacWater && (
                <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-background/90 backdrop-blur px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase text-foreground border border-border/60 shadow-sm">
                  <BadgeCheck className="w-3.5 h-3.5 text-primary" /> Batch-Tested
                </div>
              )}
              {salePercent > 0 && (
                <div className="absolute top-4 right-4 inline-flex items-center rounded-full bg-destructive text-destructive-foreground px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] uppercase shadow-sm">
                  Save {salePercent}%
                </div>
              )}
              {isOutOfStock && (
                <div className="absolute bottom-4 left-4 inline-flex items-center rounded-full bg-foreground/80 text-background px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] uppercase shadow-sm">
                  Out of Stock
                </div>
              )}
            </div>

            {/* Desktop Material Snapshot */}
            <div className="hidden lg:block mt-6 rounded-2xl border border-border/60 bg-card/40 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Beaker className="w-4 h-4 text-primary" />
                <p className="text-[11px] tracking-[0.18em] uppercase font-semibold text-foreground">Material Snapshot</p>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                {snapshot.map((row) => (
                  <div key={row.label} className="text-sm">
                    <p className="text-[10px] tracking-[0.14em] uppercase text-muted-foreground mb-0.5">{row.label}</p>
                    <p className="text-foreground/90 leading-snug">{row.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Desktop RUO compliance card */}
            <div className="hidden lg:block lg:mt-auto mt-4 rounded-2xl border border-primary/25 bg-primary/[0.05] p-4">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-foreground tracking-wide uppercase mb-1">Research Use Only</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Supplied strictly for in-vitro laboratory research and analytical purposes only. Not for human or animal consumption.
                  </p>
                </div>
              </div>
            </div>
          </AnimatedCard>

          {/* Purchase panel — sticky on desktop */}
          <div className="lg:col-span-5">
            <AnimatedCard delay={80}>
              <div className="lg:sticky lg:top-24">
                <div className="rounded-2xl border border-border bg-card/70 backdrop-blur-sm shadow-[0_24px_60px_-30px_hsl(var(--foreground)/0.25)] p-5 sm:p-6">
                  <p className="text-[11px] tracking-[0.22em] uppercase text-primary font-semibold mb-2">Research Material</p>
                  <h1 className="font-display text-2xl sm:text-3xl md:text-[2rem] font-semibold text-foreground leading-tight mb-2">{product.name}</h1>

                  {/* Always-on 5-star rating row */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex gap-0.5" aria-label="5 out of 5 stars">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground">({reviewCount})</span>
                  </div>

                  {/* Badge strip */}
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {badges.map(({ icon: Icon, label }, i) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-2.5 py-1 text-[11px] font-medium text-foreground/85 animate-fade-in"
                        style={{ animationDelay: `${i * 60}ms` }}
                      >
                        <Icon className="w-3.5 h-3.5 text-primary" /> {label}
                      </span>
                    ))}
                  </div>

                  {/* Price */}
                  <div className="flex items-baseline gap-3 mb-1">
                    <p className="text-[2rem] font-bold text-foreground tabular-nums leading-none">
                      ${basePrice.toFixed(2)}
                    </p>
                    <span className="text-sm text-muted-foreground">AUD</span>
                    {salePercent > 0 && singleOriginalPrice && (
                      <>
                        <p className="text-base text-muted-foreground line-through tabular-nums">${singleOriginalPrice.toFixed(2)}</p>
                        <span className="text-[11px] font-semibold text-primary uppercase tracking-wide">{salePercent}% off</span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-4">Shipping & taxes calculated at checkout.</p>

                  {timeLeft && salePercent > 0 && (
                    <div className="flex items-center gap-2 mb-5 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/20">
                      <Clock className="w-4 h-4 text-destructive flex-shrink-0" />
                      <span className="text-sm font-medium text-destructive">Promotional pricing ends in {timeLeft}</span>
                    </div>
                  )}

                  {/* Variant selector */}
                  {product.variations && product.variations.length > 1 && (
                    <div className="mb-5">
                      <p className="text-[11px] font-semibold text-foreground mb-2 tracking-[0.14em] uppercase">{variantLabel}</p>
                      <div className="flex flex-wrap gap-2">
                        {product.variations.map((v) => (
                          <button
                            key={v.id}
                            onClick={() => setSelectedVariationId(v.id)}
                            disabled={!v.inStock}
                            className={`px-3.5 py-2 rounded-lg text-sm font-medium border-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                              v.id === selectedVariationId
                                ? 'border-primary bg-primary/10 text-foreground shadow-[0_4px_14px_-6px_hsl(var(--primary)/0.45)]'
                                : 'border-border bg-background/60 text-foreground/80 hover:border-primary/40'
                            }`}
                          >
                            {v.size}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bundle & Save */}
                  {isInStock && (
                    <div className="mb-5 rounded-2xl border-2 border-border bg-gradient-to-b from-card/80 to-background/60 p-4 shadow-[0_10px_40px_-20px_hsl(var(--primary)/0.35)]">
                      <div className="text-center mb-3">
                        <p className="font-display text-sm font-bold tracking-[0.22em] uppercase text-foreground">Bundle &amp; Save</p>
                        <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-primary mt-0.5">Stock up — Save up to {maxBundlePercent}%</p>
                      </div>
                      <div className="space-y-2.5">
                        {bundleTiers.map(({ qty, label, discount, tag }) => {
                          const bundlePrice = discount > 0 ? basePrice * (1 - discount / 100) : basePrice;
                          const total = bundlePrice * qty;
                          const original = basePrice * qty;
                          const isSelected = selectedQuantity === qty;
                          const freeShipping = total >= FREE_SHIPPING_THRESHOLD;
                          const isPopular = tag === 'POPULAR' || tag === 'BEST VALUE';
                          return (
                            <button
                              key={qty}
                              onClick={() => setSelectedQuantity(qty)}
                              className={`relative group w-full flex items-center justify-between gap-3 p-3 rounded-xl border-2 text-left transition-all duration-200 ${
                                isSelected
                                  ? 'border-primary bg-primary/[0.06] shadow-[0_8px_28px_-12px_hsl(var(--primary)/0.55)]'
                                  : 'border-border bg-background/50 hover:border-primary/50'
                              }`}
                            >
                              {isPopular && (
                                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl z-10">
                                  <div className="absolute -left-[42px] top-[12px] -rotate-45 bg-gradient-to-r from-primary to-primary/90 text-primary-foreground text-[8px] font-extrabold tracking-[0.12em] uppercase px-12 py-0.5 shadow-md">
                                    {tag}
                                  </div>
                                </div>
                              )}
                              <div className="flex items-center gap-3 min-w-0">
                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                                  isSelected ? 'border-primary bg-primary' : 'border-muted-foreground/40 group-hover:border-primary/60'
                                }`}>
                                  {isSelected && <Check className="w-3 h-3 text-primary-foreground" strokeWidth={3} />}
                                </div>
                                <div className={`flex flex-col items-center justify-center w-11 h-11 rounded-lg border-2 flex-shrink-0 ${
                                  isSelected ? 'border-primary bg-primary/15' : 'border-border bg-card/60'
                                }`}>
                                  <span className="font-display font-bold text-base leading-none text-foreground">{qty}</span>
                                  <span className="text-[8px] font-semibold tracking-wider uppercase text-muted-foreground mt-0.5">{qty === 1 ? 'Vial' : 'Vials'}</span>
                                </div>
                                <div className="min-w-0">
                                  <div className="font-bold text-foreground text-sm tracking-wide uppercase">{label}</div>
                                  <div className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                                    ${bundlePrice.toFixed(2)} / vial
                                    {freeShipping && (
                                      <span className="ml-2 inline-block text-[8.5px] font-bold tracking-wider uppercase text-primary border border-primary/50 rounded px-1.5 py-0.5 align-middle">
                                        Free Express
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex flex-col items-end flex-shrink-0">
                                <span className="font-sans font-bold text-foreground tabular-nums text-xl leading-none">${total.toFixed(2)}</span>
                                {discount > 0 && (
                                  <span className="text-[11px] text-muted-foreground line-through tabular-nums mt-1">${original.toFixed(2)}</span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* CTA */}
                  <Button
                    size="lg"
                    className={`w-full h-12 text-base font-semibold tracking-wide rounded-xl transition-all shadow-[0_8px_24px_-10px_hsl(var(--primary)/0.55)] hover:shadow-[0_12px_32px_-12px_hsl(var(--primary)/0.7)] ${justAdded ? 'bg-primary' : ''}`}
                    onClick={handleAddToCart}
                    disabled={isOutOfStock}
                  >
                    {justAdded ? (
                      <><Check className="w-5 h-5 mr-2 animate-scale-in" /> Added to cart</>
                    ) : isOutOfStock ? (
                      'Out of stock'
                    ) : (
                      <><ShoppingBag className="w-4 h-4 mr-2" /> Add to cart</>
                    )}
                  </Button>

                  {product.coa ? (
                    <a
                      href={product.coa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full mt-2.5 inline-flex items-center justify-center gap-2 h-10 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                    >
                      <FileText className="w-4 h-4" /> {isBacWater ? 'View Product Documentation' : 'View Batch Documentation'}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <button
                      onClick={scrollToCoa}
                      className="w-full mt-2.5 inline-flex items-center justify-center gap-2 h-10 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                    >
                      <FileText className="w-4 h-4" /> {isBacWater ? 'View Product Documentation' : 'View Batch Documentation'}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Trust row */}
                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] text-muted-foreground border-t border-border/60 pt-4">
                    <span className="inline-flex items-center gap-1.5"><Lock className="w-3 h-3 text-primary" />Secure checkout</span>
                    <span className="inline-flex items-center gap-1.5"><Truck className="w-3 h-3 text-primary" />Australia-wide dispatch</span>
                    <span className="inline-flex items-center gap-1.5"><BadgeCheck className="w-3 h-3 text-primary" />Research-use materials</span>
                    <span className="inline-flex items-center gap-1.5"><Snowflake className="w-3 h-3 text-primary" />Storage guidance</span>
                  </div>
                </div>

                {/* Mobile Snapshot */}
                <div className="lg:hidden mt-4 rounded-2xl border border-border/60 bg-card/40 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Beaker className="w-4 h-4 text-primary" />
                    <p className="text-[11px] tracking-[0.18em] uppercase font-semibold text-foreground">Material Snapshot</p>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    {snapshot.map((row) => (
                      <div key={row.label} className="text-sm">
                        <p className="text-[10px] tracking-[0.14em] uppercase text-muted-foreground mb-0.5">{row.label}</p>
                        <p className="text-foreground/90 leading-snug text-xs">{row.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mobile RUO compliance card */}
                <div className="lg:hidden mt-4 rounded-2xl border border-primary/25 bg-primary/[0.05] p-4">
                  <div className="flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-foreground tracking-wide uppercase mb-1">Research Use Only</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Supplied strictly for in-vitro laboratory research and analytical purposes only. Not for human or animal consumption.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </AnimatedCard>
          </div>
        </div>

        {/* === Product Information === */}
        <div className="mt-12 md:mt-16">
          <div className="mb-5">
            <p className="text-[11px] tracking-[0.22em] uppercase text-primary font-semibold mb-1">Details</p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-foreground">Product Information</h2>
          </div>
          <Accordion defaultValue={['overview']} className="rounded-2xl border border-border bg-card/50 divide-y divide-border/70 overflow-hidden">
            <AccordionItem value="overview" className="border-0 px-5">
              <AccordionTrigger className="text-sm font-semibold hover:no-underline py-4">
                <span className="flex items-center gap-2"><Info className="w-4 h-4 text-primary" />Overview</span>
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-5">
                {product.description || (isBacWater
                  ? `${product.name} is supplied as a laboratory-grade research consumable, sealed and packaged for analytical and reconstitution workflows in research environments.`
                  : `${product.name} is a lyophilised research peptide supplied as a sealed reference material for in-vitro laboratory study. Each lot is HPLC-verified and accompanied by batch documentation where available.`)}
              </AccordionContent>
            </AccordionItem>

            {product.specs.length > 0 && (
              <AccordionItem value="specs" className="border-0 px-5">
                <AccordionTrigger className="text-sm font-semibold hover:no-underline py-4">
                  <span className="flex items-center gap-2"><FlaskConical className="w-4 h-4 text-primary" />Technical Specifications</span>
                </AccordionTrigger>
                <AccordionContent className="pb-5">
                  <div className="rounded-lg border border-border/50 overflow-hidden">
                    <table className="w-full text-sm">
                      <tbody>
                        {product.specs.map((spec, i) => (
                          <tr key={spec.label} className={i % 2 === 0 ? 'bg-background/40' : ''}>
                            <td className="text-muted-foreground py-2.5 px-3 w-2/5 text-xs uppercase tracking-wide">{spec.label}</td>
                            <td className="text-foreground font-medium py-2.5 px-3">{spec.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            <AccordionItem value="storage" className="border-0 px-5">
              <AccordionTrigger className="text-sm font-semibold hover:no-underline py-4">
                <span className="flex items-center gap-2"><Snowflake className="w-4 h-4 text-primary" />Storage Guidance</span>
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-5">
                {isBacWater
                  ? 'Store sealed in a cool, dry place away from direct light. Refer to packaging for product-specific storage details.'
                  : 'Store sealed vials at 2–8°C, away from light and moisture. Refer to packaging and batch documentation for product-specific storage guidance.'}
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="shipping" className="border-0 px-5">
              <AccordionTrigger className="text-sm font-semibold hover:no-underline py-4">
                <span className="flex items-center gap-2"><Truck className="w-4 h-4 text-primary" />Shipping & Dispatch</span>
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-5">
                AusPost Express dispatch Australia-wide. Free shipping on orders over $200 AUD. Same-day dispatch on orders placed before 2pm AEST, Mon–Fri.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="ruo" className="border-0 px-5">
              <AccordionTrigger className="text-sm font-semibold hover:no-underline py-4">
                <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" />Research Use Notice</span>
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-5">
                <p className="mb-2">This material is supplied strictly for in-vitro laboratory research. It must not be:</p>
                <ul className="list-disc ml-5 space-y-1">
                  <li>Used in clinical trials involving humans or animals.</li>
                  <li>Administered to humans or animals in any investigation.</li>
                  <li>Supplied to another party for human or veterinary use.</li>
                </ul>
                <p className="text-xs mt-3">Not evaluated or approved by the TGA. Sale is restricted to qualified researchers and laboratory professionals.</p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* === Batch & Documentation === */}
        <div ref={coaRef} className="mt-14 md:mt-16 scroll-mt-28">
          <div className="mb-5">
            <p className="text-[11px] tracking-[0.22em] uppercase text-primary font-semibold mb-1">Documentation</p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-foreground">{isBacWater ? 'Product Documentation' : 'Batch & Documentation'}</h2>
          </div>
          <div className="rounded-2xl border border-border bg-card/50 p-5 sm:p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="rounded-lg bg-primary/10 border border-primary/20 p-2.5">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-foreground">{product.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Reference material — Australian dispatch</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div className="flex justify-between gap-3 py-2 border-b border-border/50">
                <span className="text-muted-foreground">{isBacWater ? 'Documentation status' : 'Batch status'}</span>
                <span className="text-foreground font-medium">Available where provided</span>
              </div>
              {isPeptide && (
                <>
                  <div className="flex justify-between gap-3 py-2 border-b border-border/50">
                    <span className="text-muted-foreground">Purity</span>
                    <span className="text-foreground font-medium">{purityFromSpecs}</span>
                  </div>
                  <div className="flex justify-between gap-3 py-2 border-b border-border/50">
                    <span className="text-muted-foreground">Testing method</span>
                    <span className="text-foreground font-medium">HPLC / MS</span>
                  </div>
                </>
              )}
              <div className="flex justify-between gap-3 py-2 border-b border-border/50">
                <span className="text-muted-foreground">Documentation</span>
                <span className="text-foreground font-medium">Per-lot, where available</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
              {isBacWater
                ? 'Product documentation is displayed where available. For documentation tied to your shipment, contact support with your order or product details.'
                : 'Batch documentation is displayed where available. For batch-specific documentation tied to your shipment, contact support with your order or product details.'}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              {product.coa && (
                <Button variant="outline" size="sm" render={<a href={product.coa} target="_blank" rel="noopener noreferrer" />}>
                  <FileText className="w-3.5 h-3.5 mr-1.5" /> View Certificate of Analysis
                </Button>
              )}
              <Button variant="outline" size="sm" render={<Link href="/lab-reports" />}>
                <FileText className="w-3.5 h-3.5 mr-1.5" /> Open Lab Reports
              </Button>
              <Button variant="ghost" size="sm" render={<Link href="/contact" />}>
                Contact support
              </Button>
            </div>
          </div>
        </div>

        {/* === Related materials === */}
        {related.length > 0 && (
          <div className="mt-16 md:mt-20">
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-[11px] tracking-[0.22em] uppercase text-primary font-semibold mb-1">Continue browsing</p>
                <h3 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
                  {isBacWater ? 'Commonly viewed laboratory supplies' : 'Other materials in this category'}
                </h3>
              </div>
              <Button variant="ghost" size="sm" render={<Link href="/products" />} className="hidden sm:inline-flex">
                View catalogue →
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {related.map((p) => (
                <Link
                  key={p.slug}
                  href={`/product/${p.slug}`}
                  className="text-left group rounded-2xl border border-border/60 bg-card/40 p-3 hover:border-primary/40 hover:-translate-y-1 hover:shadow-[0_22px_50px_-28px_hsl(var(--foreground)/0.3)] transition-all duration-300"
                >
                  <div className="aspect-square rounded-xl overflow-hidden bg-muted mb-3 relative">
                    <Image
                      src={p.img}
                      alt={p.alt}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      loading="eager"
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <h4 className="font-medium text-foreground text-sm mb-1 line-clamp-2">{p.name}</h4>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    From ${p.price.toFixed(2)} AUD
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* === Customer Reviews === */}
        <div className="mt-16 md:mt-20">
          <div className="mb-5">
            <p className="text-[11px] tracking-[0.22em] uppercase text-primary font-semibold mb-1">Reviews</p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-foreground">Customer Reviews</h2>
          </div>
          <ProductReviews reviews={reviews} productName={product.name} displayCount={reviewCount} />
        </div>

        {/* === Final CTA panel === */}
        <div className="mt-16 md:mt-20 rounded-3xl border border-white/10 bg-[#0f1a14] p-8 md:p-12 text-center overflow-hidden relative">
          <div
            className="absolute inset-0 pointer-events-none opacity-80"
            style={{
              background:
                'radial-gradient(ellipse 60% 50% at 20% 40%, hsl(var(--primary) / 0.22), transparent 70%), radial-gradient(ellipse 50% 45% at 85% 70%, hsl(var(--primary) / 0.18), transparent 70%)',
            }}
          />
          <div className="absolute inset-0 pointer-events-none opacity-[0.06] mix-blend-overlay" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)', backgroundSize: '3px 3px' }} />
          <div className="relative">
            <p className="text-[11px] tracking-[0.22em] uppercase text-primary/90 font-semibold mb-2">Explore the catalogue</p>
            <h3 className="font-display text-2xl md:text-3xl font-semibold text-white mb-3">Continue Browsing Research Materials</h3>
            <p className="text-sm md:text-base text-white/70 max-w-xl mx-auto mb-6">
              Explore research materials and laboratory supplies, dispatched from Australia.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" render={<Link href="/products" />} className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_12px_32px_-12px_hsl(var(--primary)/0.7)]">
                View Catalogue
              </Button>
              <Button size="lg" variant="outline" render={<Link href="/contact" />} className="rounded-xl border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white">
                Contact Support
              </Button>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] tracking-[0.14em] uppercase text-white/55">
              <span className="inline-flex items-center gap-1.5"><MapPin className="w-3 h-3 text-primary" />Australia-wide dispatch</span>
              <span className="inline-flex items-center gap-1.5"><Lock className="w-3 h-3 text-primary" />Secure checkout</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-3 h-3 text-primary" />RUO only</span>
            </div>
          </div>
        </div>
      </div>

      <Footer />

      {/* === Sticky mobile Add-to-Cart bar === */}
      {isInStock && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-xl border-t border-border px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+0.65rem)] shadow-[0_-12px_36px_-12px_rgba(0,0,0,0.22)]">
          <div className="flex items-center gap-3">
            <div className="flex flex-col min-w-0 flex-shrink">
              <span className="text-[9px] tracking-[0.18em] uppercase text-primary font-semibold">RUO Only</span>
              <span className="text-[11px] text-muted-foreground truncate max-w-[36vw] leading-tight">{product.name}</span>
              <span className="text-base font-bold text-foreground tabular-nums leading-none mt-0.5">
                ${(basePrice * selectedQuantity * (1 - getBundleDiscountPercent(selectedQuantity) / 100)).toFixed(2)}
                <span className="text-[10px] font-normal text-muted-foreground ml-1">· {selectedQuantity}x</span>
              </span>
            </div>
            <Button
              className="flex-1 h-12 font-semibold tracking-wide rounded-xl shadow-[0_8px_20px_-10px_hsl(var(--primary)/0.55)]"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
            >
              {justAdded ? <Check className="w-4 h-4 mr-2 animate-scale-in" /> : <ShoppingBag className="w-4 h-4 mr-2" />}
              {justAdded ? 'Added' : 'Add to cart'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
