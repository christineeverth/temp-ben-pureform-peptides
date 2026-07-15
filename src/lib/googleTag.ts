'use client';

export interface GoogleTagItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  item_variant?: string;
}

interface PurchasePayload {
  orderNumber?: string;
  total: number;
  shipping?: number;
  items: GoogleTagItem[];
}

const PENDING_PURCHASE_KEY = 'pureform_pending_purchase';
const GOOGLE_PURCHASE_TRACKED_PREFIX = 'pureform_google_purchase_tracked:';

function canTrack() {
  return typeof window !== 'undefined' && typeof window.gtag === 'function';
}

export function trackGoogleEvent(eventName: string, params: Record<string, unknown>) {
  if (!canTrack()) return;
  window.gtag?.('event', eventName, params);
}

export function trackGoogleViewItem(item: GoogleTagItem) {
  trackGoogleEvent('view_item', {
    currency: 'AUD',
    value: item.price * item.quantity,
    items: [item],
  });
}

export function trackGoogleAddToCart(item: GoogleTagItem) {
  trackGoogleEvent('add_to_cart', {
    currency: 'AUD',
    value: item.price * item.quantity,
    items: [item],
  });
}

export function trackGoogleBeginCheckout(items: GoogleTagItem[], value: number) {
  trackGoogleEvent('begin_checkout', {
    currency: 'AUD',
    value,
    items,
  });
}

export function trackGooglePurchase(payload: PurchasePayload) {
  trackGoogleEvent('purchase', {
    transaction_id: payload.orderNumber,
    currency: 'AUD',
    value: payload.total,
    shipping: payload.shipping ?? 0,
    items: payload.items,
  });
}

export function savePendingPurchase(payload: PurchasePayload) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(PENDING_PURCHASE_KEY, JSON.stringify(payload));
}

export function loadPendingPurchase(): PurchasePayload | null {
  if (typeof window === 'undefined') return null;
  const raw = sessionStorage.getItem(PENDING_PURCHASE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PurchasePayload;
  } catch {
    return null;
  }
}

export function clearPendingPurchase() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(PENDING_PURCHASE_KEY);
}

export function hasTrackedGooglePurchase(orderNumber: string) {
  if (typeof window === 'undefined' || !orderNumber) return false;
  return sessionStorage.getItem(`${GOOGLE_PURCHASE_TRACKED_PREFIX}${orderNumber}`) === '1';
}

export function markGooglePurchaseTracked(orderNumber: string) {
  if (typeof window === 'undefined' || !orderNumber) return;
  sessionStorage.setItem(`${GOOGLE_PURCHASE_TRACKED_PREFIX}${orderNumber}`, '1');
}
