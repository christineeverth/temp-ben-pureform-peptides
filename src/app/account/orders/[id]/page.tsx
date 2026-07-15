// src/app/account/orders/[id]/page.tsx
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import api from '@/lib/woocommerce';
import { STATUS_COLORS } from '../../statusColors';

interface WCLineItem {
  id: number;
  name: string;
  quantity: number;
  total: string;
}

interface WCOrder {
  id: number;
  number: string;
  status: string;
  date_created: string;
  total: string;
  billing: {
    email: string;
    first_name: string;
    last_name: string;
    address_1: string;
    address_2: string;
    city: string;
    state: string;
    postcode: string;
    country: string;
  };
  line_items: WCLineItem[];
  meta_data: Array<{ key: string; value: string }>;
}


type Props = { params: Promise<{ id: string }> };

export default async function OrderDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await getSession();

  if (!session) {
    redirect('/account');
  }

  let order: WCOrder | null = null;
  try {
    const { data } = await api.get(`orders/${id}`);
    order = data as WCOrder;
    if (order.billing.email.toLowerCase() !== session.email.toLowerCase()) {
      redirect('/account');
    }
  } catch {
    redirect('/account');
  }
  if (!order) redirect('/account');
  // At this point order is always set (redirect throws on error)
  const safeOrder = order as WCOrder;
  const tracking = safeOrder.meta_data?.find((m) => m.key === 'pf_tracking_number')?.value ?? null;
  const carrier = safeOrder.meta_data?.find((m) => m.key === 'pf_tracking_carrier')?.value ?? 'Australia Post';

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-16">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
        >
          ← My Orders
        </Link>

        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-semibold text-foreground">
              Order #{safeOrder.number}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {new Date(safeOrder.date_created).toLocaleDateString('en-AU', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <span
            className={`text-xs font-medium px-3 py-1.5 rounded-full capitalize ${STATUS_COLORS[safeOrder.status] ?? 'bg-muted text-muted-foreground'}`}
          >
            {safeOrder.status}
          </span>
        </div>

        {/* Items */}
        <div className="rounded-xl border border-border overflow-hidden mb-6">
          <div className="px-4 py-3 bg-muted/40 border-b border-border">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Items</p>
          </div>
          <div className="divide-y divide-border">
            {safeOrder.line_items.map((item) => (
              <div key={item.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{item.name}</p>
                  <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  AUD {parseFloat(item.total).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
          <div className="px-4 py-3 border-t border-border flex items-center justify-between bg-muted/20">
            <p className="text-sm font-semibold text-foreground">Total</p>
            <p className="text-base font-bold text-foreground">
              AUD {parseFloat(safeOrder.total).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Tracking */}
        {tracking && (
          <div className="rounded-xl border border-primary/30 bg-primary/5 overflow-hidden mb-6">
            <div className="px-4 py-3 bg-primary/10 border-b border-primary/20">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Tracking</p>
            </div>
            <div className="px-4 py-4">
              <p className="text-xs text-muted-foreground mb-1">{carrier}</p>
              <p className="font-mono text-lg font-bold text-foreground tracking-widest">{tracking}</p>
              <p className="text-xs text-muted-foreground mt-1">Allow 24 hours for tracking to activate.</p>
            </div>
          </div>
        )}

        {/* Shipping address */}
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="px-4 py-3 bg-muted/40 border-b border-border">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Shipping Address
            </p>
          </div>
          <div className="px-4 py-4">
            <p className="text-sm text-foreground leading-relaxed">
              {safeOrder.billing.first_name} {safeOrder.billing.last_name}<br />
              {safeOrder.billing.address_1}
              {safeOrder.billing.address_2 ? `, ${safeOrder.billing.address_2}` : ''}<br />
              {safeOrder.billing.city} {safeOrder.billing.state} {safeOrder.billing.postcode}<br />
              {safeOrder.billing.country}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
