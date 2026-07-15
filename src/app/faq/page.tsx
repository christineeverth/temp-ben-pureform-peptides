'use client';

import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Reveal from '@/components/Reveal';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { HelpCircle, Mail } from 'lucide-react';

const faqs = [
  {
    q: 'What are your products used for?',
    a: 'All of our products are research-grade peptides intended strictly for laboratory and research purposes. They are not for human consumption.',
  },
  {
    q: 'Do you ship internationally?',
    a: 'No, we currently only ship within Australia. We do not offer international shipping at this time.',
  },
  {
    q: 'How long does shipping take?',
    a: 'Orders are dispatched within 1–2 business days. Standard delivery within Australia takes approximately 3–7 business days depending on your location.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept bank transfer through our secure custom checkout. Order confirmations and bank details are emailed to you immediately after purchase.',
  },
  {
    q: 'Can I return a product?',
    a: 'All sales are final. If you receive a damaged or incorrect item, please contact us at pureformpeptides.store@gmail.com and we\'ll resolve it promptly.',
  },
  {
    q: 'Do you provide Certificates of Analysis (COA)?',
    a: 'Yes. All of our peptides are tested by Janoshik Analytical, an independent third-party laboratory. You can view and download lab reports on the Lab Reports page.',
  },
  {
    q: 'What is HPLC and MS testing?',
    a: 'HPLC (High-Performance Liquid Chromatography) measures the purity of a compound by separating its components. MS (Mass Spectrometry) confirms molecular identity by measuring mass-to-charge ratios. Together they verify both purity and authenticity.',
  },
  {
    q: 'How should I store peptides?',
    a: 'Peptides should be stored in a cool, dry place away from direct sunlight. For long-term storage, refrigeration or freezing is recommended. Always refer to the product label for specific storage instructions.',
  },
  {
    q: 'How do I contact support?',
    a: 'You can reach us through our Contact page or email us directly at pureformpeptides.store@gmail.com. We aim to respond within 24 hours.',
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-20 md:pt-24">
        <section className="py-12 md:py-20">
          <div className="container max-w-3xl">
            <Reveal>
              <div className="info-hero p-8 md:p-12 mb-12 relative">
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="chip"><HelpCircle className="h-3 w-3" /> Support</span>
                  </div>
                  <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
                    Frequently Asked Questions
                  </h1>
                  <p className="text-muted-foreground text-base md:text-lg max-w-xl">
                    Find quick answers to the most common questions about our products, shipping and lab testing.
                  </p>
                </div>
              </div>
            </Reveal>

            <Accordion multiple={false} className="space-y-3">
              {faqs.map((faq, i) => (
                <Reveal key={i} delay={i * 60}>
                  <AccordionItem value={i} className="faq-item px-5 border-0">
                    <AccordionTrigger className="text-left font-medium text-foreground text-sm md:text-base py-5 hover:no-underline">
                      <span className="flex items-start gap-3">
                        <span className="info-num !w-7 !h-7 !text-[11px] mt-0.5">{String(i + 1).padStart(2, '0')}</span>
                        <span className="pt-1">{faq.q}</span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground pb-5 pl-10 leading-relaxed">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                </Reveal>
              ))}
            </Accordion>

            <Reveal delay={120}>
              <div className="info-card mt-12 p-6 md:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="info-num"><Mail className="h-4 w-4" /></div>
                  <div>
                    <h3 className="font-display text-lg text-foreground font-semibold">Still have a question?</h3>
                    <p className="text-sm text-muted-foreground mt-1">We usually reply within 24 hours.</p>
                  </div>
                </div>
                <a
                  href="mailto:pureformpeptides.store@gmail.com"
                  className="btn-premium press inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium"
                >
                  Email Support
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
