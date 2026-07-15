'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Curated vial carousel order. Image path + purely-visual fields (dose label,
 * purity) live here; name + price are resolved from live WooCommerce products
 * by `slug` (passed in via `priceMap`) so commerce data never drifts.
 *
 * `dose` is a display label paired with the chosen cutout image — e.g. the
 * Retatrutide entry uses retatrutide-10mg.png so its label is '10mg' (the
 * variable product's 10mg variation), not the 20mg one.
 */
const HERO_VIALS = [
  { slug: 'glow-70mg', src: '/products/cutout/glow-70mg.png', name: 'Glow', dose: '70mg', purity: '99.9%' },
  { slug: 'bpc-157-tb-500-blend-10mg', src: '/products/cutout/bpc157-tb500-10mg.png', name: 'BPC-157 + TB-500', dose: '10mg', purity: '99.8%' },
  { slug: 'ghk-cu-50mg', src: '/products/cutout/ghk-cu-50mg.png', name: 'GHK-Cu', dose: '50mg', purity: '99.9%' },
  { slug: 'retatrutide', src: '/products/cutout/retatrutide-10mg.png', name: 'Retatrutide', dose: '10mg', purity: '99.7%' },
  { slug: 'mots-c', src: '/products/cutout/mots-c-20mg.png', name: 'MOTS-c', dose: '20mg', purity: '99.6%' },
  { slug: 'semax-10mg', src: '/products/cutout/semax-10mg.png', name: 'Semax', dose: '10mg', purity: '99.8%' },
  { slug: 'selank-10mg', src: '/products/cutout/selank-10mg.png', name: 'Selank', dose: '10mg', purity: '99.8%' },
  { slug: 'bac-water', src: '/products/cutout/bac-water-10ml.png', name: 'BAC Water', dose: '10ml', purity: 'Sterile' },
];

export interface HeroProductInfo {
  name: string;
  price: number;
}

interface HeroProps {
  /** slug -> live { name, price } from WooCommerce; price line hides when a slug is absent. */
  priceMap?: Map<string, HeroProductInfo>;
}

export default function Hero({ priceMap }: HeroProps = {}) {
  const [index, setIndex] = useState(0);
  const total = HERO_VIALS.length;

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % total), 3500);
    return () => clearInterval(id);
  }, [total]);

  const center = HERO_VIALS[index];
  const left = HERO_VIALS[(index - 1 + total) % total];
  const right = HERO_VIALS[(index + 1) % total];

  return (
    <section className="relative overflow-hidden pt-6 pb-4 md:pt-20 md:pb-6 lg:pt-2 lg:pb-2 lg:h-[calc(100vh-64px)] lg:min-h-[640px] lg:flex lg:items-center">
      {/* Background: warm cream with subtle radial sage glow + grid */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-background" />
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 70% 40%, hsl(152 30% 85% / 0.55), transparent 70%)',
          }}
        />
        <div
          className="absolute inset-0 animate-grid-pulse"
          style={{
            backgroundImage:
              'linear-gradient(hsl(150 10% 15% / 0.09) 1px, transparent 1px), linear-gradient(90deg, hsl(150 10% 15% / 0.09) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage:
              'radial-gradient(ellipse 90% 80% at 50% 50%, black 55%, transparent 95%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 90% 80% at 50% 50%, black 55%, transparent 95%)',
          }}
        />
      </div>

      <div className="container relative w-full">
        <div className="grid lg:grid-cols-2 gap-6 lg:gap-6 items-center">
          {/* LEFT — Editorial copy */}
          <div className="relative z-10">
            <div
              className="flex items-center gap-3 mb-3 opacity-0 animate-fade-up"
              style={{ animationDelay: '100ms', animationFillMode: 'forwards' }}
            >
              <span className="h-px w-10 bg-primary/60" />
              <span className="inline-flex items-center gap-2 text-[10.5px] tracking-[0.25em] uppercase font-medium text-primary">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                </span>
                Australian Research Supply · RUO
              </span>
            </div>

            <h1
              className="font-sans font-semibold text-foreground leading-[1.05] tracking-tight text-[2.5rem] sm:text-6xl lg:text-[4.5rem] xl:text-[5rem] opacity-0 animate-fade-up"
              style={{ animationDelay: '250ms', animationFillMode: 'forwards' }}
            >
              <span className="lg:block">
                Reference-<span className="hidden lg:inline"><br /></span>Grade
              </span>{' '}
              <span className="text-primary lg:block">
                Research <span className="lg:block">Materials</span>
              </span>
            </h1>

            <p
              className="mt-6 max-w-md text-[15px] md:text-base text-muted-foreground leading-relaxed opacity-0 animate-fade-up"
              style={{ animationDelay: '450ms', animationFillMode: 'forwards' }}
            >
              An Australian laboratory supply platform providing{' '}
              <span className="font-semibold text-foreground">batch-tested</span> research peptides
              and reference compounds with{' '}
              <span className="font-semibold text-foreground">documented analytical results</span> —
              for in-vitro research use only.
            </p>

            <div
              className="mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 opacity-0 animate-fade-up"
              style={{ animationDelay: '600ms', animationFillMode: 'forwards' }}
            >
              <Button
                size="lg"
                render={<Link href="/products" />}
                className="group bg-primary text-primary-foreground hover:bg-primary/90 px-7 h-12 text-[11px] tracking-[0.18em] uppercase font-semibold rounded-md glow-primary glow-primary-hover cta-glow sheen w-full sm:w-auto"
              >
                Explore Research Materials
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                render={<Link href="/lab-reports" />}
                className="border-foreground/20 text-foreground hover:bg-foreground/5 px-7 h-12 text-[11px] tracking-[0.18em] uppercase font-semibold rounded-md w-full sm:w-auto"
              >
                View Lab Reports
              </Button>
            </div>

            {/* Trust signal row */}
            <div
              className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10.5px] tracking-[0.16em] uppercase text-muted-foreground opacity-0 animate-fade-up"
              style={{ animationDelay: '680ms', animationFillMode: 'forwards' }}
            >
              <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />Batch-Tested</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />Australia-Wide Dispatch</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />Secure Checkout</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />RUO Supply</span>
            </div>

            {/* Stat strip */}
            <div
              className="mt-8 grid grid-cols-4 gap-4 md:gap-8 max-w-xl opacity-0 animate-fade-up"
              style={{ animationDelay: '750ms', animationFillMode: 'forwards' }}
            >
              {[
                { num: '≥99%', label: 'Purity' },
                { num: 'HPLC', label: 'Verified' },
                { num: 'Per-Lot', label: 'COA' },
                { num: 'AusPost', label: 'Express' },
              ].map((s) => (
                <div key={s.label} className="border-t border-foreground/15 pt-3">
                  <p className="font-sans text-lg md:text-xl font-semibold text-foreground leading-none">
                    {s.num}
                  </p>
                  <p className="mt-1.5 text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT — Vial carousel */}
          <div className="relative h-[300px] sm:h-[420px] md:h-[520px] lg:h-[560px]">
            <div
              className="absolute top-4 left-0 lg:left-2 z-20 hidden sm:block opacity-0 animate-fade-up"
              style={{ animationDelay: '900ms', animationFillMode: 'forwards' }}
            >
              <div className="space-y-1 text-[10px] tracking-[0.18em] uppercase text-muted-foreground font-mono">
                <div className="flex gap-2">
                  <span className="text-foreground/40">Catalog</span>
                  <span className="text-foreground font-semibold">15+ Compounds</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-foreground/40">Dispatch</span>
                  <span className="text-foreground font-semibold">Same-Day M–F</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-foreground/40">Coverage</span>
                  <span className="text-foreground font-semibold">Australia-Wide</span>
                </div>
              </div>
            </div>

            <div
              className="absolute top-6 right-0 z-20 hidden sm:flex items-center gap-2 opacity-0 animate-fade-up"
              style={{ animationDelay: '1050ms', animationFillMode: 'forwards' }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <div className="text-right">
                <p className="text-[10px] tracking-[0.18em] uppercase text-primary font-semibold">
                  Janoshik Verified
                </p>
                <p className="text-[10px] tracking-[0.18em] uppercase text-muted-foreground">
                  Tested Per Lot
                </p>
              </div>
            </div>

            <div
              className="absolute inset-0 flex items-center justify-center opacity-0 animate-fade-up"
              style={{ animationDelay: '300ms', animationFillMode: 'forwards' }}
            >
              <div className="relative w-full h-full flex items-center justify-center">
                <div
                  key={`L-${left.name}`}
                  className="absolute left-[4%] md:left-[6%] top-1/2 -translate-y-1/2 w-[28%] md:w-[26%] aspect-[3/4] flex items-end justify-center animate-fade-up"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={left.src}
                    alt={`${left.name} ${left.dose}`}
                    className="h-full w-auto object-contain opacity-70 drop-shadow-[0_20px_30px_rgba(0,0,0,0.18)]"
                  />
                </div>

                <div
                  key={`R-${right.name}`}
                  className="absolute right-[4%] md:right-[6%] top-1/2 -translate-y-1/2 w-[28%] md:w-[26%] aspect-[3/4] flex items-end justify-center animate-fade-up"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={right.src}
                    alt={`${right.name} ${right.dose}`}
                    className="h-full w-auto object-contain opacity-70 drop-shadow-[0_20px_30px_rgba(0,0,0,0.18)]"
                  />
                </div>

                <div
                  key={`C-${center.name}`}
                  className="relative z-10 w-[46%] md:w-[44%] aspect-[3/4] flex items-end justify-center animate-fade-up"
                >
                  <div
                    className="absolute inset-x-0 bottom-[12%] mx-auto h-[70%] w-[80%] rounded-full halo-pulse pointer-events-none"
                    style={{ background: 'radial-gradient(circle, hsl(var(--primary) / 0.35) 0%, transparent 65%)', filter: 'blur(28px)' }}
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={center.src}
                    alt={`Pureform ${center.name} ${center.dose} research peptide vial`}
                    className="relative h-full w-auto object-contain drop-shadow-[0_35px_55px_rgba(0,0,0,0.28)]"
                  />
                </div>

                <div className="absolute bottom-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                  {HERO_VIALS.map((v, i) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => setIndex(i)}
                      aria-label={`Show ${v.name}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === index ? 'w-6 bg-primary' : 'w-1.5 bg-foreground/25 hover:bg-foreground/40'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div
              className="absolute bottom-2 left-0 right-0 z-20 opacity-0 animate-fade-up hidden sm:block"
              style={{ animationDelay: '1100ms', animationFillMode: 'forwards' }}
            >
              <div className="bg-foreground/95 backdrop-blur rounded-full px-5 py-3 flex items-center gap-4 md:gap-6 overflow-x-auto shadow-xl">
                <span className="font-display text-sm font-semibold text-background whitespace-nowrap">
                  {priceMap?.get(center.slug)?.name ?? center.name}
                </span>
                {(() => {
                  const live = priceMap?.get(center.slug);
                  const rows: [string, string][] = [
                    ['Dose', center.dose],
                    ['Purity', center.purity],
                  ];
                  // Price comes from live WooCommerce data — hide the line if the slug isn't found.
                  if (live) rows.push(['Price', `$${live.price.toFixed(2)}`]);
                  return rows.map(([k, v]) => (
                    <div key={k} className="flex items-baseline gap-1.5 whitespace-nowrap">
                      <span className="text-[9px] tracking-[0.2em] uppercase text-background/50 font-mono">{k}</span>
                      <span className="text-[11px] text-background font-mono font-semibold">{v}</span>
                    </div>
                  ));
                })()}
                <div className="flex items-baseline gap-1.5 whitespace-nowrap ml-auto pl-2">
                  <span className="text-[9px] tracking-[0.2em] uppercase text-background/50 font-mono">COA</span>
                  <span className="text-[11px] text-primary font-mono font-semibold tracking-wider">VERIFIED</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
