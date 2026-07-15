import { ShieldCheck, FlaskConical, Truck, FileCheck, Snowflake, Lock } from 'lucide-react';

const pillars = [
  {
    icon: FlaskConical,
    title: '≥99% HPLC Verified',
    description:
      'Every batch independently tested by HPLC and mass spectrometry against reference standards.',
  },
  {
    icon: FileCheck,
    title: 'Per-Lot Documentation',
    description:
      'Certificate of Analysis published for each lot — full analytical traceability from synthesis to dispatch.',
  },
  {
    icon: Snowflake,
    title: 'Cold-Chain Handling',
    description:
      'Lyophilised materials stored and dispatched under controlled conditions to preserve analytical integrity.',
  },
  {
    icon: ShieldCheck,
    title: 'RUO Classification',
    description:
      'Supplied strictly as research-use-only laboratory reference materials. Not for human or animal consumption.',
  },
  {
    icon: Truck,
    title: 'Australia-Wide Dispatch',
    description:
      'AusPost Express, tracked. Same-day dispatch Mon–Fri before 2pm AEST from our Australian facility.',
  },
  {
    icon: Lock,
    title: 'Secure Checkout',
    description:
      'Encrypted checkout with discreet, plain packaging. Order confirmations and lot details by email.',
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="py-24 md:py-32 bg-card relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none opacity-50"
        style={{
          background:
            'radial-gradient(ellipse 60% 40% at 50% 0%, hsl(152 30% 85% / 0.4), transparent 70%)',
        }}
      />
      <div className="container relative">
        <div className="text-center mb-16 max-w-2xl mx-auto">
          <p className="text-xs uppercase tracking-[0.25em] font-medium text-primary mb-3">
            Why Pure Form
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-foreground">
            Built on documentation, not claims.
          </h2>
          <p className="mt-4 text-sm md:text-base text-muted-foreground">
            Every research material we supply is batch-tested, documented, and traceable — so your
            laboratory work begins with a known starting point.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
          {pillars.map((pillar, i) => (
            <div
              key={pillar.title}
              className="group relative rounded-xl border border-border bg-background/60 backdrop-blur p-6 card-layered lift sheen hover:border-primary/40 opacity-0 animate-fade-up"
              style={{ animationDelay: `${150 + i * 90}ms`, animationFillMode: 'forwards' }}
            >
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors icon-pop">
                <pillar.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-semibold text-foreground mb-1.5">
                {pillar.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{pillar.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
