'use client';

import { FormEvent, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, PackageSearch, Search } from 'lucide-react';

interface TrackingEvent {
  dateTime: string | null;
  description: string;
  location: string;
  milestone: string;
  eventCode: string;
}

interface TrackingResult {
  trackingNumber: string;
  status: string;
  trackStatus: string;
  statusColor: string | null;
  updatedAt: string | null;
  estimatedDeliveryDate: string | null;
  service: string;
  productSubType: string;
  progressPercentage: number | null;
  currentMilestone: string;
  events: TrackingEvent[];
  externalUrl: string;
}

interface LookupResult {
  order?: { number: string; status: string; date: string; total: string };
  tracking?: TrackingResult;
  trackingUnavailable?: boolean;
  externalUrl?: string;
  error?: string;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  return date.toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function OrderLookupClient() {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LookupResult | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setResult(null);

    if (!trackingNumber.trim() || !email.trim()) {
      setError('Tracking number and email address are required.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/tracking/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingNumber, email }),
      });
      const body = await res.json() as LookupResult;
      if (!res.ok) {
        setError(body.error ?? 'Order lookup failed.');
        return;
      }
      setResult(body);
      if (body.trackingUnavailable) {
        setError(body.error ?? 'Australia Post tracking is temporarily unavailable.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const tracking = result?.tracking;

  return (
    <div className="container mx-auto max-w-4xl px-4 py-14 md:py-20">
      <div className="mb-10 rounded-3xl border border-primary/20 bg-card p-6 shadow-sm md:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <PackageSearch className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-foreground">Find Your Order</h2>
            <p className="text-sm text-muted-foreground">Enter your tracking number and email address to view delivery status.</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="trackingNumber" className="mb-2 block text-xs font-bold uppercase tracking-[0.18em] text-foreground">
              Track Number *
            </label>
            <input
              id="trackingNumber"
              value={trackingNumber}
              onChange={(event) => setTrackingNumber(event.target.value)}
              placeholder="99720769206301004300905"
              className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-2 block text-xs font-bold uppercase tracking-[0.18em] text-foreground">
              Email Address *
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="your@email.com"
              className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-sm font-bold uppercase tracking-[0.14em] text-background shadow-lg shadow-foreground/10 transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Find Order
          </button>
        </form>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {result?.order && (
        <div className="rounded-3xl border border-border bg-background p-6 shadow-sm md:p-8">
          <div className="mb-6 flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Order #{result.order.number}</p>
              <h3 className="mt-1 font-display text-3xl font-semibold text-foreground">
                {tracking?.status ?? 'Order matched'}
              </h3>
            </div>
            {tracking && (
              <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
                <CheckCircle2 className="h-4 w-4" />
                {tracking.currentMilestone || tracking.trackStatus || 'Tracking active'}
              </span>
            )}
          </div>

          {tracking ? (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-muted/40 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Tracking Number</p>
                  <p className="mt-1 break-all font-mono text-sm font-bold text-foreground">{tracking.trackingNumber}</p>
                </div>
                <div className="rounded-2xl bg-muted/40 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Expected</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {tracking.estimatedDeliveryDate ? formatDate(tracking.estimatedDeliveryDate) : 'Not available yet'}
                  </p>
                </div>
                <div className="rounded-2xl bg-muted/40 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Last Update</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{formatDate(tracking.updatedAt) || 'Not available yet'}</p>
                </div>
              </div>

              <div className="mt-8">
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Tracking History</p>
                <div className="space-y-0 border-l-2 border-primary/30 pl-5">
                  {tracking.events.length > 0 ? tracking.events.map((event, index) => (
                    <div key={`${event.eventCode}-${event.dateTime}-${index}`} className="relative pb-6 last:pb-0">
                      <span className="absolute -left-[1.65rem] top-1 h-3 w-3 rounded-full border-2 border-background bg-primary" />
                      <p className="font-semibold text-foreground">{event.description}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {[event.location, formatDate(event.dateTime)].filter(Boolean).join(' • ')}
                      </p>
                      {event.milestone && (
                        <p className="mt-1 text-xs uppercase tracking-[0.16em] text-primary">{event.milestone}</p>
                      )}
                    </div>
                  )) : (
                    <p className="text-sm text-muted-foreground">No tracking events are available yet.</p>
                  )}
                </div>
              </div>

              <a
                href={tracking.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex h-11 items-center justify-center rounded-xl border border-primary px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                Open on Australia Post
              </a>
            </>
          ) : (
            <div className="rounded-2xl border border-border bg-muted/30 p-5">
              <p className="text-sm text-muted-foreground">
                The order and tracking number matched, but live Australia Post status is temporarily unavailable.
              </p>
              {result.externalUrl && (
                <a
                  href={result.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
                >
                  Track on Australia Post
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
