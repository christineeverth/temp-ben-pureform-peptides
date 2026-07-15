// src/app/account/OrdersList.tsx
import Link from 'next/link';
import { STATUS_COLORS } from './statusColors';

interface Order {
  id: number;
  number: string;
  status: string;
  date: string;
  total: string;
  itemCount: number;
}


export default function OrdersList({ orders }: { orders: Order[] }) {
  if (orders.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground mb-6">No orders found.</p>
        <Link
          href="/products"
          className="inline-flex items-center justify-center h-10 px-6 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => (
        <Link
          key={order.id}
          href={`/account/orders/${order.id}`}
          className="flex items-center justify-between p-4 rounded-xl border border-border bg-card hover:border-primary/30 hover:bg-accent/30 transition-all group"
        >
          <div>
            <p className="font-semibold text-foreground text-sm">#{order.number}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {new Date(order.date).toLocaleDateString('en-AU', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
              {' · '}
              {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${STATUS_COLORS[order.status] ?? 'bg-muted text-muted-foreground'}`}
            >
              {order.status}
            </span>
            <span className="font-semibold text-sm text-foreground">
              AUD {parseFloat(order.total).toFixed(2)}
            </span>
            <span className="text-muted-foreground group-hover:text-foreground transition-colors text-sm">
              →
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
