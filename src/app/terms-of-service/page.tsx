import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Reveal from '@/components/Reveal';
import { ScrollText, Mail } from 'lucide-react';

export const metadata = { title: 'Terms of Service | Pure Form Peptides' };

const sections = [
  {
    id: 'acceptance',
    title: 'Acceptance of Terms',
    body: <p>By using this website and purchasing from Pureform Peptides, you agree to these Terms and Conditions. If you do not agree, do not access or use our site.</p>,
  },
  {
    id: 'research-use',
    title: 'Research Use Only',
    body: (
      <>
        <p className="mb-4">All products sold by Pureform Peptides are <span className="font-semibold text-foreground">for laboratory research purposes only</span>. By purchasing, you confirm that:</p>
        <ul className="space-y-2.5 list-none pl-0">
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>You are aware the products are <span className="font-semibold text-foreground">not for human or animal consumption</span>.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>They are not to be used for therapeutic, diagnostic, or cosmetic purposes.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>They will only be used for legitimate, ethical research by qualified individuals.</span></li>
        </ul>
      </>
    ),
  },
  {
    id: 'age',
    title: 'Age Restriction',
    body: <p>You must be <span className="font-semibold text-foreground">18 years or older</span> to purchase from Pureform Peptides. Orders placed by minors will be cancelled.</p>,
  },
  {
    id: 'product-info',
    title: 'Product Information & Intended Use',
    body: (
      <>
        <p>We aim to ensure product information on this website is accurate and up to date. However, except as required by law, we do not make additional warranties beyond those expressly stated on this website.</p>
        <p className="mt-3">Our products are not approved by the <span className="font-semibold text-foreground">Therapeutic Goods Administration (TGA)</span> for therapeutic use.</p>
      </>
    ),
  },
  {
    id: 'customer-responsibility',
    title: 'Customer Responsibility',
    body: (
      <>
        <p className="mb-4">By purchasing, you accept full responsibility for:</p>
        <ul className="space-y-2.5 list-none pl-0">
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Understanding the hazards associated with handling research compounds.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Legal compliance with your local regulations.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Ensuring all materials are handled by trained and qualified personnel.</span></li>
        </ul>
      </>
    ),
  },
  {
    id: 'prohibited',
    title: 'Prohibited Uses',
    body: (
      <>
        <p className="mb-4">Products must <span className="font-semibold text-foreground">not</span> be used for:</p>
        <ul className="space-y-2.5 list-none pl-0">
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Human or animal ingestion or injection</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Beauty, dietary, or fitness use</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Medical or therapeutic applications</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Any illegal or non-compliant activity</span></li>
        </ul>
      </>
    ),
  },
  {
    id: 'ip',
    title: 'Intellectual Property',
    body: <p>All content, product names, and materials on this site are owned by Pureform Peptides. Reproduction or redistribution is prohibited without written consent.</p>,
  },
  {
    id: 'customs',
    title: 'Customs & Regulatory Compliance',
    body: (
      <>
        <p>The buyer is responsible for ensuring all products comply with regulations in their location.</p>
        <p className="mt-3">Pureform Peptides is not liable for seized, delayed, or confiscated shipments.</p>
      </>
    ),
  },
  {
    id: 'force-majeure',
    title: 'Force Majeure',
    body: <p>We are not responsible for delays caused by events outside our control — including natural disasters, government actions, pandemics, or logistics disruptions.</p>,
  },
  {
    id: 'liability',
    title: 'Limitation of Liability',
    body: (
      <>
        <p>To the maximum extent permitted by law, Pureform Peptides is not liable for any indirect, incidental, or consequential loss arising from misuse, mishandling, or unauthorised use of its products.</p>
        <p className="mt-3">Nothing in these Terms excludes, restricts, or modifies any rights or remedies you may have under the <span className="font-semibold text-foreground">Australian Consumer Law</span>.</p>
      </>
    ),
  },
  {
    id: 'indemnity',
    title: 'Indemnity',
    body: <p>You agree to indemnify Pureform Peptides against claims, losses, damages, and expenses arising from your unlawful use of the website, misuse of products, or breach of these Terms.</p>,
  },
  {
    id: 'business-transfers',
    title: 'Business Transfers',
    body: <p>In the event of a business sale, merger, or transfer, customer data may be transferred as part of that transaction.</p>,
  },
  {
    id: 'governing-law',
    title: 'Governing Law',
    body: <p>These terms are governed by the laws of <span className="font-semibold text-foreground">Australia</span>, and any disputes will be resolved under Australian jurisdiction.</p>,
  },
  {
    id: 'amendments',
    title: 'Amendments',
    body: <p>We reserve the right to amend these terms at any time. Continued use of the website constitutes acceptance of updated terms.</p>,
  },
  {
    id: 'disclaimer',
    title: 'Disclaimer',
    body: <p>All products supplied by Pureform Peptides are intended strictly for <span className="font-semibold text-foreground">research purposes only</span>. They are not approved for human consumption, therapy, or diagnostics. By placing an order, you acknowledge and accept full responsibility for their lawful and appropriate use.</p>,
  },
];

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-20 md:pt-24">
        <section className="py-12 md:py-20">
          <div className="container max-w-6xl">
            <Reveal>
              <div className="info-hero p-8 md:p-12 mb-12 relative">
                <div className="relative z-10 max-w-3xl">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="chip"><ScrollText className="h-3 w-3" /> Legal</span>
                  </div>
                  <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground mb-3 tracking-tight">Terms of Service</h1>
                  <p className="text-muted-foreground text-sm md:text-base">Last updated: 25 March 2026</p>
                  <p className="mt-5 text-foreground/80 text-[15px] leading-relaxed">
                    These Terms &amp; Conditions govern your use of the Pureform Peptides website and all related services. By accessing or using our site, you acknowledge that you have read, understood, and agree to be bound by these terms.
                  </p>
                </div>
              </div>
            </Reveal>

            <div className="grid lg:grid-cols-[220px_1fr] gap-10">
              <aside className="hidden lg:block">
                <div className="sticky top-28">
                  <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-muted-foreground mb-3 px-2">Contents</p>
                  <nav className="space-y-0.5">
                    {sections.map((s, i) => (
                      <a key={s.id} href={`#${s.id}`} className="toc-link">
                        <span className="text-primary/70 mr-1.5">{String(i + 1).padStart(2, '0')}.</span>
                        {s.title}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>

              <div className="space-y-6">
                {sections.map((s, i) => (
                  <Reveal key={s.id} delay={i * 40}>
                    <article id={s.id} className="info-card p-6 md:p-8 scroll-mt-28">
                      <div className="flex items-start gap-4 mb-4">
                        <span className="info-num">{String(i + 1).padStart(2, '0')}</span>
                        <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground pt-0.5">{s.title}</h2>
                      </div>
                      <div className="text-[15px] leading-relaxed text-muted-foreground pl-0 md:pl-12">
                        {s.body}
                      </div>
                    </article>
                  </Reveal>
                ))}

                <Reveal>
                  <article className="info-card p-6 md:p-8 shadow-glow-soft">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="info-num"><Mail className="h-4 w-4" /></div>
                      <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground pt-0.5">Contact Us</h2>
                    </div>
                    <p className="text-[15px] text-muted-foreground pl-0 md:pl-12">
                      Email:{' '}
                      <a href="mailto:pureformpeptides.store@gmail.com" className="text-primary underline underline-offset-2 hover:text-primary/80">
                        pureformpeptides.store@gmail.com
                      </a>
                    </p>
                  </article>
                </Reveal>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
