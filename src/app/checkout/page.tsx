'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ShieldCheck,
  Truck,
  Lock,
  Tag,
  X,
  CreditCard,
  PackageCheck,
  FlaskConical,
  Mail,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  AlertCircle,
  Loader2,
  ShoppingBag,
  Landmark,
} from 'lucide-react';
import { effectiveUnitPrice, useCart, type CartItem } from '@/contexts/CartContext';
import { savePendingPurchase, trackGoogleBeginCheckout } from '@/lib/googleTag';
import { normalizeAustralianPhone } from '@/lib/phone';
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT_RATE } from '@/lib/bundleDiscount';
import { cn } from '@/lib/utils';

interface CheckoutFormData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  address2: string;
  city: string;
  state: string;
  postcode: string;
  notes: string;
}

/**
 * Split a full name into first/last for the WooCommerce billing payload.
 * Last word(s) → lastName; single-word names get lastName "-" (Woo requires
 * a non-empty last name on some configs and "-" reads cleanly on the order).
 */
function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '-' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '-' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

interface CouponResult {
  code: string;
  discountType: 'percent' | 'fixed_cart' | 'fixed_product';
  amount: number;
}

function applyCoupon(cartTotal: number, coupon: CouponResult): number {
  if (coupon.discountType === 'percent') return cartTotal * (1 - coupon.amount / 100);
  return Math.max(0, cartTotal - coupon.amount);
}

const STEPS = ['Details', 'Shipping', 'Payment', 'Confirm'] as const;

const inputClass =
  'w-full h-11 px-4 rounded-md border border-border/80 bg-white text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition';

interface OrderSummaryContentProps {
  items: CartItem[];
  totalUnits: number;
  totalPrice: number;
  discountedTotal: number;
  finalTotal: number;
  shippingCost: number;
  freeShipping: boolean;
  shippingRemaining: number;
  shippingProgress: number;
  coupon: CouponResult | null;
  couponCode: string;
  couponError: string;
  couponLoading: boolean;
  onCouponCodeChange: (value: string) => void;
  onValidateCoupon: () => void;
  onRemoveCoupon: () => void;
  compact?: boolean;
}

/**
 * Top-level (stable identity) order summary. Hoisting this out of CheckoutPage
 * keeps the subtree from remounting on every parent render, so the coupon input
 * no longer loses focus while typing.
 */
function OrderSummaryContent({
  items,
  totalUnits,
  totalPrice,
  discountedTotal,
  finalTotal,
  shippingCost,
  freeShipping,
  shippingRemaining,
  shippingProgress,
  coupon,
  couponCode,
  couponError,
  couponLoading,
  onCouponCodeChange,
  onValidateCoupon,
  onRemoveCoupon,
  compact = false,
}: OrderSummaryContentProps) {
  return (
    <>
      {/* Items */}
      <div className="space-y-4 mb-5">
        {items.map((item) => (
          <div key={item.slug} className="flex items-center gap-4">
            <div className="relative w-16 h-16 flex-shrink-0">
              <div className="w-full h-full bg-white border border-border/60 rounded-lg overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.img} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
              </div>
              <span className="absolute -top-[10px] -right-[10px] bg-foreground/85 text-white text-[11px] font-semibold min-w-[21px] h-[21px] px-1 rounded-full flex items-center justify-center z-10 shadow-sm">
                {item.qty}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
            </div>
            <p className="text-sm font-semibold text-foreground tabular-nums flex-shrink-0">
              A${(effectiveUnitPrice(item) * item.qty).toFixed(2)}
            </p>
          </div>
        ))}
      </div>

      <div className="my-4 h-px bg-border/60" />

      {/* Discount code */}
      {coupon ? (
        <div className="flex items-center justify-between mb-4 p-3 bg-primary/5 border border-primary/20 rounded-lg">
          <div className="flex items-center gap-2 min-w-0">
            <Tag className="h-4 w-4 text-primary flex-shrink-0" />
            <span className="text-sm font-semibold text-primary truncate">{coupon.code.toUpperCase()}</span>
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              −{coupon.discountType === 'percent' ? `${coupon.amount}%` : `A$${coupon.amount.toFixed(2)}`}
            </span>
          </div>
          <button
            type="button"
            onClick={onRemoveCoupon}
            className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors flex items-center gap-1"
          >
            <X className="h-3 w-3" /> Remove
          </button>
        </div>
      ) : (
        <div className="flex gap-2 mb-4">
          <label htmlFor="coupon-code" className="sr-only">Discount code</label>
          <input
            id="coupon-code"
            type="text"
            placeholder="Discount code"
            value={couponCode}
            onChange={(e) => onCouponCodeChange(e.target.value.toUpperCase())}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onValidateCoupon(); } }}
            className={cn(inputClass, 'flex-1')}
            disabled={couponLoading}
          />
          <button
            type="button"
            className="h-11 px-5 rounded-md border border-border/80 text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50 flex items-center justify-center"
            disabled={!couponCode.trim() || couponLoading}
            onClick={onValidateCoupon}
          >
            {couponLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
          </button>
        </div>
      )}
      {couponError && <p className="text-xs text-destructive mb-3 -mt-2">{couponError}</p>}

      {/* Free shipping mini progress */}
      {shippingRemaining > 0 ? (
        <div className="mb-4 p-3 rounded-lg bg-muted/50 border border-border/40">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span className="flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5" />
              Add <span className="font-semibold text-foreground">A${shippingRemaining.toFixed(2)}</span> to unlock free shipping
            </span>
            <span className="tabular-nums">A${FREE_SHIPPING_THRESHOLD}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-border/60 overflow-hidden">
            <div
              className="h-full bg-primary/70 rounded-full transition-[width] duration-500 ease-out"
              style={{ width: `${shippingProgress}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="mb-4 p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs text-primary flex items-center gap-1.5 font-medium">
          <Truck className="h-3.5 w-3.5" /> Free shipping unlocked
        </div>
      )}

      {/* Totals */}
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal · {totalUnits} item{totalUnits !== 1 ? 's' : ''}</span>
          <span className="text-foreground tabular-nums">A${totalPrice.toFixed(2)}</span>
        </div>
        {coupon && (
          <div className="flex justify-between text-primary">
            <span>Discount ({coupon.code})</span>
            <span className="tabular-nums">−A${(totalPrice - discountedTotal).toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-muted-foreground">Shipping</span>
          <span className="text-foreground tabular-nums">
            {freeShipping ? 'Free' : `A$${shippingCost.toFixed(2)}`}
          </span>
        </div>
      </div>

      <div className="my-4 h-px bg-border/60" />

      <div className="flex justify-between items-end mb-1">
        <span className="text-base font-semibold text-foreground">Total</span>
        <div className="text-right">
          <span className="text-xs text-muted-foreground mr-2">AUD</span>
          <span className="text-2xl font-bold text-foreground tabular-nums">A${finalTotal.toFixed(2)}</span>
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground text-right">Final total shown in AUD, inclusive of any applicable taxes.</p>

      {!compact && (
        <div className="mt-7">
          <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">Checkout reassurance</h3>
          <div className="border border-border/60 rounded-xl p-5 space-y-4 bg-white/60">
            {[
              { icon: Lock, title: 'Secure checkout', body: 'Your order details are submitted over an encrypted connection.' },
              { icon: Truck, title: 'Tracked dispatch', body: 'Parcels are shipped via Australia Post Express with tracking where applicable.' },
              { icon: FlaskConical, title: 'Research-use materials only', body: 'Materials are supplied strictly for research and analytical purposes.' },
              { icon: PackageCheck, title: 'Carefully packed', body: 'Orders are prepared with handling and storage guidance where applicable.' },
              { icon: Mail, title: 'Confirmation by email', body: 'An order confirmation with payment instructions is sent to your inbox.' },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground leading-tight">{title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{body}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-4 flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5" />
            Need help with your order?{' '}
            <Link href="/contact" className="text-primary hover:underline font-medium">Contact support</Link>
          </p>
        </div>
      )}
    </>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, hydrated, totalPrice, totalUnits, clearCart } = useCart();

  const [formData, setFormData] = useState<CheckoutFormData>({
    fullName: '', email: '', phone: '',
    address: '', address2: '', city: '', state: '', postcode: '', notes: '',
  });

  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState<CouponResult | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [ruoAccepted, setRuoAccepted] = useState(false);
  const [showRuoError, setShowRuoError] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  // Card payments (CevGate) are hidden until CevGate enables the AUD currency
  // for the application. Set NEXT_PUBLIC_CARD_PAYMENTS_ENABLED=true to restore.
  const cardPaymentsEnabled = process.env.NEXT_PUBLIC_CARD_PAYMENTS_ENABLED === 'true';
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'bacs'>(cardPaymentsEnabled ? 'card' : 'bacs');

  // TikTok / Google: InitiateCheckout — fire once per mount, after cart hydration
  // so it works on hard loads (items come from localStorage in an effect).
  const initiateCheckoutFired = useRef(false);
  useEffect(() => {
    if (!hydrated || initiateCheckoutFired.current) return;
    if (items.length > 0) {
      initiateCheckoutFired.current = true;
      trackGoogleBeginCheckout(
        items.map((item) => ({
          item_id: item.slug,
          item_name: item.name,
          price: effectiveUnitPrice(item),
          quantity: item.qty,
        })),
        totalPrice,
      );
      window.ttq?.track('InitiateCheckout', { value: totalPrice, currency: 'AUD' });
      void fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'InitiateCheckout', value: totalPrice, currency: 'AUD' }),
      }).catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const discountedTotal = coupon ? applyCoupon(totalPrice, coupon) : totalPrice;
  const freeShipping = discountedTotal >= FREE_SHIPPING_THRESHOLD;
  const shippingCost = freeShipping ? 0 : SHIPPING_FLAT_RATE;
  const finalTotal = discountedTotal + shippingCost;

  const shippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - discountedTotal);
  const shippingProgress = Math.min(100, (discountedTotal / FREE_SHIPPING_THRESHOLD) * 100);

  // Visual-only progress indicator derived from form completeness
  const currentStep = useMemo(() => {
    const hasContact = !!formData.email;
    const hasDelivery = !!(
      formData.fullName && formData.address &&
      formData.city && formData.state && formData.postcode && formData.phone
    );
    if (!hasContact) return 0;
    if (!hasDelivery) return 1;
    if (!ruoAccepted) return 2;
    return 3;
  }, [formData, ruoAccepted]);

  function handleInput(field: keyof CheckoutFormData) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleValidateCoupon() {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError('');
    try {
      const res = await fetch('/api/validate-coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, cartTotal: totalPrice }),
      });
      const data = await res.json() as { error?: string } & Partial<CouponResult>;
      if (!res.ok) {
        setCouponError(data.error ?? 'Invalid coupon');
        setCoupon(null);
      } else {
        setCoupon(data as CouponResult);
      }
    } catch {
      setCouponError('Could not validate code. Check your connection.');
      setCoupon(null);
    } finally {
      setCouponLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;

    if (!ruoAccepted) {
      setShowRuoError(true);
      return;
    }

    const normalizedPhone = normalizeAustralianPhone(formData.phone);
    if (!normalizedPhone) {
      setPhoneError('Phone number is required');
      return;
    }
    if (!normalizedPhone.startsWith('+')) {
      setPhoneError('Enter a valid phone number, e.g. +61 400 000 000 or 0400 000 000');
      return;
    }
    setPhoneError('');
    // The bacs API needs firstName/lastName — split the single "Full name" field
    // on the first space (last word(s) → lastName; single-word names → "-").
    const { firstName, lastName } = splitFullName(formData.fullName);
    const checkoutFormData = {
      firstName,
      lastName,
      email: formData.email,
      phone: normalizedPhone,
      address: formData.address,
      address2: formData.address2,
      city: formData.city,
      state: formData.state,
      postcode: formData.postcode,
      notes: formData.notes,
    };

    setSubmitting(true);
    setError('');

    const payload = JSON.stringify({
      formData: checkoutFormData,
      items,
      couponCode: coupon?.code || '',
      shippingCost,
    });

    try {
      // Card → CevGate hosted checkout: create the session, then full redirect.
      if (paymentMethod === 'card') {
        const res = await fetch('/api/checkout/cevgate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        });
        const data = await res.json() as { error?: string; checkout_url?: string; orderNumber?: string; orderId?: number };
        if (!res.ok || data.error || !data.checkout_url) {
          throw new Error(data.error || 'Could not start card payment');
        }
        savePendingPurchase({
          orderNumber: data.orderNumber,
          total: finalTotal,
          shipping: shippingCost,
          items: items.map((item) => ({
            item_id: item.slug,
            item_name: item.name,
            price: effectiveUnitPrice(item),
            quantity: item.qty,
          })),
        });
        clearCart();
        // Leave our origin for CevGate's hosted page — must be a hard redirect.
        window.location.href = data.checkout_url;
        return;
      }

      const res = await fetch('/api/checkout/bacs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });
      const data = await res.json() as { error?: string; orderNumber?: string; orderId?: number };
      if (!res.ok || data.error) throw new Error(data.error || 'Could not place order');

      savePendingPurchase({
        orderNumber: data.orderNumber,
        total: finalTotal,
        shipping: shippingCost,
        items: items.map((item) => ({
          item_id: item.slug,
          item_name: item.name,
          price: effectiveUnitPrice(item),
          quantity: item.qty,
        })),
      });
      clearCart();
      router.push(
        `/checkout/success?order=${data.orderNumber}` +
        (data.orderId ? `&id=${data.orderId}` : '') +
        `&email=${encodeURIComponent(formData.email)}&total=${finalTotal.toFixed(2)}`,
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unexpected error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // Wait for cart hydration before deciding empty vs. populated, so users with
  // items in localStorage don't see an "empty cart" flash on hard load.
  if (!hydrated) {
    return <div className="min-h-screen bg-white" aria-busy="true" />;
  }

  // Empty cart state
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-4 px-4">
        <ShoppingBag className="h-12 w-12 text-muted-foreground" />
        <p className="text-muted-foreground">Your cart is empty</p>
        <Link
          href="/products"
          className="inline-flex items-center justify-center h-11 px-6 rounded-xl text-sm font-semibold bg-primary text-primary-foreground shadow-lg hover:bg-primary/85 transition-all"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  const placeOrderLabel = paymentMethod === 'card'
    ? `Pay by Card — A$${finalTotal.toFixed(2)}`
    : `Place Order — A$${finalTotal.toFixed(2)}`;

  const summaryProps: OrderSummaryContentProps = {
    items,
    totalUnits,
    totalPrice,
    discountedTotal,
    finalTotal,
    shippingCost,
    freeShipping,
    shippingRemaining,
    shippingProgress,
    coupon,
    couponCode,
    couponError,
    couponLoading,
    onCouponCodeChange: setCouponCode,
    onValidateCoupon: () => { void handleValidateCoupon(); },
    onRemoveCoupon: () => { setCoupon(null); setCouponCode(''); },
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Top header */}
      <div className="border-b border-border/50 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/70 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 sm:py-5 flex items-center justify-between">
          <Link href="/" className="flex items-center justify-center">
            <span className="font-display text-2xl md:text-3xl font-bold tracking-tight text-foreground">pureform</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5" /> Secure checkout
            </span>
            <Link href="/products" className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
              <ArrowLeft className="h-4 w-4" /> Go to Shop
            </Link>
          </div>
        </div>

        {/* Progress indicator (visual only) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pb-4">
          <ol aria-label="Checkout progress" className="flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-medium">
            {STEPS.map((label, i) => {
              const active = i <= currentStep;
              const isCurrent = i === currentStep;
              const isComplete = i < currentStep;
              return (
                <li
                  key={label}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0"
                >
                  <span
                    className={cn(
                      'flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold transition-colors duration-300',
                      active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {isComplete ? (
                      <>
                        <CheckCircle className="h-3 w-3" />
                        <span className="sr-only">completed</span>
                      </>
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span
                    className={cn(
                      'truncate transition-colors',
                      isCurrent ? 'text-foreground font-semibold' : active ? 'text-foreground/80' : 'text-muted-foreground',
                    )}
                  >
                    {label}
                  </span>
                  {i < STEPS.length - 1 && (
                    <span
                      className={cn(
                        'flex-1 h-px transition-colors duration-300',
                        i < currentStep ? 'bg-primary' : 'bg-border',
                      )}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Mobile collapsible order summary */}
      <div className="lg:hidden border-b border-border/50 bg-muted/40">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-sm"
          aria-expanded={mobileSummaryOpen}
        >
          <span className="flex items-center gap-2 text-primary font-medium">
            <ShoppingBag className="h-4 w-4" />
            {mobileSummaryOpen ? 'Hide order summary' : 'Show order summary'}
            {mobileSummaryOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
          <span className="font-semibold text-foreground tabular-nums">A${finalTotal.toFixed(2)}</span>
        </button>
        {mobileSummaryOpen && (
          <div className="px-4 pb-5">
            <OrderSummaryContent {...summaryProps} compact />
          </div>
        )}
      </div>

      <form id="checkout-form" onSubmit={handleSubmit} className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr]">
          {/* Left column — form */}
          <div className="px-4 sm:px-8 lg:px-12 xl:px-16 py-8 lg:py-12 pb-32 lg:pb-12">
            {/* Contact */}
            <section className="mb-8">
              <h2 className="font-display text-[1.35rem] font-bold mb-1 text-foreground">Contact</h2>
              <p className="text-sm text-muted-foreground mb-4">
                We&apos;ll use this to send your order updates and payment instructions.
              </p>
              <div className="space-y-3">
                <label htmlFor="email" className="sr-only">Email address</label>
                <input id="email" type="email" inputMode="email" required placeholder="Email address *" value={formData.email} onChange={handleInput('email')} className={inputClass} autoComplete="email" />
              </div>
            </section>

            {/* Delivery */}
            <section className="mb-8">
              <h2 className="font-display text-[1.35rem] font-bold mb-1 text-foreground">Delivery</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Australian delivery address. Used by Australia Post for dispatch.
              </p>
              <div className="space-y-3">
                <label htmlFor="fullName" className="sr-only">Full name</label>
                <input id="fullName" type="text" required placeholder="Full name *" value={formData.fullName} onChange={handleInput('fullName')} className={inputClass} autoComplete="name" />
                <div>
                  <label htmlFor="address" className="sr-only">Address</label>
                  <input id="address" type="text" required placeholder="Address *" value={formData.address} onChange={handleInput('address')} className={inputClass} autoComplete="address-line1" />
                  <p className="text-xs text-muted-foreground mt-1.5 ml-1">e.g. 21 George St or Unit 3/45 George St</p>
                </div>
                <label htmlFor="address2" className="sr-only">Apartment, suite, etc. (optional)</label>
                <input id="address2" type="text" placeholder="Apartment, suite, etc. (optional)" value={formData.address2} onChange={handleInput('address2')} className={inputClass} autoComplete="address-line2" />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="col-span-2 sm:col-span-1">
                    <label htmlFor="city" className="sr-only">City / Suburb</label>
                    <input id="city" type="text" required placeholder="City / Suburb *" value={formData.city} onChange={handleInput('city')} className={inputClass} autoComplete="address-level2" />
                  </div>
                  <div>
                    <label htmlFor="state" className="sr-only">State</label>
                    <select id="state" required value={formData.state} onChange={handleInput('state')} className={inputClass} autoComplete="address-level1">
                      <option value="">State *</option>
                      {['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="postcode" className="sr-only">Postcode</label>
                    <input id="postcode" type="text" inputMode="numeric" required placeholder="Postcode *" maxLength={4} value={formData.postcode} onChange={handleInput('postcode')} className={inputClass} autoComplete="postal-code" />
                  </div>
                </div>
                <label htmlFor="phone" className="sr-only">Phone</label>
                <input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  required
                  placeholder="Phone *"
                  value={formData.phone}
                  onChange={(e) => { handleInput('phone')(e); if (phoneError) setPhoneError(''); }}
                  className={cn(inputClass, phoneError && 'border-destructive')}
                  autoComplete="tel"
                  aria-describedby={phoneError ? 'phone-error' : undefined}
                />
                {phoneError && <p id="phone-error" className="text-xs text-destructive">{phoneError}</p>}
                <p className="text-xs text-muted-foreground">Used only for delivery updates from Australia Post.</p>
              </div>
            </section>

            {/* Shipping method */}
            <section className="mb-8">
              <h2 className="font-display text-[1.35rem] font-bold mb-1 text-foreground">Shipping method</h2>
              <p className="text-sm text-muted-foreground mb-4">Single shipping option for Australian dispatch.</p>
              <div className="border-2 border-primary rounded-xl p-4 bg-primary/5 transition-all duration-300 hover:bg-primary/[0.07]">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-5 h-5 rounded-full border-2 border-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">Australia Post Express</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Tracking number provided. Orders are packed securely before dispatch.</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                    {freeShipping ? 'Free' : `A$${shippingCost.toFixed(2)}`}
                  </span>
                </div>
              </div>
            </section>

            {/* Payment */}
            <section className="mb-8">
              <h2 className="font-display text-[1.35rem] font-bold mb-1 text-foreground">Payment</h2>
              <p className="text-sm text-muted-foreground mb-4 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" /> All order details are submitted over a secure connection.
              </p>
              <div className="space-y-3">
                {/* Credit/Debit Card via CevGate — hidden until CevGate enables AUD */}
                {cardPaymentsEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  aria-pressed={paymentMethod === 'card'}
                  className={cn(
                    'w-full text-left rounded-xl overflow-hidden transition-colors',
                    paymentMethod === 'card' ? 'border-2 border-primary bg-primary/5' : 'border border-border/70 bg-white hover:border-primary/40',
                  )}
                >
                  <div className="p-4 flex items-start gap-3">
                    <div className={cn(
                      'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5',
                      paymentMethod === 'card' ? 'border-primary' : 'border-muted-foreground/40',
                    )}>
                      {paymentMethod === 'card' && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <CreditCard className="h-4 w-4 text-primary" />
                        <span className="font-semibold text-foreground text-sm">Credit / Debit Card</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Pay securely by card in AUD on our payment provider&apos;s page. You&apos;ll be redirected to complete payment, then returned here.
                      </p>
                    </div>
                  </div>
                  {paymentMethod === 'card' && (
                    <div className="px-4 py-3 border-t border-primary/20 bg-white/60 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1"><Lock className="h-3 w-3 text-primary" /> 3-D Secure</span>
                      <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-primary" /> Encrypted checkout</span>
                      <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-primary" /> Instant confirmation</span>
                    </div>
                  )}
                </button>
                )}

                {/* Direct Bank Transfer */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bacs')}
                  aria-pressed={paymentMethod === 'bacs'}
                  className={cn(
                    'w-full text-left rounded-xl overflow-hidden transition-colors',
                    paymentMethod === 'bacs' ? 'border-2 border-primary bg-primary/5' : 'border border-border/70 bg-white hover:border-primary/40',
                  )}
                >
                  <div className="p-4 flex items-start gap-3">
                    <div className={cn(
                      'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5',
                      paymentMethod === 'bacs' ? 'border-primary' : 'border-muted-foreground/40',
                    )}>
                      {paymentMethod === 'bacs' && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Landmark className="h-4 w-4 text-primary" />
                        <span className="font-semibold text-foreground text-sm">Direct Bank Transfer (EFT)</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        After placing your order, bank transfer details will be shown on screen and emailed to you. Transfer the exact amount using your <strong className="text-foreground">order number as the reference</strong>. Your order will be processed once payment is confirmed.
                      </p>
                    </div>
                  </div>
                  {paymentMethod === 'bacs' && (
                    <div className="px-4 py-3 border-t border-primary/20 bg-white/60 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-primary" /> Secure submission</span>
                      <span className="flex items-center gap-1"><Mail className="h-3 w-3 text-primary" /> Instructions emailed</span>
                      <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-primary" /> Order confirmation</span>
                    </div>
                  )}
                </button>
              </div>
            </section>

            {/* Order notes (optional, collapsible) */}
            <section className="mb-8">
              <details className="group">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5 select-none">
                  <ChevronDown className="h-4 w-4 group-open:rotate-180 transition-transform" />
                  Add order notes (optional)
                </summary>
                <div className="mt-3">
                  <label htmlFor="notes" className="sr-only">Order notes</label>
                  <textarea
                    id="notes"
                    placeholder="Delivery notes or order instructions…"
                    value={formData.notes}
                    onChange={handleInput('notes')}
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-md border border-border/80 bg-white text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition resize-y"
                  />
                </div>
              </details>
            </section>

            {error && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 mb-6">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {/* RUO Agreement + Place Order */}
            <section>
              <div
                className={cn(
                  'border rounded-xl p-4 mb-4 transition-colors',
                  showRuoError && !ruoAccepted ? 'border-destructive/60 bg-destructive/5' : 'border-border/70 bg-muted/30',
                )}
              >
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ruoAccepted}
                    onChange={(e) => { setRuoAccepted(e.target.checked); if (e.target.checked) setShowRuoError(false); }}
                    className="mt-0.5 h-4 w-4 rounded border-input text-primary focus:ring-primary/40"
                    aria-invalid={showRuoError && !ruoAccepted}
                    aria-describedby={showRuoError && !ruoAccepted ? 'ruo-error' : undefined}
                  />
                  <span className="text-sm text-foreground leading-relaxed">
                    I understand these materials are supplied strictly for{' '}
                    <span className="font-semibold">research use only</span> and are not intended for human or animal consumption.
                  </span>
                </label>
                {showRuoError && !ruoAccepted && (
                  <p id="ruo-error" className="mt-2 ml-7 text-xs text-destructive flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5" /> Please confirm to place your order.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="hidden lg:flex w-full h-12 items-center justify-center gap-2 rounded-xl text-base font-semibold tracking-wide bg-primary text-primary-foreground shadow-lg hover:bg-primary/85 hover:shadow-xl transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <><Loader2 className="h-5 w-5 animate-spin" /> Placing order…</>
                ) : (
                  <><Lock className="h-4 w-4" /> {placeOrderLabel}</>
                )}
              </button>
              <p className="hidden lg:block text-[11px] text-muted-foreground text-center mt-3">
                By placing this order you agree to our{' '}
                <Link href="/terms-of-service" className="underline hover:text-foreground">Terms</Link> and{' '}
                <Link href="/privacy-policy" className="underline hover:text-foreground">Privacy Policy</Link>.
              </p>
            </section>
          </div>

          {/* Right column — order summary (sticky on desktop) */}
          <aside className="hidden lg:block bg-muted/40 border-l border-border/50">
            <div className="sticky top-[120px] px-8 lg:px-10 xl:px-12 py-10">
              <h2 className="font-display text-[1.35rem] font-bold mb-1 text-foreground">Order summary</h2>
              <p className="text-sm text-muted-foreground mb-6">Review your items before completing your order.</p>
              <OrderSummaryContent {...summaryProps} />
            </div>
          </aside>
        </div>
      </form>

      {/* Sticky mobile Place Order bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border/60 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85 px-4 py-3 shadow-[0_-4px_20px_-8px_rgba(0,0,0,0.12)]">
        <button
          type="submit"
          form="checkout-form"
          disabled={submitting}
          className="w-full h-12 flex items-center justify-center gap-2 rounded-xl text-base font-semibold tracking-wide bg-primary text-primary-foreground shadow-lg hover:bg-primary/85 transition-all disabled:opacity-60"
        >
          {submitting ? (
            <><Loader2 className="h-5 w-5 animate-spin" /> Placing order…</>
          ) : (
            <><Lock className="h-4 w-4" /> {placeOrderLabel}</>
          )}
        </button>
        <p className="text-[10px] text-muted-foreground text-center mt-1.5">
          Research use only · Secure checkout · AUD
        </p>
      </div>
    </div>
  );
}
