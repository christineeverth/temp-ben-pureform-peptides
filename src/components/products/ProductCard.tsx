'use client';

import Link from 'next/link';
import { Star } from 'lucide-react';
import { useRef, useState, useEffect } from 'react';
import type { Product } from '@/types/product';
import { PriceCounter } from '@/components/PriceCounter';
import ProductCardActions from '@/components/products/ProductCardActions';
import { getDisplayReviewCount } from '@/lib/reviews';

interface ProductCardProps {
  product: Product;
  delay?: number;
}

export default function ProductCard({ product, delay = 0 }: ProductCardProps) {
  const isOutOfStock = !product.inStock;
  // Owner requirement: every product shows a full 5-star rating with a
  // deterministic count between 5 and 30 (single source of truth).
  const reviewCount = getDisplayReviewCount(product.slug);

  const cardRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={cardRef}
      className={`group flex flex-col card-elite card-layered p-3 shine ${
        isVisible ? 'opacity-0 animate-fade-up' : 'opacity-0'
      }`}
      style={isVisible ? { animationDelay: `${delay}ms` } : undefined}
    >
      <Link href={`/product/${product.slug}`} className="flex flex-col flex-1 cursor-pointer">
      <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-card to-muted/40 mb-4 aspect-square img-zoom">
        {/* subtle radial halo behind product */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
          style={{ background: 'radial-gradient(circle at 50% 60%, hsl(var(--primary) / 0.18), transparent 65%)' }}
        />
        {product.discount && (
          <div className="absolute top-2 right-2 z-20">
            <span className="text-xs font-bold uppercase tracking-wider bg-primary text-primary-foreground px-2.5 py-1 rounded">
              {product.discount}
            </span>
          </div>
        )}
        {isOutOfStock && (
          <div className="absolute top-2 left-2 z-20">
            <span className="text-xs font-bold uppercase tracking-wider bg-destructive text-destructive-foreground px-2.5 py-1 rounded">
              Out of Stock
            </span>
          </div>
        )}
        {/* Primary image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.img}
          alt={product.alt}
          className={`relative w-full h-full object-cover transition-all duration-[700ms] group-hover:scale-110 ${
            isOutOfStock ? 'opacity-50' : ''
          } ${product.coa ? 'group-hover:opacity-0' : ''}`}
        />
        {/* COA / second image revealed on hover */}
        {product.coa && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.coa}
            alt={`${product.name} certificate of analysis`}
            className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-[700ms] group-hover:opacity-100"
          />
        )}
        {/* RUO micro-badge — always visible on touch, animates on hover for desktop */}
        <div className="absolute bottom-2 left-2 z-10 transition-all duration-300 md:opacity-0 md:translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0">
          <span className="text-[9px] tracking-[0.18em] uppercase font-semibold bg-background/90 backdrop-blur text-foreground border border-border px-2 py-1 rounded-full">
            {product.slug.toLowerCase().includes('bac-water') ? 'RUO · Sterile' : 'RUO · HPLC ≥99%'}
          </span>
        </div>
      </div>

      <h3 className="font-display text-base sm:text-lg font-medium text-foreground mb-1 leading-snug line-clamp-2">
        {product.name}
      </h3>

      <div className="flex items-center gap-1.5 mb-1">
        <div className="flex gap-0.5">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star key={s} className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
          ))}
        </div>
        <span className="text-xs text-muted-foreground">({reviewCount})</span>
      </div>

      <div className="mt-auto">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-3">
          <PriceCounter value={product.price} className="text-base font-semibold text-foreground tabular-nums" />
          {product.originalPrice && (
            <p className="text-xs sm:text-sm text-muted-foreground line-through tabular-nums">
              AUD {product.originalPrice.toFixed(2)}
            </p>
          )}
        </div>
      </div>
      </Link>
      <ProductCardActions product={product} />
    </div>
  );
}
