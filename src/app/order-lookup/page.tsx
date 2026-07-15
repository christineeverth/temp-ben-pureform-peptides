import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import OrderLookupClient from './OrderLookupClient';

export const metadata = {
  title: 'Track Order | Pureform Peptides',
  description: 'Track your Pureform Peptides order with your Australia Post tracking number and email address.',
};

export default function OrderLookupPage() {
  return (
    <div className="min-h-dvh bg-background">
      <Navbar />
      <section className="border-b border-border bg-card px-4 py-16 text-center md:py-20">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-primary">Tracking</p>
        <h1 className="font-display text-4xl font-semibold text-foreground md:text-6xl">
          Order <span className="text-primary">Lookup</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
          Check your delivery status using the tracking number from your dispatch email.
        </p>
      </section>
      <OrderLookupClient />
      <Footer />
    </div>
  );
}
