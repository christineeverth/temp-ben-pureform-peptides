export const PF_ORDER_STATUSES = [
  { value: 'pending', label: 'pending', className: 'bg-yellow-950/60 text-yellow-300 border border-yellow-800/50' },
  { value: 'confirmed', label: 'confirmed', className: 'bg-blue-950/60 text-blue-300 border border-blue-800/50' },
  { value: 'processing', label: 'processing', className: 'bg-cyan-950/60 text-cyan-300 border border-cyan-800/50' },
  { value: 'backorder', label: 'back order', className: 'bg-amber-950/70 text-amber-300 border border-amber-800/60' },
  { value: 'shipped', label: 'shipped', className: 'bg-purple-950/60 text-purple-300 border border-purple-800/50' },
  { value: 'delivered', label: 'delivered', className: 'bg-green-950/60 text-green-300 border border-green-800/50' },
  { value: 'cancelled', label: 'cancelled', className: 'bg-red-950/60 text-red-300 border border-red-800/50' },
] as const;

const PF_TO_WC: Record<string, string> = {
  pending: 'pending',
  confirmed: 'processing',
  processing: 'processing',
  backorder: 'processing',
  shipped: 'processing',
  delivered: 'completed',
  cancelled: 'cancelled',
};

const WC_TO_PF: Record<string, string> = {
  pending: 'pending',
  processing: 'confirmed',
  'on-hold': 'processing',
  completed: 'delivered',
  cancelled: 'cancelled',
  refunded: 'cancelled',
  failed: 'pending',
};

export function pfToWooStatus(pfStatus: string): string {
  return PF_TO_WC[pfStatus] ?? 'processing';
}

export function wooToPfStatus(wcStatus: string): string {
  return WC_TO_PF[wcStatus] ?? 'pending';
}

// ---------------------------------------------------------------------------
// Customer-facing "Order Received" page timeline
// ---------------------------------------------------------------------------

export type TimelineState = 'done' | 'current' | 'pending';

export interface TimelineStep {
  key: 'received' | 'awaiting-payment' | 'payment-confirmed' | 'processed' | 'dispatched';
  label: string;
  state: TimelineState;
  /** Sub-line shown under the step (e.g. the "Waiting for…" hint or tracking number). */
  detail?: string;
}

export interface OrderTimelineInput {
  wooStatus: string;
  pfOrderStatus: string | null;
  pfPaymentStatus: string | null;
  trackingNumber?: string | null;
}

export interface OrderTimeline {
  cancelled: boolean;
  steps: TimelineStep[];
}

/**
 * Maps the live admin order state (Woo status + our pf_* meta) onto the 5-step
 * customer timeline. Single source of truth so the success page and tests agree.
 *
 * Steps: Order received → Awaiting payment → Payment confirmed → Order processed → Dispatched
 */
export function mapOrderTimeline(input: OrderTimelineInput): OrderTimeline {
  const woo = (input.wooStatus ?? '').toLowerCase();
  const pf = (input.pfOrderStatus ?? '').toLowerCase();
  const pay = (input.pfPaymentStatus ?? '').toLowerCase();

  const cancelled = woo === 'cancelled' || woo === 'refunded' || pf === 'cancelled';

  // Payment is confirmed when admin marked it paid, or Woo moved past on-hold
  // into a fulfilment status (processing / completed).
  const paymentConfirmed =
    pay === 'paid' ||
    woo === 'processing' ||
    woo === 'completed' ||
    ['confirmed', 'processing', 'backorder', 'shipped', 'delivered'].includes(pf);

  // Order has been actively worked (picked/packed/etc).
  const orderProcessed = ['processing', 'backorder', 'shipped', 'delivered'].includes(pf) || woo === 'completed';

  const dispatched = ['shipped', 'delivered'].includes(pf);

  const steps: TimelineStep[] = [
    { key: 'received', label: 'Order received', state: 'done' },
    {
      key: 'awaiting-payment',
      label: 'Awaiting payment',
      state: paymentConfirmed ? 'done' : 'current',
      detail: paymentConfirmed ? undefined : 'Waiting for your bank transfer',
    },
    { key: 'payment-confirmed', label: 'Payment confirmed', state: paymentConfirmed ? 'done' : 'pending' },
    { key: 'processed', label: 'Order processed', state: orderProcessed ? 'done' : 'pending' },
    {
      key: 'dispatched',
      label: 'Dispatched',
      state: dispatched ? 'done' : 'pending',
      detail: dispatched && input.trackingNumber ? `Tracking: ${input.trackingNumber}` : undefined,
    },
  ];

  // Promote the first non-done step to "current" so there's always a focus point
  // (unless everything is done or the order is cancelled).
  if (!cancelled) {
    const firstPending = steps.find((s) => s.state === 'pending');
    const hasCurrent = steps.some((s) => s.state === 'current');
    if (!hasCurrent && firstPending) firstPending.state = 'current';
  }

  return { cancelled, steps };
}
