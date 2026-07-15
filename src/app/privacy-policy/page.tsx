import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Reveal from '@/components/Reveal';
import { Shield, Mail } from 'lucide-react';

export const metadata = { title: 'Privacy Policy | Pure Form Peptides' };

const sections = [
  {
    id: 'info-we-collect',
    title: 'Personal Information We Collect',
    body: (
      <>
        <p className="mb-4">When we use the term &ldquo;personal information,&rdquo; we are referring to information that identifies or can reasonably be linked to you. The following categories may be collected directly by us or our service providers:</p>
        <ul className="space-y-2.5 list-none pl-0">
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Contact details</strong> — name, email, shipping address, phone number.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Payment information</strong> — bank transfer details handled securely outside our servers.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Account information</strong> — email, password, saved preferences.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Order history</strong> — items you purchase and past transactions.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Communications</strong> — info you provide via contact form or email.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Device &amp; Usage data</strong> — IP, browser type, pages visited (via cookies).</span></li>
        </ul>
      </>
    ),
  },
  {
    id: 'info-sources',
    title: 'Personal Information Sources',
    body: (
      <ul className="space-y-2.5 list-none pl-0">
        <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Directly from you</strong> — account creation, purchases, contact forms.</span></li>
        <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Automatically</strong> — cookies and similar technologies.</span></li>
        <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Service providers</strong> — third parties processing data on our behalf.</span></li>
      </ul>
    ),
  },
  {
    id: 'how-we-use',
    title: 'How We Use Your Personal Information',
    body: (
      <ul className="space-y-2.5 list-none pl-0">
        <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Provide &amp; improve Services</strong> — process orders, payments, shipping.</span></li>
        <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Marketing</strong> — send promotional emails (you can opt out).</span></li>
        <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Security</strong> — detect fraud and protect our services.</span></li>
        <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Communication</strong> — customer support and updates.</span></li>
        <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Legal compliance</strong> — respond to lawful requests.</span></li>
      </ul>
    ),
  },
  {
    id: 'how-we-disclose',
    title: 'How We Disclose Personal Information',
    body: (
      <>
        <p className="mb-4">We may share your information with:</p>
        <ul className="space-y-2.5 list-none pl-0">
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Payment processors who securely handle transactions.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Shipping and logistics providers to fulfil your orders.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Analytics services that help us understand site usage.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>Email service providers for transactional and marketing emails.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span>When required by law, regulation, or legal process.</span></li>
        </ul>
        <p className="mt-4 font-semibold text-foreground">We do not sell or rent your personal information to third parties.</p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies & Tracking',
    body: (
      <>
        <ul className="space-y-2.5 list-none pl-0">
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Essential</strong> — required for the site to work (cart, login).</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Analytics</strong> — help us understand how visitors use the site.</span></li>
          <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span><span><strong className="text-foreground">Marketing</strong> — deliver relevant ads and track campaigns.</span></li>
        </ul>
        <p className="mt-3">You can disable cookies in your browser, though some features may not work correctly.</p>
      </>
    ),
  },
  {
    id: 'third-party',
    title: 'Third-Party Links',
    body: <p>Our site may link to external websites. We are not responsible for the privacy practices of those sites — please review their policies independently.</p>,
  },
  {
    id: 'childrens-data',
    title: "Children's Data",
    body: <p>Our Services are not intended for anyone under 18. We do not knowingly collect personal information from children. If you believe a child has provided us with their data, please contact us to have it deleted.</p>,
  },
  {
    id: 'security-retention',
    title: 'Data Security & Retention',
    body: <p>We use industry-standard security measures to protect your data. However, no method is 100% secure. We retain your information for as long as necessary to maintain your account, provide Services, and comply with legal obligations.</p>,
  },
  {
    id: 'your-rights',
    title: 'Your Rights',
    body: (
      <>
        <p>Under the Australian Privacy Act 1988, you may request access to personal information we hold about you (APP 12) and request correction of inaccurate personal information (APP 13). You may also opt out of marketing communications at any time using the unsubscribe link in our emails or by contacting us directly.</p>
        <p className="mt-3">To make a privacy-related request or lodge a complaint, please contact us using the details below.</p>
      </>
    ),
  },
  {
    id: 'international-transfers',
    title: 'International Transfers',
    body: <p>Your data may be transferred and stored outside Australia. We take reasonable steps to ensure it is treated securely and in compliance with applicable laws.</p>,
  },
  {
    id: 'complaints',
    title: 'Complaints',
    body: <p>If you have concerns, contact us below. You may also lodge a complaint with the <a href="https://www.oaic.gov.au/" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:text-primary/80">Office of the Australian Information Commissioner (OAIC)</a>.</p>,
  },
  {
    id: 'changes',
    title: 'Changes',
    body: <p>We may update this policy from time to time. The revised version will be posted here with an updated date. Continued use of the Services constitutes acceptance.</p>,
  },
  {
    id: 'disclaimer',
    title: 'Disclaimer',
    body: <p>All products sold by Pureform Peptides are for research purposes only and are not intended for human consumption. None of the statements on this site have been reviewed by the TGA (Therapeutic Goods Administration) or any international regulatory body. These products are not designed to diagnose, treat, cure, or prevent any disease or condition.</p>,
  },
];

export default function PrivacyPolicyPage() {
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
                    <span className="chip"><Shield className="h-3 w-3" /> Legal</span>
                  </div>
                  <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground mb-3 tracking-tight">Privacy Policy</h1>
                  <p className="text-muted-foreground text-sm md:text-base">Last updated: 25 March 2026</p>
                  <p className="mt-5 text-foreground/80 text-[15px] leading-relaxed">
                    This Privacy Policy describes how Pureform Peptides collects, uses, and discloses your personal information when you visit, use, or make a purchase through our Services or otherwise communicate with us.
                  </p>
                </div>
              </div>
            </Reveal>

            <div className="grid lg:grid-cols-[220px_1fr] gap-10">
              {/* Sticky TOC */}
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
