import Link from 'next/link';

const compounds = [
  { tag: 'Neural', name: 'Selank' },
  { tag: 'Copper', name: 'GHK-Cu' },
  { tag: 'GH Pathway', name: 'CJC-1295' },
  { tag: 'Tissue Matrix', name: 'BPC-157' },
  { tag: 'Bioregulator', name: 'NAD+' },
  { tag: 'Tissue Matrix', name: 'TB-500' },
  { tag: 'Neural', name: 'Semax' },
  { tag: 'GH Pathway', name: 'Ipamorelin' },
  { tag: 'Melanocortin', name: 'Melanotan II' },
  { tag: 'Neural', name: 'DSIP' },
  { tag: 'Metabolic', name: 'Retatrutide' },
  { tag: 'GH Pathway', name: 'Sermorelin' },
];

const Pill = ({ tag, name }: { tag: string; name: string }) => (
  <div className="flex items-center gap-2 px-3 whitespace-nowrap">
    <span className="text-[9px] tracking-[0.18em] uppercase font-semibold text-primary bg-primary/10 border border-primary/20 rounded-full px-2 py-1">
      {tag}
    </span>
    <span className="text-sm font-medium text-foreground">{name}</span>
  </div>
);

export default function TrustBanner() {
  const loop = [...compounds, ...compounds];

  return (
    <section className="py-4 md:py-6 border-y border-foreground/10 bg-card/40 overflow-hidden">
      <div className="container">
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-2.5 shrink-0 pr-5 border-r border-foreground/10">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-70" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
            <span className="text-[10px] tracking-[0.22em] uppercase font-semibold text-foreground">
              Research Catalogue
            </span>
          </div>

          <div className="relative flex-1 overflow-hidden">
            <div className="flex animate-ticker w-max">
              {loop.map((c, i) => (
                <Pill key={i} {...c} />
              ))}
            </div>
            <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-background to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-background to-transparent" />
          </div>

          <Link
            href="/products"
            className="hidden md:inline-flex shrink-0 items-center gap-2 text-[10px] tracking-[0.22em] uppercase font-semibold text-foreground hover:text-primary transition-colors group"
          >
            Browse Catalog
            <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground group-hover:translate-x-0.5 transition-transform">
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
