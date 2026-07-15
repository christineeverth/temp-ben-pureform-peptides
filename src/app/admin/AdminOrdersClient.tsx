'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, Check, Phone, MapPin, Package, Loader2 } from 'lucide-react';
import type { WCOrder } from './page';
import { PF_ORDER_STATUSES, wooToPfStatus } from '@/lib/orderStatus';

// ── Status options ────────────────────────────────────────────────────────────

const PAYMENT_STATUS_OPTIONS = [
  { value: 'unpaid',    label: 'unpaid',    className: 'bg-orange-950/60 text-orange-300 border border-orange-800/50' },
  { value: 'paid',      label: 'paid',      className: 'bg-green-950/60 text-green-300 border border-green-800/50' },
  { value: 'refunded',  label: 'refunded',  className: 'bg-gray-800/80 text-gray-400 border border-gray-700/50' },
] as const;

// ── Helpers ───────────────────────────────────────────────────────────────────

function wcToPaymentStatus(wcStatus: string): string {
  if (wcStatus === 'processing' || wcStatus === 'completed') return 'paid';
  if (wcStatus === 'refunded') return 'refunded';
  return 'unpaid';
}

function getTracking(order: WCOrder): string {
  return order.meta_data.find((m) => m.key === 'pf_tracking_number')?.value ?? '';
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true });
  return `${date}, ${time}`;
}

function formatOptionalDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return iso;
  return formatDateTime(d.toISOString());
}

// ── Custom StatusDropdown ─────────────────────────────────────────────────────

interface StatusOption {
  value: string;
  label: string;
  className: string;
}

function StatusDropdown({
  value,
  options,
  onChange,
  disabled,
}: {
  value: string;
  options: readonly StatusOption[];
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const current = options.find((o) => o.value === value);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        className={`flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full text-xs font-medium border transition-opacity ${
          current?.className ?? 'bg-gray-800 text-gray-400 border-gray-700'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:opacity-80'}`}
      >
        {current?.label ?? value}
        <ChevronDown className="w-3.5 h-3.5 opacity-70" />
      </button>

      {open && !disabled && (
        <div className="absolute top-full mt-1 left-0 z-50 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl overflow-hidden min-w-[160px]">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-gray-800 transition-colors text-left"
            >
              {value === opt.value ? (
                <Check className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              ) : (
                <span className="w-3.5 shrink-0" />
              )}
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${opt.className}`}>
                {opt.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Row state ─────────────────────────────────────────────────────────────────

interface OrderRowState {
  pfStatus: string;
  paymentStatus: string;
  tracking: string;
  trackingExpanded: boolean;
  trackingLookup: TrackingLookupState;
  cancellationReason: string;
  statusSaving: boolean;
  paymentSaving: boolean;
  trackingSaving: boolean;
  trackingError: string;
  cancellationSaving: boolean;
}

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
  updatedAt: string | null;
  estimatedDeliveryDate: string | null;
  service: string;
  productSubType: string;
  progressPercentage: number | null;
  currentMilestone: string;
  events: TrackingEvent[];
  externalUrl: string;
}

interface TrackingLookupState {
  loading: boolean;
  error: string;
  result?: TrackingResult;
  externalUrl?: string;
}

function buildInitialState(orders: WCOrder[]): Record<number, OrderRowState> {
  return Object.fromEntries(
    orders.map((o) => {
      const pfStatus =
        o.meta_data.find((m) => m.key === 'pf_order_status')?.value ?? wooToPfStatus(o.status);
      const paymentStatus =
        o.meta_data.find((m) => m.key === 'pf_payment_status')?.value ?? wcToPaymentStatus(o.status);
      const cancellationReason =
        o.meta_data.find((m) => m.key === 'pf_cancellation_reason')?.value ?? '';
      return [
        o.id,
        {
          pfStatus,
          paymentStatus,
          tracking: getTracking(o),
          trackingExpanded: false,
          trackingLookup: { loading: false, error: '' },
          cancellationReason,
          statusSaving: false,
          paymentSaving: false,
          trackingSaving: false,
          trackingError: '',
          cancellationSaving: false,
        },
      ];
    }),
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  orders: WCOrder[];
  hideHeader?: boolean;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function AdminOrdersClient({ orders, hideHeader = false }: Props) {
  const router = useRouter();
  const [rowState, setRowState] = useState<Record<number, OrderRowState>>(() =>
    buildInitialState(orders),
  );

  function patchRow(id: number, patch: Partial<OrderRowState>) {
    setRowState((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  }

  async function handleSignOut() {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  }

  // ── Status change ─────────────────────────────────────────────────────────

  const handleStatusChange = useCallback(
    async (id: number, pfStatus: string) => {
      patchRow(id, { pfStatus, statusSaving: true });
      try {
        const row = rowState[id];
        await fetch(`/api/admin/orders/${id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pfStatus, cancellationReason: row?.cancellationReason }),
        });
      } catch { /* non-critical */ } finally {
        patchRow(id, { statusSaving: false });
      }
    },
    [rowState],
  );

  // ── Payment status change ─────────────────────────────────────────────────

  const handlePaymentStatusChange = useCallback(
    async (id: number, paymentStatus: string) => {
      patchRow(id, { paymentStatus, paymentSaving: true });
      try {
        await fetch(`/api/admin/orders/${id}/payment-status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentStatus }),
        });
      } catch { /* non-critical */ } finally {
        patchRow(id, { paymentSaving: false });
      }
    },
    [],
  );

  // ── Cancellation reason save ──────────────────────────────────────────────

  const handleCancellationReasonSave = useCallback(
    async (id: number) => {
      const row = rowState[id];
      if (!row) return;
      patchRow(id, { cancellationSaving: true });
      try {
        await fetch(`/api/admin/orders/${id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pfStatus: row.pfStatus, cancellationReason: row.cancellationReason }),
        });
      } catch { /* non-critical */ } finally {
        patchRow(id, { cancellationSaving: false });
      }
    },
    [rowState],
  );

  // ── Tracking save ─────────────────────────────────────────────────────────

  const handleTrackingSave = useCallback(
    async (id: number) => {
      const row = rowState[id];
      if (!row) return;
      const tracking = row.tracking.trim();
      if (!tracking) {
        patchRow(id, { trackingError: 'Tracking number required' });
        return;
      }
      patchRow(id, { trackingSaving: true, trackingError: '' });
      try {
        const res = await fetch(`/api/admin/orders/${id}/tracking`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tracking, carrier: 'Australia Post' }),
        });
        if (!res.ok) {
          const body = await res.json() as { error?: string };
          patchRow(id, { trackingError: body.error ?? 'Save failed' });
        }
      } catch {
        patchRow(id, { trackingError: 'Network error' });
      } finally {
        patchRow(id, { trackingSaving: false });
      }
    },
    [rowState],
  );

  const handleTrackingStatusToggle = useCallback(
    async (id: number) => {
      const row = rowState[id];
      if (!row) return;

      const expanded = !row.trackingExpanded;
      patchRow(id, { trackingExpanded: expanded });
      if (!expanded || row.trackingLookup.loading || row.trackingLookup.result || !row.tracking.trim()) {
        return;
      }

      patchRow(id, { trackingLookup: { loading: true, error: '' } });
      try {
        const res = await fetch(`/api/admin/orders/${id}/tracking-status`, { method: 'GET' });
        const body = await res.json() as {
          tracking?: TrackingResult;
          error?: string;
          externalUrl?: string;
        };
        if (!res.ok || !body.tracking) {
          patchRow(id, {
            trackingLookup: {
              loading: false,
              error: body.error ?? 'Tracking lookup failed',
              externalUrl: body.externalUrl,
            },
          });
          return;
        }
        patchRow(id, { trackingLookup: { loading: false, error: '', result: body.tracking } });
      } catch {
        patchRow(id, { trackingLookup: { loading: false, error: 'Network error' } });
      }
    },
    [rowState],
  );

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className={`${hideHeader ? '' : 'min-h-screen'} bg-gray-950 text-gray-100`}>
      {/* Standalone header (hidden when embedded in AdminShell) */}
      {!hideHeader && (
        <header className="sticky top-0 z-10 bg-gray-900 border-b border-gray-800 px-4 sm:px-6 py-3 flex items-center justify-between">
          <h1 className="text-base font-semibold text-gray-100">Admin — Orders</h1>
          <button
            onClick={handleSignOut}
            className="bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-gray-100 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors border border-gray-700"
          >
            Sign Out
          </button>
        </header>
      )}

      {/* ── Order cards ── */}
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        {orders.map((order) => {
          const row = rowState[order.id];
          if (!row) return null;
          const couponCode = order.coupon_lines?.[0]?.code?.toUpperCase();
          const isCancelled = row.pfStatus === 'cancelled';

          return (
            <div
              key={order.id}
              className="bg-gray-900 border border-gray-800 rounded-2xl p-5 sm:p-6"
            >
              <div className="flex flex-col lg:flex-row gap-6">

                {/* ── Left: Order info ── */}
                <div className="flex-1 min-w-0">
                  {/* Header: order number + total + coupon badge */}
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="font-mono text-gray-100 font-bold text-base">{order.number}</span>
                    <span className="text-gray-200 font-semibold">AUD {order.total}</span>
                    {couponCode && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-gray-600 text-gray-400 flex items-center gap-1">
                        <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                          <line x1="7" y1="7" x2="7.01" y2="7" />
                        </svg>
                        {couponCode}
                      </span>
                    )}
                  </div>

                  {/* Customer details */}
                  <div className="space-y-1 mb-4">
                    <p className="text-gray-100 font-medium">
                      {order.billing.first_name} {order.billing.last_name}
                    </p>
                    <p className="text-gray-400 text-sm">{order.billing.email}</p>
                    {order.billing.phone && (
                      <p className="text-gray-400 text-sm flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        {order.billing.phone}
                      </p>
                    )}
                    <p className="text-gray-500 text-sm">{formatDateTime(order.date_created)}</p>
                    {(order.billing.address_1 || order.billing.city) && (
                      <p className="text-gray-500 text-sm flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          {[order.billing.address_1, order.billing.city, order.billing.state, order.billing.postcode]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </p>
                    )}
                  </div>

                  {/* Items ordered */}
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wide font-medium mb-2 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5" />
                      Items Ordered
                    </p>
                    <div className="space-y-1">
                      {order.line_items.map((item, i) => (
                        <div key={i} className="flex items-start justify-between gap-4 text-sm">
                          <span className="text-gray-300 leading-snug">
                            {item.name} × {item.quantity}
                          </span>
                          {item.total && (
                            <span className="text-gray-400 shrink-0 tabular-nums">${item.total}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── Right: Controls ── */}
                <div className="lg:w-72 flex flex-col gap-4 lg:border-l lg:border-gray-800 lg:pl-6">

                  {/* Status dropdowns */}
                  <div className="flex flex-wrap gap-2 items-center">
                    <StatusDropdown
                      value={row.pfStatus}
                      options={PF_ORDER_STATUSES}
                      onChange={(v) => { void handleStatusChange(order.id, v); }}
                      disabled={row.statusSaving}
                    />
                    <StatusDropdown
                      value={row.paymentStatus}
                      options={PAYMENT_STATUS_OPTIONS}
                      onChange={(v) => { void handlePaymentStatusChange(order.id, v); }}
                      disabled={row.paymentSaving}
                    />
                    {(row.statusSaving || row.paymentSaving) && (
                      <Loader2 className="w-4 h-4 text-gray-500 animate-spin" />
                    )}
                  </div>

                  {/* Cancellation reason (shown when cancelled) */}
                  {isCancelled && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs text-gray-400 font-medium">Cancellation Reason</label>
                      <textarea
                        value={row.cancellationReason}
                        onChange={(e) => patchRow(order.id, { cancellationReason: e.target.value })}
                        onBlur={() => { void handleCancellationReasonSave(order.id); }}
                        placeholder="Enter reason for cancellation..."
                        rows={3}
                        className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-blue-600 placeholder:text-gray-600"
                      />
                      {row.cancellationSaving && (
                        <p className="text-xs text-blue-400 animate-pulse">Saving…</p>
                      )}
                    </div>
                  )}

                  {/* Tracking number */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-gray-400 font-medium flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="1" y="3" width="15" height="13" rx="1" />
                        <path d="M16 8h4l3 5v3h-7V8z" /><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
                      </svg>
                      Tracking Number
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={row.tracking}
                        onChange={(e) => patchRow(order.id, {
                          tracking: e.target.value,
                          trackingError: '',
                          trackingLookup: { loading: false, error: '' },
                          trackingExpanded: false,
                        })}
                        placeholder="Enter tracking number..."
                        className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm flex-1 focus:outline-none focus:ring-1 focus:ring-blue-600 placeholder:text-gray-600"
                      />
                      <button
                        onClick={() => { void handleTrackingSave(order.id); }}
                        disabled={row.trackingSaving}
                        className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg px-3 py-2 text-sm font-medium transition-colors shrink-0"
                      >
                        {row.trackingSaving ? '…' : 'Save'}
                      </button>
                    </div>
                    {row.trackingError && (
                      <p className="text-red-400 text-xs">{row.trackingError}</p>
                    )}
                    {row.tracking && (
                      <a
                        href={`https://auspost.com.au/mypost/track/#/search?search=${encodeURIComponent(row.tracking)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:underline flex items-center gap-1"
                      >
                        Track on Australia Post →
                      </a>
                    )}
                    {row.tracking && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => { void handleTrackingStatusToggle(order.id); }}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-700 px-2.5 py-1.5 text-xs font-medium text-gray-300 hover:bg-gray-800"
                          >
                            {row.trackingExpanded ? 'Hide tracking history' : 'Show tracking status'}
                          </button>
                        </div>

                        {row.trackingLookup.result && !row.trackingExpanded && (
                          <p className="rounded-lg bg-gray-800/70 px-3 py-2 text-xs text-gray-300">
                            Current: <span className="font-semibold text-gray-100">{row.trackingLookup.result.status}</span>
                          </p>
                        )}

                        {row.trackingExpanded && (
                          <div className="rounded-xl border border-gray-800 bg-gray-950/70 p-3">
                            {row.trackingLookup.loading && (
                              <p className="flex items-center gap-2 text-xs text-gray-400">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Loading Australia Post status...
                              </p>
                            )}
                            {row.trackingLookup.error && (
                              <div className="space-y-2">
                                <p className="text-xs text-amber-300">{row.trackingLookup.error}</p>
                                {row.trackingLookup.externalUrl && (
                                  <a href={row.trackingLookup.externalUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:underline">
                                    Open on Australia Post
                                  </a>
                                )}
                              </div>
                            )}
                            {row.trackingLookup.result && (
                              <div className="space-y-3">
                                <div>
                                  <p className="text-xs uppercase tracking-wide text-gray-500">Current Status</p>
                                  <p className="text-sm font-semibold text-gray-100">{row.trackingLookup.result.status}</p>
                                  <p className="text-xs text-gray-500">
                                    {[
                                      row.trackingLookup.result.currentMilestone,
                                      formatOptionalDateTime(row.trackingLookup.result.updatedAt),
                                    ].filter(Boolean).join(' • ')}
                                  </p>
                                  {row.trackingLookup.result.estimatedDeliveryDate && (
                                    <p className="mt-1 text-xs text-green-300">
                                      Expected: {formatOptionalDateTime(row.trackingLookup.result.estimatedDeliveryDate)}
                                    </p>
                                  )}
                                </div>
                                <div className="space-y-2 border-l border-gray-700 pl-3">
                                  {row.trackingLookup.result.events.length > 0 ? row.trackingLookup.result.events.map((event, index) => (
                                    <div key={`${event.eventCode}-${event.dateTime}-${index}`} className="relative">
                                      <span className="absolute -left-[1.05rem] top-1.5 h-2 w-2 rounded-full bg-blue-400" />
                                      <p className="text-xs font-semibold text-gray-200">{event.description}</p>
                                      <p className="text-[11px] text-gray-500">
                                        {[event.location, formatOptionalDateTime(event.dateTime)].filter(Boolean).join(' • ')}
                                      </p>
                                    </div>
                                  )) : (
                                    <p className="text-xs text-gray-500">No tracking events yet.</p>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                </div>
              </div>
            </div>
          );
        })}

        {orders.length === 0 && (
          <p className="text-center text-gray-500 py-16">No orders found.</p>
        )}
      </div>
    </div>
  );
}
