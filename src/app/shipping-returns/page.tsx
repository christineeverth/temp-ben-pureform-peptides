import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Reveal from '@/components/Reveal';
import { Truck, RotateCcw, Clock, MapPin, Package, Mail } from 'lucide-react';

export const metadata = { title: 'Shipping & Returns | Pure Form Peptides' };

const cards = [
  { icon: MapPin, title: 'Australia Only', desc: 'We currently ship exclusively within Australia.' },
  { icon: Truck, title: 'Fast Dispatch', desc: 'Orders are dispatched within 1–2 business days.' },
  { icon: Clock, title: 'Delivery Time', desc: 'Standard delivery takes 3–7 business days.' },
  { icon: RotateCcw, title: 'No Returns', desc: 'All sales are final. We do not accept returns.' },
];

export default function ShippingReturnsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-20 md:pt-24">
        <section className="py-12 md:py-20">
          <div className="container max-w-5xl">
            <Reveal>
              <div className="info-hero p-8 md:p-12 mb-12 relative">
                <div className="relative z-10 max-w-3xl">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="chip"><Package className="h-3 w-3" /> Support</span>
                  </div>
                  <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
                    Shipping Policy
                  </h1>
                  <p className="text-muted-foreground text-base md:text-lg max-w-xl">
                    Everything you need to know about how we ship your order across Australia.
                  </p>
                </div>
              </div>
            </Reveal>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
              {cards.map((item, i) => (
                <Reveal key={item.title} delay={i * 80}>
                  <div className="info-card p-6 h-full group">
                    <div className="info-num mb-4 group-hover:scale-105 transition-transform">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <h3 className="font-display font-semibold text-foreground mb-1.5">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Reveal delay={80}>
                <article className="info-card p-6 md:p-8 h-full">
                  <div className="flex items-start gap-4 mb-5">
                    <span className="info-num"><Truck className="h-4 w-4" /></span>
                    <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground pt-0.5">Shipping Policy</h2>
                  </div>
                  <ul className="space-y-2.5 text-[15px] text-muted-foreground leading-relaxed">
                    <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span>All orders are shipped via Australia Post or similar carriers.</li>
                    <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span>Shipping is available to all Australian states and territories.</li>
                    <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span>We do not offer international shipping at this time.</li>
                    <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span>A tracking number will be provided once your order has been dispatched.</li>
                    <li className="flex gap-2.5"><span className="text-primary font-bold mt-0.5">•</span>Shipping is flat $14.95 AUD — free on orders over $200.</li>
                  </ul>
                </article>
              </Reveal>

              <Reveal delay={160}>
                <article className="info-card p-6 md:p-8 h-full">
                  <div className="flex items-start gap-4 mb-5">
                    <span className="info-num"><RotateCcw className="h-4 w-4" /></span>
                    <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground pt-0.5">Returns &amp; Refunds</h2>
                  </div>
                  <div className="text-[15px] text-muted-foreground leading-relaxed space-y-3">
                    <p>All sales are final. Due to the nature of our research-grade peptide products, we do not accept returns or offer refunds.</p>
                    <p>If you receive a damaged or incorrect item, please contact us at{' '}
                      <a href="mailto:pureformpeptides.store@gmail.com" className="text-primary underline underline-offset-2 hover:text-primary/80">
                        pureformpeptides.store@gmail.com
                      </a>{' '}
                      and we will resolve the issue promptly.
                    </p>
                  </div>
                </article>
              </Reveal>
            </div>

            <Reveal delay={120}>
              <div className="info-card mt-8 p-6 md:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-glow-soft">
                <div className="flex items-start gap-4">
                  <div className="info-num"><Mail className="h-4 w-4" /></div>
                  <div>
                    <h3 className="font-display text-lg text-foreground font-semibold">Need help with your order?</h3>
                    <p className="text-sm text-muted-foreground mt-1">We usually reply within 24 hours.</p>
                  </div>
                </div>
                <a
                  href="mailto:pureformpeptides.store@gmail.com"
                  className="btn-premium press inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium"
                >
                  Contact Support
                </a>
              </div>
            </Reveal>

            <p className="text-xs text-muted-foreground/60 italic mt-10 text-center">
              All products are for research purposes only and are not intended for human consumption.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
