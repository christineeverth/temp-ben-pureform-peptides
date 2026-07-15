import Link from 'next/link';
import { ShieldCheck, FlaskConical, Truck, Mail } from 'lucide-react';

import { Disclaimer } from './Disclaimer';
export { Disclaimer };

export default function Footer() {
  return (
    <>
      <Disclaimer />
      <footer className="relative bg-foreground text-background/80 pt-12 md:pt-20 pb-8 md:pb-10 overflow-hidden">
        {/* Decorative blob */}
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[60rem] h-[40rem] rounded-full opacity-[0.08] pointer-events-none"
          style={{ background: 'radial-gradient(circle, hsl(var(--primary)) 0%, transparent 60%)' }}
        />
        <div className="container relative">
          {/* Commitment band */}
          <div className="relative rounded-2xl border border-background/10 bg-background/[0.04] backdrop-blur p-5 md:p-10 mb-10 md:mb-14 overflow-hidden">
            <div className="absolute inset-0 bg-grid-soft opacity-[0.15] pointer-events-none" />
            <div className="relative grid md:grid-cols-[1.2fr,1fr] gap-8 items-center">
              <div>
                <p className="text-[10px] tracking-[0.25em] uppercase font-semibold text-primary mb-3">Our Standard</p>
                <h3 className="font-display text-xl md:text-3xl font-semibold text-background leading-tight">
                  Documented, batch-tested research materials — supplied with analytical traceability.
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-4 md:gap-6">
                {[
                  { num: '≥99%', label: 'HPLC Purity' },
                  { num: '100%', label: 'Per-Lot COA' },
                  { num: 'AU', label: 'Dispatch' },
                ].map((s) => (
                  <div key={s.label} className="border-l border-background/15 pl-4">
                    <p className="font-display text-xl md:text-2xl font-semibold text-background leading-none">{s.num}</p>
                    <p className="mt-2 text-[10px] tracking-[0.18em] uppercase text-background/55">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Trust strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 pb-10 mb-10 md:pb-12 md:mb-12 border-b border-background/10">
            {[
              { icon: FlaskConical, label: 'Batch-Tested', sub: 'HPLC ≥99% per lot' },
              { icon: Truck, label: 'Australia-Wide Dispatch', sub: 'AusPost Express, tracked' },
              { icon: ShieldCheck, label: 'Research-Use Only', sub: 'Not for human or animal use' },
            ].map((t) => (
              <div key={t.label} className="group flex items-start gap-3 transition-transform hover:-translate-y-0.5">
                <div className="shrink-0 mt-0.5 inline-flex h-10 w-10 items-center justify-center rounded-md bg-background/5 border border-background/10 group-hover:bg-primary/15 group-hover:border-primary/30 transition-colors">
                  <t.icon className="h-4 w-4 text-background/80 group-hover:text-primary transition-colors" />
                </div>
                <div>
                  <p className="text-[11px] tracking-[0.16em] uppercase font-semibold text-background">{t.label}</p>
                  <p className="text-xs text-background/55 mt-0.5">{t.sub}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 mb-10 md:mb-12">
            <div className="col-span-2 lg:col-span-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logo-footer.png" alt="Pureform Peptides" className="h-9 md:h-10 w-auto mb-3 md:mb-4" />
              <p className="text-[13px] md:text-sm leading-relaxed text-background/60">
                An Australian supplier of research-use-only (RUO) peptides and laboratory reference
                materials. Batch-tested, documented, and dispatched nationwide for qualified
                research professionals.
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold text-background/40 mb-4">Catalogue</p>
              <ul className="space-y-1.5 text-sm">
                <li><Link href="/products" className="hover:text-background transition-colors inline-block py-1">Full Catalogue</Link></li>
                <li><Link href="/products" className="hover:text-background transition-colors inline-block py-1">GH/IGF Pathway</Link></li>
                <li><Link href="/products" className="hover:text-background transition-colors inline-block py-1">Tissue Matrix</Link></li>
                <li><Link href="/products" className="hover:text-background transition-colors inline-block py-1">Metabolic Signalling</Link></li>
                <li><Link href="/products" className="hover:text-background transition-colors inline-block py-1">Laboratory Supplies</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold text-background/40 mb-4">Company</p>
              <ul className="space-y-1.5 text-sm">
                <li><Link href="/about" className="hover:text-background transition-colors inline-block py-1">About Us</Link></li>
                <li><Link href="/research" className="hover:text-background transition-colors inline-block py-1">Research</Link></li>
                <li><Link href="/lab-reports" className="hover:text-background transition-colors inline-block py-1">Lab Reports</Link></li>
                <li><Link href="/contact" className="hover:text-background transition-colors inline-block py-1">Contact</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold text-background/40 mb-4">Support</p>
              <ul className="space-y-1.5 text-sm">
                <li><Link href="/shipping-returns" className="hover:text-background transition-colors inline-block py-1">Shipping &amp; Returns</Link></li>
                <li><Link href="/faq" className="hover:text-background transition-colors inline-block py-1">FAQ</Link></li>
                <li><Link href="/privacy-policy" className="hover:text-background transition-colors inline-block py-1">Privacy Policy</Link></li>
                <li><Link href="/terms-of-service" className="hover:text-background transition-colors inline-block py-1">Terms of Service</Link></li>
                <li>
                  <a href="mailto:hello@pureformpeptides.com.au" className="hover:text-background transition-colors inline-flex items-center gap-1.5">
                    <Mail className="h-3 w-3" /> hello@pureformpeptides.com.au
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Compliance band */}
          <div className="rounded-lg border border-background/10 bg-background/5 p-4 mb-8">
            <p className="text-[11px] leading-relaxed text-background/55">
              All products supplied by Pureform Peptides are research-use-only (RUO) laboratory
              reference materials, intended strictly for in-vitro scientific research. Products are
              not for human or animal consumption and have not been evaluated or approved by the
              Therapeutic Goods Administration (TGA) for any therapeutic, diagnostic, cosmetic or
              veterinary purpose. Sale is restricted to qualified researchers and laboratory
              professionals.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-xs text-background/40">© 2026 Pureform Peptides. All rights reserved. RUO — Research Use Only.</p>
            <p className="text-xs text-background/40">🇦🇺 Ships within Australia only</p>
          </div>
        </div>
      </footer>
    </>
  );
}
