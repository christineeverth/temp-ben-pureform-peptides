import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Reveal from '@/components/home/Reveal';

export default function FinalCTA() {
  return (
    <section className="py-12 md:py-28">
      <div className="container">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-foreground text-background px-5 py-12 sm:px-6 sm:py-14 md:px-16 md:py-20">
            <div className="absolute inset-0 bg-noise opacity-60 pointer-events-none" />
            <div
              className="absolute -top-32 -right-24 w-[28rem] h-[28rem] rounded-full opacity-50 animate-blob pointer-events-none"
              style={{ background: 'radial-gradient(circle, hsl(var(--primary)/0.55), transparent 60%)' }}
            />
            <div
              className="absolute -bottom-40 -left-24 w-[34rem] h-[34rem] rounded-full opacity-40 animate-blob pointer-events-none"
              style={{ background: 'radial-gradient(circle, hsl(152 60% 65% / 0.5), transparent 60%)', animationDelay: '4s' }}
            />
            <div className="absolute inset-0 bg-grid-soft opacity-20 pointer-events-none" />

            <div className="relative max-w-3xl mx-auto text-center">
              <span className="inline-flex items-center gap-2 text-[10.5px] tracking-[0.25em] uppercase font-semibold text-background/70 mb-5">
                <span className="h-px w-8 bg-background/40" />
                Research Supply · Australia
                <span className="h-px w-8 bg-background/40" />
              </span>

              <h2 className="font-display text-3xl sm:text-4xl md:text-6xl font-semibold leading-[1.05] tracking-tight">
                Begin your research with a{' '}
                <span className="italic text-primary">documented</span> starting point.
              </h2>

              <p className="mt-5 md:mt-6 text-[15px] md:text-lg text-background/70 leading-relaxed max-w-xl mx-auto">
                Browse the full catalogue of batch-tested, HPLC-verified research peptides and
                laboratory reference materials — dispatched same-day from Australia.
              </p>

              <div className="mt-8 md:mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <Button
                  size="lg"
                  render={<Link href="/products" />}
                  className="group bg-primary text-primary-foreground hover:bg-primary/90 h-14 px-8 text-[11px] tracking-[0.22em] uppercase font-semibold rounded-full glow-primary glow-primary-hover press shine w-full sm:w-auto"
                >
                  Explore Research Materials
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  render={<Link href="/lab-reports" />}
                  className="bg-transparent border-background/30 text-background hover:bg-background/10 h-14 px-8 text-[11px] tracking-[0.22em] uppercase font-semibold rounded-full press w-full sm:w-auto"
                >
                  View Lab Reports
                </Button>
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[10.5px] tracking-[0.18em] uppercase text-background/55">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3 w-3 text-primary" />RUO Supply</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />Per-Lot COA</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />AusPost Express</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-primary" />Secure Checkout</span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
