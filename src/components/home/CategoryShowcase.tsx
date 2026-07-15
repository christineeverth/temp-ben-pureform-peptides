import Link from 'next/link';
import { ArrowUpRight, FlaskConical, Activity, Atom, Brain, Sparkles, Beaker } from 'lucide-react';
import Reveal from '@/components/home/Reveal';
import { CATEGORIES, type ProductCategory } from '@/lib/productCategories';

const ICONS: Record<string, typeof FlaskConical> = {
  'growth-hormone-secretagogues': Activity,
  'tissue-repair': Atom,
  'metabolic-longevity': FlaskConical,
  'cognitive-neuropeptides': Brain,
  pigmentation: Sparkles,
  reconstitution: Beaker,
};

export default function CategoryShowcase() {
  const cats = CATEGORIES.filter((c) => c.id !== 'all');

  return (
    <section className="relative py-12 md:py-28 overflow-hidden bg-mesh-soft">
      <div className="absolute inset-0 bg-grid-soft pointer-events-none opacity-70" />
      <div className="container relative">
        <Reveal className="text-center mb-8 md:mb-12 max-w-2xl mx-auto">
          <p className="text-[10px] md:text-xs uppercase tracking-[0.25em] font-medium text-primary mb-2.5 md:mb-3">
            Browse by Research Pathway
          </p>
          <h2 className="font-display text-[1.75rem] md:text-5xl font-semibold text-foreground leading-[1.1]">
            Categorised by <span className="text-shimmer">signalling pathway</span>
          </h2>
          <p className="mt-3 md:mt-4 text-[13px] md:text-base text-muted-foreground leading-relaxed">
            Our catalogue is grouped by research classification — making it easier to locate
            reference compounds for your specific area of investigation.
          </p>
        </Reveal>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-5">
          {cats.map((c, i) => {
            const Icon = ICONS[c.id as ProductCategory] ?? FlaskConical;
            return (
              <Reveal key={c.id} delay={80 + i * 70} className="h-full">
                <Link
                  href={`/products?category=${c.id}`}
                  className="group spotlight relative w-full h-full flex flex-col text-left card-elite card-layered sheen p-3.5 sm:p-6 overflow-hidden"
                >
                  {/* Decorative gradient blob */}
                  <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-primary/10 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                  <div className="relative flex items-start justify-between mb-3 sm:mb-5">
                    <div className="inline-flex h-9 w-9 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 icon-pop">
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    <span className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-border bg-background/60 text-muted-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary group-hover:rotate-45 transition-all duration-300">
                      <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </span>
                  </div>

                  <h3 className="relative font-display text-[15px] sm:text-lg md:text-xl font-semibold text-foreground mb-1.5 sm:mb-2 leading-snug">
                    {c.label}
                  </h3>
                  <p className="relative text-[12px] sm:text-sm text-muted-foreground leading-relaxed mb-3 sm:mb-5 line-clamp-3 hidden sm:block flex-1">
                    {c.description}
                  </p>

                  <div className="relative flex items-center justify-between pt-2.5 sm:pt-4 border-t border-border/70 mt-auto">
                    <span className="text-[9px] sm:text-[10px] tracking-[0.18em] sm:tracking-[0.2em] uppercase text-muted-foreground font-medium">
                      Pathway
                    </span>
                    <span className="text-[10px] sm:text-[11px] tracking-[0.14em] sm:tracking-[0.16em] uppercase font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
                      Explore →
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
