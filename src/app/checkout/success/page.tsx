'use client';

import { Suspense, useCallback, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle,
  Clock,
  Copy,
  CreditCard,
  FlaskConical,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  XCircle,
} from 'lucide-react';
import type { BankDetails } from '@/lib/bankDetails';
import { mapOrderTimeline, type OrderTimeline } from '@/lib/orderStatus';
import { cn } from '@/lib/utils';
import {
  clearPendingPurchase,
  hasTrackedGooglePurchase,
  loadPendingPurchase,
  markGooglePurchaseTracked,
  trackGooglePurchase,
} from '@/lib/googleTag';

declare global {
  interface Window {
    goaffproTrackConversion?: (order: string | Record<string, unknown>) => void;
  }
}

const GOAFFPRO_TRACKED_PREFIX = 'pf_goaffpro_tracked_';

interface StatusLineItem {
  name: string;
  quantity: number;
  total: string;
  variation: string | null;
}

interface OrderStatusResponse {
  wooStatus: string;
  pfOrderStatus: string | null;
  pfPaymentStatus: string | null;
  trackingNumber: string | null;
  trackingCarrier: string | null;
  items: StatusLineItem[];
}

/** PFP-XXXXX from the raw Woo order number (zero-padded to 5 digits). */
function formatOrderRef(orderNumber: string): string {
  const digits = orderNumber.replace(/\D/g, '');
  if (!digits) return `PFP-${orderNumber}`;
  return `PFP-${digits.padStart(5, '0')}`;
}

function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="text-[11px] font-medium px-2 py-1 rounded-md border border-border bg-white hover:bg-muted active:scale-95 transition-all flex items-center gap-1 flex-shrink-0"
      aria-label={`Copy ${label}`}
    >
      {copied ? <><CheckCircle className="h-3 w-3 text-primary" /> Copied</> : <><Copy className="h-3 w-3" /> Copy</>}
    </button>
  );
}

async function waitForGoAffProTracker(): Promise<Window['goaffproTrackConversion']> {
  for (let i = 0; i < 20; i += 1) {
    if (typeof window.goaffproTrackConversion === 'function') {
      return window.goaffproTrackConversion;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return undefined;
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get('order') ?? '';
  const orderId = searchParams.get('id') ?? '';
  const email = searchParams.get('email') ?? '';
  const total = searchParams.get('total') ?? '';

  const orderRef = orderNumber ? formatOrderRef(orderNumber) : '';
  const amountStr = total ? `A$${total}` : '';

  const [bank, setBank] = useState<BankDetails | null>(null);
  const [status, setStatus] = useState<OrderStatusResponse | null>(null);

  // Bank details
  useEffect(() => {
    fetch('/api/bank-details')
      .then((r) => r.json())
      .then((d: BankDetails) => setBank(d))
      .catch(() => {});
  }, []);

  // Live order status — initial load + light polling while the tab is visible.
  const fetchStatus = useCallback(async () => {
    if (!orderId || !email) return;
    try {
      const res = await fetch(`/api/orders/${orderId}/status?email=${encodeURIComponent(email)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as OrderStatusResponse;
      setStatus(data);
    } catch {
      // Status is best-effort; the page still renders with bank details + summary.
    }
  }, [orderId, email]);

  useEffect(() => {
    void fetchStatus();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') void fetchStatus();
    }, 60_000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  // GoAffPro conversion tracking (unchanged side effect).
  useEffect(() => {
    if (!orderNumber || !email) return;
    const storageKey = `${GOAFFPRO_TRACKED_PREFIX}${orderNumber}`;
    if (sessionStorage.getItem(storageKey) === '1') return;

    let cancelled = false;
    async function trackConversion() {
      try {
        const res = await fetch('/api/goaffpro/conversion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderNumber, email }),
        });
        const body = (await res.json()) as { token?: string };
        if (!res.ok || !body.token || cancelled) return;
        const tracker = await waitForGoAffProTracker();
        if (!tracker || cancelled) return;
        tracker(body.token);
        sessionStorage.setItem(storageKey, '1');
      } catch {
        // Conversion tracking must never block the thank-you page.
      }
    }
    void trackConversion();
    return () => { cancelled = true; };
  }, [email, orderNumber]);

  // TikTok / Google: PlaceAnOrder / Purchase (fires once on load).
  useEffect(() => {
    if (!total) return;
    const pendingPurchase = loadPendingPurchase();
    const trackedOrderNumber = orderNumber || pendingPurchase?.orderNumber || '';

    if (trackedOrderNumber && !hasTrackedGooglePurchase(trackedOrderNumber)) {
      trackGooglePurchase({
        orderNumber: trackedOrderNumber,
        total: pendingPurchase?.total ?? parseFloat(total),
        shipping: pendingPurchase?.shipping,
        items: pendingPurchase?.items ?? [],
      });
      markGooglePurchaseTracked(trackedOrderNumber);
      clearPendingPurchase();
    }

    window.ttq?.track('PlaceAnOrder', {
      value: parseFloat(total),
      currency: 'AUD',
      order_id: orderNumber,
      content_type: 'product',
    });
    void fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'PlaceAnOrder', value: parseFloat(total), currency: 'AUD', orderId: orderNumber }),
    }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const timeline: OrderTimeline = mapOrderTimeline({
    wooStatus: status?.wooStatus ?? 'on-hold',
    pfOrderStatus: status?.pfOrderStatus ?? null,
    pfPaymentStatus: status?.pfPaymentStatus ?? null,
    trackingNumber: status?.trackingNumber ?? null,
  });

  const paymentConfirmed = timeline.steps.find((s) => s.key === 'payment-confirmed')?.state === 'done';
  const isCancelled = timeline.cancelled;

  // Derived summary numbers (prefer live line items; fall back to total param).
  const lineItems = status?.items ?? [];
  const lineItemsSubtotal = lineItems.reduce((sum, it) => sum + parseFloat(it.total || '0'), 0);

  const supportMailto = `mailto:support@pureformpeptides.com?subject=${encodeURIComponent(
    `Payment for order ${orderRef}`,
  )}&body=${encodeURIComponent(
    `Hi Pure Form Peptides team,\n\nI'm confirming bank transfer for order ${orderRef}${amountStr ? ` (${amountStr})` : ''}.\n\nReference used: ${orderRef}\n\nThanks.`,
  )}`;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/50 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-5 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <span className="font-display text-2xl md:text-3xl font-bold tracking-tight text-foreground">pureform</span>
          </Link>
          <Link href="/products" className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> Continue shopping
          </Link>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-6">
        {/* Status header */}
        <div className="text-center">
          <div
            className={cn(
              'inline-flex items-center justify-center w-14 h-14 rounded-full mb-4',
              isCancelled ? 'bg-red-100' : 'bg-primary/10',
            )}
          >
            {isCancelled ? <XCircle className="h-8 w-8 text-red-600" /> : <CheckCircle className="h-8 w-8 text-primary" />}
          </div>
          {isCancelled ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-red-100 text-red-700 border border-red-200 mb-3">
              <XCircle className="h-3 w-3" /> Cancelled
            </span>
          ) : paymentConfirmed ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 mb-3">
              <CheckCircle className="h-3 w-3" /> Payment Confirmed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 mb-3">
              <Clock className="h-3 w-3" /> Payment Pending
            </span>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1 tracking-tight font-display">
            {isCancelled ? 'Order Cancelled' : 'Order Received — Payment Pending'}
          </h1>
          <p className="text-sm text-muted-foreground mb-2">
            {isCancelled
              ? 'This order has been cancelled. If this is unexpected, contact support with your order number.'
              : 'Your order has been received. Please complete the bank transfer below so we can process it.'}
          </p>
          {orderRef && (
            <p className="text-sm">
              <span className="text-muted-foreground">Order number: </span>
              <span className="font-bold text-foreground tabular-nums">{orderRef}</span>
            </p>
          )}
        </div>

        {!isCancelled && (
          <>
            {/* 3-step instructions */}
            <div className="bg-white border border-border/60 rounded-xl p-5 sm:p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">How to complete payment</h2>
              <ol className="space-y-3">
                {[
                  'Transfer the exact amount shown below.',
                  'Use your order number as the payment reference.',
                  'Your order will be processed once payment is confirmed.',
                ].map((text, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex-shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-sm text-foreground leading-relaxed pt-0.5">{text}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Bank transfer card */}
            <div className="bg-white border-2 border-primary/20 rounded-xl overflow-hidden shadow-[0_4px_20px_-8px_rgba(0,0,0,0.08)]">
              <div className="bg-primary/5 px-5 sm:px-6 py-4 border-b border-primary/15 flex items-center justify-between gap-3">
                <h2 className="font-semibold text-foreground flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" /> Bank Transfer Details
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Lock className="h-3 w-3" /> Australian bank account
                </span>
              </div>

              {/* Amount + Reference — high emphasis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-5 sm:p-6 bg-gradient-to-b from-primary/[0.04] to-transparent">
                <div className="rounded-lg border border-primary/30 bg-white p-4">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Amount</p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-2xl font-bold text-foreground tabular-nums">{amountStr || '—'}</p>
                    {amountStr && <CopyButton value={amountStr} label="amount" />}
                  </div>
                </div>
                <div className="rounded-lg border border-primary/30 bg-white p-4">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Payment reference</p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-2xl font-bold text-primary tabular-nums">{orderRef}</p>
                    {orderRef && <CopyButton value={orderRef} label="reference" />}
                  </div>
                </div>
              </div>

              {/* Important banner */}
              <div className="mx-5 sm:mx-6 mb-4 px-3 py-2.5 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                <span><span className="font-semibold">Important:</span> include your order number <span className="font-semibold">{orderRef}</span> in the payment reference so we can match your payment.</span>
              </div>

              {/* Other bank fields */}
              <div className="px-5 sm:px-6 pb-5 sm:pb-6 space-y-px">
                {bank ? (
                  [
                    { key: 'bank', label: 'Bank', value: bank.bank },
                    { key: 'account-name', label: 'Account Name', value: bank.accountName },
                    { key: 'bsb', label: 'BSB', value: bank.bsb },
                    { key: 'account-number', label: 'Account Number', value: bank.account },
                  ].map((row) => (
                    <div key={row.key} className="flex items-center justify-between gap-3 py-3 border-b border-border/50 last:border-b-0">
                      <span className="text-xs text-muted-foreground uppercase tracking-wide font-medium">{row.label}</span>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-semibold text-foreground tabular-nums truncate">{row.value}</span>
                        <CopyButton value={row.value} label={row.label} />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="space-y-3 animate-pulse py-2">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="flex items-center justify-between py-2">
                        <div className="h-3 w-24 rounded bg-muted" />
                        <div className="h-3 w-32 rounded bg-muted" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Order status timeline */}
        <div className="bg-white border border-border/60 rounded-xl p-5 sm:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-5">Order status</h2>
          {isCancelled ? (
            <div className="flex items-center gap-3 px-3 py-3 rounded-lg bg-red-50 border border-red-200">
              <XCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
              <p className="text-sm font-medium text-red-700">This order was cancelled.</p>
            </div>
          ) : (
            <ol className="space-y-0">
              {timeline.steps.map((step, i) => {
                const isLast = i === timeline.steps.length - 1;
                return (
                  <li key={step.key} className="flex gap-3 relative">
                    <div className="flex flex-col items-center">
                      <span
                        className={cn(
                          'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors flex-shrink-0 z-10',
                          step.state === 'done' && 'bg-primary text-primary-foreground',
                          step.state === 'current' && 'bg-amber-500 text-white ring-4 ring-amber-100 animate-pulse',
                          step.state === 'pending' && 'bg-muted text-muted-foreground border border-border',
                        )}
                      >
                        {step.state === 'done' ? <CheckCircle className="h-3.5 w-3.5" /> : i + 1}
                      </span>
                      {!isLast && (
                        <span className={cn('w-px flex-1 min-h-[24px]', step.state === 'done' ? 'bg-primary/40' : 'bg-border')} />
                      )}
                    </div>
                    <div className={cn('pb-5 -mt-0.5', isLast && 'pb-0')}>
                      <p className={cn('text-sm font-medium', step.state === 'pending' ? 'text-muted-foreground' : 'text-foreground')}>
                        {step.label}
                      </p>
                      {step.detail && (
                        <p className={cn('text-xs mt-0.5', step.state === 'current' ? 'text-amber-700' : 'text-muted-foreground')}>
                          {step.detail}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Order summary */}
        {lineItems.length > 0 && (
          <div className="bg-white border border-border/60 rounded-xl p-5 sm:p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Order summary</h2>
            <div className="space-y-3 mb-4">
              {lineItems.map((it, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <span className="bg-foreground/85 text-white text-[11px] font-semibold min-w-[22px] h-[22px] px-1 rounded-full flex items-center justify-center flex-shrink-0">
                    {it.quantity}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{it.name}</p>
                    {it.variation && <p className="text-xs text-muted-foreground truncate">{it.variation}</p>}
                  </div>
                  <p className="text-sm font-semibold text-foreground tabular-nums flex-shrink-0">A${parseFloat(it.total || '0').toFixed(2)}</p>
                </div>
              ))}
            </div>
            <div className="my-3 h-px bg-border/60" />
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="text-foreground tabular-nums">A${lineItemsSubtotal.toFixed(2)}</span>
              </div>
            </div>
            <div className="my-3 h-px bg-border/60" />
            <div className="flex justify-between items-end">
              <span className="text-base font-semibold text-foreground">Total to transfer</span>
              <div className="text-right">
                <span className="text-xs text-muted-foreground mr-2">AUD</span>
                <span className="text-xl font-bold text-foreground tabular-nums">{amountStr || `A$${lineItemsSubtotal.toFixed(2)}`}</span>
              </div>
            </div>
            {orderRef && <p className="text-[11px] text-muted-foreground text-right mt-1">Order number: {orderRef}</p>}
          </div>
        )}

        {/* Email confirmation reassurance */}
        <div className="flex items-start gap-3 text-sm text-muted-foreground px-1">
          <Mail className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
          <p>
            We&apos;ve sent these order details to{' '}
            {email ? <span className="font-medium text-foreground">{email}</span> : 'your email'}.
            If it doesn&apos;t arrive within a few minutes, check your spam folder or save these details before leaving this page.
          </p>
        </div>

        {/* Support card */}
        <div className="bg-muted/40 border border-border/60 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
              <HelpCircle className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground mb-1">Need help with your payment?</p>
              <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                If you&apos;ve already paid, entered the wrong reference, or have any other questions, contact support with your order number.
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={supportMailto}
                  className="inline-flex items-center justify-center h-8 px-3 text-xs rounded-md border border-border bg-white hover:bg-muted transition-colors gap-1.5"
                >
                  <Mail className="h-3 w-3" /> I&apos;ve made payment
                </a>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center h-8 px-3 text-xs rounded-md hover:bg-muted transition-colors text-muted-foreground"
                >
                  Contact support
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/products"
            className="flex-1 inline-flex items-center justify-center h-12 rounded-xl text-base font-semibold bg-primary text-primary-foreground shadow-lg hover:bg-primary/85 transition-all"
          >
            Continue Shopping
          </Link>
          <Link
            href="/contact"
            className="flex-1 inline-flex items-center justify-center h-12 rounded-xl text-base font-medium border border-border hover:bg-muted transition-all"
          >
            Contact Support
          </Link>
        </div>

        {/* RUO notice */}
        <p className="text-[11px] text-muted-foreground text-center leading-relaxed flex items-center justify-center gap-1.5 pt-2">
          <FlaskConical className="h-3 w-3" />
          Materials are supplied strictly for research use only and are not intended for human or animal consumption.
        </p>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}
