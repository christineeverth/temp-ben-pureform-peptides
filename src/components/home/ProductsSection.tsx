import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ProductCard from '@/components/products/ProductCard';
import Reveal from '@/components/home/Reveal';
import type { Product } from '@/types/product';

interface ProductsSectionProps {
  products: Product[];
}

export default function ProductsSection({ products }: ProductsSectionProps) {
  return (
    <section id="products" className="relative py-12 md:py-28 overflow-hidden">
      <div
        className="absolute inset-0 -z-10 opacity-70 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 40% at 50% 0%, hsl(var(--primary) / 0.10), transparent 70%)',
        }}
      />
      <div className="container">
        <Reveal className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-12">
          <div className="max-w-2xl">
            <p className="text-[10.5px] uppercase tracking-[0.28em] font-semibold text-primary mb-3">
              Featured Research Catalogue
            </p>
            <h2 className="font-display text-3xl md:text-5xl font-semibold text-foreground leading-[1.05]">
              Reference-grade <span className="text-shimmer">research materials</span>
            </h2>
            <p className="text-sm md:text-base text-muted-foreground mt-3 max-w-xl">
              Batch-tested research peptides and reference compounds. Supplied strictly for in-vitro
              laboratory research — not for human or animal consumption.
            </p>
          </div>
          <Button
            variant="outline"
            render={<Link href="/products" />}
            className="self-start md:self-end gap-2 h-11 px-5 text-[11px] tracking-[0.18em] uppercase font-semibold rounded-full press"
          >
            View Full Catalogue
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Reveal>

        {products.length === 0 ? (
          <p className="text-center text-muted-foreground py-10">No products found.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 md:gap-8">
            {/* page.tsx owns the featured cap */}
            {products.map((product, i) => (
              <ProductCard
                key={product.slug}
                product={product}
                delay={120 + i * 80}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
