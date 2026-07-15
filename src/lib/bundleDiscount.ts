/**
 * Bundle & Save discount tiers — single source of truth for DISPLAY and SERVER math.
 *
 * Mirrors the reference design exactly. Tiers are step-functions on quantity:
 *   qty >= 10 → 30% off
 *   qty >= 5  → 20% off
 *   qty >= 3  → 10% off
 *   qty >= 2  →  5% off
 *   else      →  0%
 *
 * Between-tier quantities fall to the next-lowest tier (the reference semantics):
 *   qty 4   → 10% (matches the 3-vial tier)
 *   qty 6-9 → 20% (matches the 5-vial tier)
 *
 * The server checkout routes (`api/checkout/bacs`, `api/checkout/complete`) and the
 * cart/PDP UI all import `getBundleDiscountPercent` so display and charged totals stay
 * in lock-step.
 */

const BUNDLE_TIERS = [
  { minQty: 10, discount: 30 },
  { minQty: 5, discount: 20 },
  { minQty: 3, discount: 10 },
  { minQty: 2, discount: 5 },
];

/** Free express shipping kicks in at this AUD order total. Shared across cart + PDP. */
export const FREE_SHIPPING_THRESHOLD = 200;

/**
 * Flat express shipping rate (AUD) charged below the free-shipping threshold.
 * NOTE: the shipping-returns page mentions "$14.95" in prose — keep that copy in
 * sync with this constant if the rate ever changes.
 */
export const SHIPPING_FLAT_RATE = 14.95;

/** Returns the bundle discount percentage for a given quantity (0, 5, 10, 20, or 30). */
export function getBundleDiscountPercent(quantity: number): number {
  for (const tier of BUNDLE_TIERS) {
    if (quantity >= tier.minQty) return tier.discount;
  }
  return 0;
}

/** Returns the bundle multiplier (e.g. 0.95 for 5% off). */
export function getBundleMultiplier(quantity: number): number {
  return 1 - getBundleDiscountPercent(quantity) / 100;
}

/** Applies bundle discount to a unit price based on quantity. */
export function applyBundleDiscount(unitPrice: number, quantity: number): number {
  return unitPrice * getBundleMultiplier(quantity);
}
