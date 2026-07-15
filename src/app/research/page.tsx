import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Link from 'next/link';
import {
  ArrowRight,
  ShieldCheck,
  FlaskConical,
  FileCheck,
  Package,
  Beaker,
  Check,
  Minus,
  X,
  Microscope,
  Boxes,
  ClipboardList,
  Truck,
} from 'lucide-react';

export const metadata = {
  title: 'Research | Pure Form Peptides',
  description: 'Precision peptides for Australian research. Premium, research-grade peptides supplied to qualified laboratories and professionals.',
};

export default function ResearchPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        {/* ============== HERO ============== */}
        <section className="relative overflow-hidden bg-card text-foreground">
          <div
            className="absolute inset-0 opacity-[0.05] pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div className="container relative pt-24 md:pt-32 pb-20 md:pb-28">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              {/* Left */}
              <div>
                <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] font-medium border border-border rounded-full px-3 py-1.5 mb-10 bg-background">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary glow-dot" />
                  Independent · Batch-Level Verification
                </div>

                <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-semibold leading-[1.02] tracking-tight mb-2">
                  Don&apos;t Guess.
                </h1>
                <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-semibold leading-[1.02] tracking-tight text-primary mb-8 text-glow">
                  Verify Every Batch.
                </h1>

                <div className="h-px w-24 bg-primary/60 mb-6" />

                <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-md mb-8">
                  Third-party tested.{' '}
                  <span className="text-foreground">Results published.</span> Same-day
                  dispatch Mon–Fri. AusPost Express Australia-wide.
                </p>

                <div className="flex flex-wrap gap-3 mb-6">
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 h-12 px-6 rounded-lg text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 glow-primary glow-primary-hover press transition-all"
                  >
                    Browse Research Materials <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/lab-reports"
                    className="inline-flex items-center justify-center h-12 px-6 rounded-lg text-sm font-medium border border-input bg-background hover:bg-accent transition-all"
                  >
                    Lab Results
                  </Link>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12 pt-8 border-t border-border">
                  {[
                    { v: '100+', l: 'Batches Tested' },
                    { v: '99%+', l: 'Avg Purity' },
                    { v: '100%', l: 'COA Coverage' },
                    { v: '1,500+', l: 'Orders Fulfilled' },
                  ].map((s) => (
                    <div key={s.l}>
                      <p className="text-2xl md:text-3xl font-semibold">{s.v}</p>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1">
                        {s.l}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right – HPLC chromatogram visualization */}
              <div className="rounded-2xl border border-border bg-background overflow-hidden shadow-sm p-6 md:p-8 glow-soft">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1">HPLC Chromatogram</p>
                    <p className="font-display text-xl font-semibold">Representative Purity Profile</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs border border-primary/40 text-primary rounded-md px-2.5 py-1 glow-primary">
                    <Check className="h-3.5 w-3.5" /> 99%+
                  </span>
                </div>

                {/* Chromatogram */}
                <div className="relative h-64 md:h-80 rounded-lg border border-border bg-card overflow-hidden">
                  <svg viewBox="0 0 400 240" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                    <defs>
                      <linearGradient id="peakGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
                      </linearGradient>
                      <filter id="peakGlow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="2.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    {[0.2, 0.4, 0.6, 0.8].map((p) => (
                      <line key={p} x1="0" y1={240 * p} x2="400" y2={240 * p} stroke="hsl(var(--border))" strokeWidth="0.5" strokeDasharray="2 4" />
                    ))}
                    <path
                      d="M0,210 L60,208 Q90,205 110,198 L140,202 Q170,204 190,185 L220,198 Q260,150 290,30 Q310,140 340,205 L400,208 L400,240 L0,240 Z"
                      fill="url(#peakGrad)"
                    />
                    <path
                      d="M0,210 L60,208 Q90,205 110,198 L140,202 Q170,204 190,185 L220,198 Q260,150 290,30 Q310,140 340,205 L400,208"
                      fill="none"
                      stroke="hsl(var(--primary))"
                      strokeWidth="1.5"
                      filter="url(#peakGlow)"
                    />
                  </svg>
                  <span className="absolute top-3 left-3 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    mAU
                  </span>
                  <span className="absolute bottom-3 right-3 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Retention time →
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-border">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1">Method</p>
                    <p className="font-mono text-sm">HPLC · 235 nm</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1">Threshold</p>
                    <p className="font-mono text-sm">≥ 98.0%</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1">Lab</p>
                    <p className="font-mono text-sm">Janoshik</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============== RESEARCH JOURNEY STEPPER ============== */}
        <section className="py-16 md:py-24 border-b border-border">
          <div className="container">
            <div className="flex items-end justify-between mb-8">
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Your Research Journey</p>
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                Step <span className="text-primary">1</span> of 3
              </p>
            </div>
            <div className="h-px bg-border mb-10 relative">
              <div className="absolute left-0 top-0 h-px w-1/3 bg-primary" />
            </div>

            <div className="grid md:grid-cols-3 gap-8 md:gap-12">
              {[
                {
                  num: '01',
                  active: true,
                  icon: Microscope,
                  title: 'Research',
                  desc: 'Understand our verification process, testing standards, and what to look for.',
                  tag: 'You are here',
                },
                {
                  num: '02',
                  active: false,
                  icon: FlaskConical,
                  title: 'Lab Results',
                  desc: 'Verify any batch number against the original Janoshik certificate of analysis.',
                },
                {
                  num: '03',
                  active: false,
                  icon: Package,
                  title: 'Shop',
                  desc: 'Order with full traceability. Same-day dispatch Mon–Fri via AusPost Express.',
                },
              ].map((s) => (
                <div
                  key={s.num}
                  className={`pl-6 border-l ${s.active ? 'border-primary' : 'border-border'}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <s.icon className={`h-5 w-5 ${s.active ? 'text-primary' : 'text-muted-foreground/60'}`} />
                    <span className="text-[10px] font-mono text-muted-foreground/60">{s.num}</span>
                  </div>
                  <h3 className={`font-display text-2xl font-semibold mb-3 ${s.active ? 'text-foreground' : 'text-muted-foreground/70'}`}>
                    {s.title}
                  </h3>
                  <p className={`text-sm leading-relaxed ${s.active ? 'text-muted-foreground' : 'text-muted-foreground/60'}`}>
                    {s.desc}
                  </p>
                  {s.tag && (
                    <p className="mt-4 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-primary">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                      {s.tag}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============== §02 BATCH-LEVEL STATEMENT ============== */}
        <section className="py-16 md:py-24 bg-card">
          <div className="container max-w-4xl">
            <div className="bg-background border border-border rounded-2xl p-10 md:p-16 relative border-l-4 border-l-primary">
              <div className="text-center">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.25em] text-primary bg-accent border border-border rounded-full px-3 py-1.5 mb-8">
                  <Beaker className="h-3 w-3" /> §02 · Verification Standard
                </span>
                <h2 className="font-display text-3xl md:text-5xl font-semibold leading-[1.1] mb-2 text-foreground">
                  Batch-Level Verification
                </h2>
                <h2 className="font-display text-3xl md:text-5xl font-semibold leading-[1.1] mb-8 text-primary">
                  — Not Generic Claims.
                </h2>
                <p className="text-muted-foreground leading-relaxed max-w-2xl mx-auto mb-8">
                  Most suppliers test a single lot and re-use that COA across every shipment that follows.
                  Every batch Pureform receives is independently HPLC-tested by{' '}
                  <strong className="text-foreground">Janoshik Analytical</strong>, assigned a unique
                  batch identifier, and published with its own Certificate of Analysis on a public
                  archive. <strong className="text-foreground">If we shipped it, you can audit it.</strong>
                </p>
                <Link
                  href="/lab-reports"
                  className="inline-flex items-center gap-2 h-12 px-6 rounded-lg text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 press transition-all"
                >
                  View Batch Results <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ============== §02b TRANSPARENT APPROACH ============== */}
        <section className="py-20 md:py-28">
          <div className="container max-w-5xl">
            <div className="text-center mb-14">
              <div className="flex items-center justify-center gap-3 mb-5">
                <span className="h-px w-8 bg-primary" />
                <span className="text-[10px] uppercase tracking-[0.25em] text-primary">§02b · Our Approach</span>
              </div>
              <h2 className="font-display text-3xl md:text-5xl font-semibold mb-5">
                A Transparent <span className="text-primary">Research-First</span> Approach.
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Pureform exists to support laboratories and institutions with documentation,
                traceability, and unmodified test results — not marketing claims.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {[
                {
                  n: '01',
                  t: 'Third-party batch testing',
                  d: "Every lot ships with its own COA from Janoshik Analytical — never a generic per-compound certificate.",
                },
                {
                  n: '02',
                  t: 'Batch ID & traceability',
                  d: 'Each batch gets a unique identifier from intake to dispatch. Your order links to one specific lot.',
                },
                {
                  n: '03',
                  t: 'Research handling & storage',
                  d: 'Lyophilised peptides held in controlled storage until dispatched. Tamper-evident packaging on every parcel.',
                },
                {
                  n: '04',
                  t: 'Verified research materials',
                  d: 'Only batches with a clean published COA enter inventory. Anything below threshold is rejected at intake.',
                },
              ].map((c) => (
                <div
                  key={c.n}
                  className="bg-card border border-border rounded-xl p-6 flex gap-4 hover:border-primary/40 transition-colors"
                >
                  <div className="shrink-0 w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-mono text-xs font-semibold">
                    {c.n}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold mb-2">{c.t}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{c.d}</p>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-center text-sm text-muted-foreground mt-10 italic">
              Our focus is <strong className="text-foreground not-italic">process, quality, and clarity</strong> — not marketing claims.
            </p>
          </div>
        </section>

        {/* ============== §03 METHODOLOGY — 4 STAGE ============== */}
        <section className="py-20 md:py-28 bg-card">
          <div className="container max-w-6xl">
            <div className="text-center mb-14">
              <div className="flex items-center justify-center gap-3 mb-5">
                <span className="h-px w-8 bg-primary" />
                <span className="text-[10px] uppercase tracking-[0.25em] text-primary">§03 · Methodology</span>
              </div>
              <h2 className="font-display text-3xl md:text-5xl font-semibold mb-5">
                How We Verify <span className="text-primary">Every Batch.</span>
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                A four-stage protocol. No batch reaches the catalogue until every stage is documented.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  n: '01',
                  icon: Boxes,
                  t: 'Intake & Quarantine',
                  d: 'Every incoming batch is quarantined, barcoded, and logged with supplier-of-record and receipt date. No lot enters inventory until it has passed §02.',
                },
                {
                  n: '02',
                  icon: FlaskConical,
                  t: 'Independent HPLC',
                  d: 'Samples couriered to Janoshik Analytical for HPLC purity analysis. The result they issue is the result we publish — unmodified, with the lab\'s own signature.',
                },
                {
                  n: '03',
                  icon: ClipboardList,
                  t: 'COA Published',
                  d: 'Each Certificate of Analysis is uploaded to the public lab-results page promptly after receipt, linked to its batch identifier and permanently archived.',
                },
                {
                  n: '04',
                  icon: Truck,
                  t: 'Dispatch from Australia',
                  d: 'Only batches with a published, in-spec COA enter dispatch. Same-day Mon–Fri via AusPost Express, tamper-evident packaging, store credit on lost or damaged parcels.',
                },
              ].map((s) => (
                <div
                  key={s.n}
                  className="relative bg-background border border-border rounded-xl p-6 pt-10"
                >
                  <span className="absolute -top-3 left-5 bg-foreground text-background font-mono text-[10px] tracking-widest px-2 py-1 rounded">
                    {s.n}
                  </span>
                  <div className="w-10 h-10 rounded-lg bg-accent border border-border flex items-center justify-center mb-4">
                    <s.icon className="h-4 w-4 text-primary" />
                  </div>
                  <h3 className="font-display text-lg font-semibold mb-3">{s.t}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{s.d}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mt-12 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Unique <span className="font-mono text-foreground">Batch ID</span> per lot
              </span>
              <span className="hidden md:inline text-border">|</span>
              <span className="inline-flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 text-primary" /> Turnaround <span className="font-mono text-foreground">5–7 days</span>
              </span>
              <span className="hidden md:inline text-border">|</span>
              <span className="inline-flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-primary" /> Quarantine <span className="font-mono text-foreground">until COA clears</span>
              </span>
            </div>
          </div>
        </section>

        {/* ============== §04 COMPARISON TABLE ============== */}
        <section className="py-20 md:py-28">
          <div className="container max-w-5xl">
            <div className="text-center mb-12">
              <div className="flex items-center justify-center gap-3 mb-5">
                <span className="h-px w-8 bg-primary" />
                <span className="text-[10px] uppercase tracking-[0.25em] text-primary">§04 · Standards Comparison</span>
              </div>
              <h2 className="font-display text-3xl md:text-5xl font-semibold mb-5">
                Pureform vs <span className="text-primary">Typical Suppliers.</span>
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                What to look for when evaluating a research-grade supplier — and where most fall short.
              </p>
            </div>

            <div className="border border-border rounded-xl overflow-hidden bg-card">
              {/* Header */}
              <div className="grid grid-cols-[1.6fr_1fr_1fr_1fr] gap-2 px-4 md:px-6 py-5 border-b border-border bg-background">
                <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Standard</p>
                <div className="text-center border-l-2 border-primary">
                  <p className="text-[10px] uppercase tracking-[0.25em] text-primary font-semibold">Pureform</p>
                  <p className="text-[9px] text-muted-foreground mt-1">Independent lab · public archive</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Typical AU</p>
                  <p className="text-[9px] text-muted-foreground/70 mt-1">Domestic resellers</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Overseas</p>
                  <p className="text-[9px] text-muted-foreground/70 mt-1">No-source resellers</p>
                </div>
              </div>

              {/* Rows */}
              {[
                { n: '01', t: 'COA for every individual batch', sub: 'Janoshik per-batch', us: 'yes', au: 'mid', os: 'no' },
                { n: '02', t: 'Independent third-party HPLC', sub: 'Janoshik Analytical (Czech Republic)', us: 'yes', au: 'mid', os: 'no' },
                { n: '03', t: 'Batch number disclosed per order', sub: 'On the order email', us: 'yes', au: 'no', os: 'no' },
                { n: '04', t: 'Public, searchable lab archive', sub: 'pureformpeptides.com/lab-reports', us: 'yes', au: 'no', os: 'no' },
                { n: '05', t: 'Australian dispatch with AusPost Express', sub: 'Same-day Mon–Fri cut-off', us: 'yes', au: 'mid', os: 'no' },
                { n: '06', t: 'Store credit on lost or damaged parcels', sub: 'On verified loss or damage', us: 'yes', au: 'mid', os: 'no' },
              ].map((r, i) => (
                <div
                  key={r.n}
                  className={`grid grid-cols-[1.6fr_1fr_1fr_1fr] gap-2 px-4 md:px-6 py-5 items-center ${
                    i % 2 === 0 ? 'bg-background' : 'bg-card'
                  } ${i !== 0 ? 'border-t border-border' : ''}`}
                >
                  <div className="flex gap-3 items-start">
                    <span className="text-[10px] font-mono text-primary mt-0.5">{r.n}</span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{r.t}</p>
                      <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mt-0.5">{r.sub}</p>
                    </div>
                  </div>
                  {[r.us, r.au, r.os].map((v, j) => (
                    <div key={j} className="flex justify-center">
                      {v === 'yes' && (
                        <span className="w-8 h-8 rounded-full border-2 border-primary bg-primary/10 flex items-center justify-center">
                          <Check className="h-4 w-4 text-primary" />
                        </span>
                      )}
                      {v === 'mid' && (
                        <span className="w-8 h-8 rounded-full border-2 border-[hsl(38_80%_50%)] bg-[hsl(38_80%_50%/0.1)] flex items-center justify-center">
                          <Minus className="h-4 w-4 text-[hsl(38_80%_45%)]" />
                        </span>
                      )}
                      {v === 'no' && (
                        <span className="w-8 h-8 rounded-full border-2 border-muted-foreground/30 bg-muted flex items-center justify-center">
                          <X className="h-4 w-4 text-muted-foreground/60" />
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mt-8 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <span className="w-5 h-5 rounded-full border-2 border-primary bg-primary/10 flex items-center justify-center">
                  <Check className="h-3 w-3 text-primary" />
                </span>
                Meets Standard
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-5 h-5 rounded-full border-2 border-[hsl(38_80%_50%)] bg-[hsl(38_80%_50%/0.1)] flex items-center justify-center">
                  <Minus className="h-3 w-3 text-[hsl(38_80%_45%)]" />
                </span>
                Inconsistent
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 bg-muted flex items-center justify-center">
                  <X className="h-3 w-3 text-muted-foreground/60" />
                </span>
                Not Offered
              </span>
            </div>
          </div>
        </section>

        {/* ============== §06 ADDITIONAL RESOURCES ============== */}
        <section className="py-20 md:py-28 bg-card border-t border-border">
          <div className="container max-w-5xl">
            <div className="text-center mb-14">
              <div className="flex items-center justify-center gap-3 mb-5">
                <span className="h-px w-8 bg-primary" />
                <span className="text-[10px] uppercase tracking-[0.25em] text-primary">§06 · Explore Further</span>
              </div>
              <h2 className="font-display text-3xl md:text-5xl font-semibold leading-[1.1]">
                Additional Resources For
                <br />
                <span className="text-primary">Independent Research.</span>
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {[
                {
                  icon: FlaskConical,
                  t: 'Research Catalogue',
                  d: 'Browse research compounds organised by category, mechanism, and research domain. Filter by class, purity, and current stock.',
                  cta: 'Browse Catalogue',
                  href: '/products',
                },
                {
                  icon: FileCheck,
                  t: 'Lab Documentation',
                  d: 'Search the public archive of COAs and batch test results. Verify any batch number from any past order against the original Janoshik certificate.',
                  cta: 'Open Archive',
                  href: '/lab-reports',
                },
              ].map((c) => (
                <Link
                  key={c.t}
                  href={c.href}
                  className="group bg-background border border-border rounded-xl p-8 hover:border-primary/40 transition-colors"
                >
                  <div className="w-11 h-11 rounded-lg bg-accent border border-border flex items-center justify-center mb-5">
                    <c.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-display text-xl font-semibold mb-3">{c.t}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-6">{c.d}</p>
                  <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-primary font-semibold">
                    {c.cta} <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
