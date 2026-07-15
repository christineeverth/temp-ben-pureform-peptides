import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Reveal from '@/components/Reveal';
import Link from 'next/link';
import { ShieldCheck, FlaskConical, FileCheck, Users, Truck, Snowflake } from 'lucide-react';

export const metadata = { title: 'About Us | Pure Form Peptides' };

const STATS = [
  { num: '≥99%', label: 'HPLC Purity' },
  { num: '100%', label: 'Per-Lot COA' },
  { num: '24h', label: 'AU Dispatch' },
  { num: 'RUO', label: 'Classification' },
];

const PILLARS = [
  { icon: FlaskConical, label: 'Independent HPLC', desc: 'Verified by Janoshik against reference standards' },
  { icon: ShieldCheck, label: 'Full Traceability', desc: 'Documented chain from synthesis to dispatch' },
  { icon: FileCheck, label: 'Per-Lot COA', desc: 'Published Certificate of Analysis for every lot' },
  { icon: Snowflake, label: 'Cold-Chain', desc: 'Controlled handling to preserve analytical integrity' },
  { icon: Truck, label: 'AusPost Express', desc: 'Tracked, same-day dispatch Mon–Fri' },
  { icon: Users, label: 'Researcher Support', desc: 'Responsive AU-based laboratory liaison' },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        {/* Hero — bg-mesh starts directly under the sticky navbar (no white gap) */}
        <section className="relative py-24 md:py-36 overflow-hidden bg-mesh">
          <div className="absolute inset-0 bg-grid-soft pointer-events-none opacity-60" />
          <div className="container relative text-center max-w-3xl">
            <Reveal>
              <p className="text-[10.5px] uppercase tracking-[0.28em] font-semibold text-primary mb-4">
                About Pureform · Est. Australia
              </p>
              <h1 className="font-display text-4xl md:text-6xl font-semibold text-foreground mb-6 leading-[1.05]">
                Reference materials for the{' '}
                <span className="text-shimmer">Australian research community</span>
              </h1>
              <p className="text-muted-foreground leading-relaxed md:text-lg">
                Pureform Peptides supplies batch-tested research peptides and laboratory reference
                materials to qualified researchers across Australia. Every lot is documented, every
                shipment traceable, every claim verifiable.
              </p>
            </Reveal>

            <Reveal delay={140} className="mt-12">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
                {STATS.map((s) => (
                  <div key={s.label} className="rounded-xl border border-border bg-card/60 backdrop-blur p-4">
                    <p className="font-display text-2xl md:text-3xl font-semibold text-foreground tabular-nums">{s.num}</p>
                    <p className="mt-1 text-[10px] tracking-[0.2em] uppercase text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Mission split */}
        <section className="py-20 md:py-28">
          <div className="container">
            <div className="grid md:grid-cols-2 gap-12 lg:gap-20 items-center max-w-6xl mx-auto">
              <Reveal>
                <p className="text-xs uppercase tracking-[0.25em] font-medium text-primary mb-3">Our Mission</p>
                <h2 className="font-display text-3xl md:text-4xl font-semibold text-foreground mb-5 leading-tight">
                  Purity you can verify, documentation you can audit.
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Each research peptide we supply is independently tested by HPLC and mass
                  spectrometry to a minimum analytical purity of 99%. Researchers receive the
                  Certificate of Analysis for the exact lot they purchased — not a generic
                  reference sheet.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-8">
                  We operate as a transparent Australian supply platform: clear analytical
                  documentation, controlled handling, tracked dispatch, and a single point of
                  contact for laboratory enquiries.
                </p>
                <Link
                  href="/lab-reports"
                  className="inline-flex items-center justify-center h-10 px-6 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 glow-primary glow-primary-hover press transition-all"
                >
                  View Latest Lab Reports
                </Link>
              </Reveal>
              <Reveal delay={120}>
                <div className="grid grid-cols-2 gap-4">
                  {PILLARS.map((item, i) => (
                    <div
                      key={item.label}
                      className="card-premium p-5 shine"
                      style={{ transitionDelay: `${i * 30}ms` }}
                    >
                      <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary mb-3">
                        <item.icon className="h-4 w-4" />
                      </div>
                      <p className="font-display font-semibold text-sm text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Final CTA */}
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
                    <Link
                      href="/products"
                      className="group inline-flex items-center justify-center bg-primary text-primary-foreground hover:bg-primary/90 h-14 px-8 text-[11px] tracking-[0.22em] uppercase font-semibold rounded-full glow-primary glow-primary-hover press shine w-full sm:w-auto transition-all"
                    >
                      Explore Research Materials
                      <svg className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </Link>
                    <Link
                      href="/lab-reports"
                      className="inline-flex items-center justify-center bg-transparent border border-background/30 text-background hover:bg-background/10 h-14 px-8 text-[11px] tracking-[0.22em] uppercase font-semibold rounded-full press w-full sm:w-auto transition-all"
                    >
                      View Lab Reports
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
