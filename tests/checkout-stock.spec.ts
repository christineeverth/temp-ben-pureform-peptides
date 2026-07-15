import { expect, test } from '@playwright/test';
import { getStockBlockReason, isPurchasableStock } from '../src/lib/checkoutStock';
import { applyBundleDiscount, getBundleDiscountPercent } from '../src/lib/bundleDiscount';

test('blocks out-of-stock and backorder-only items from checkout', () => {
  expect(isPurchasableStock({ stock_status: 'instock', backorders: 'no', stock_quantity: 1 }, 1)).toBe(true);
  expect(isPurchasableStock({ stock_status: 'outofstock', backorders: 'no', stock_quantity: 0 }, 1)).toBe(false);
  expect(isPurchasableStock({ stock_status: 'onbackorder', backorders: 'notify', stock_quantity: 0 }, 1)).toBe(false);
});

test('returns a customer-safe stock error message', () => {
  expect(
    getStockBlockReason('MOTS-c (10mg)', { stock_status: 'outofstock', backorders: 'no', stock_quantity: 0 }, 1),
  ).toBe('MOTS-c (10mg) is out of stock.');

  expect(
    getStockBlockReason('MOTS-c (20mg)', { stock_status: 'instock', backorders: 'no', stock_quantity: 1 }, 2),
  ).toBe('Only 1 MOTS-c (20mg) left in stock.');
});

test('bundle discount tiers match the reference (1/2/3/5/10 → 0/5/10/20/30%)', () => {
  expect(getBundleDiscountPercent(1)).toBe(0);
  expect(getBundleDiscountPercent(2)).toBe(5);
  expect(getBundleDiscountPercent(3)).toBe(10);
  expect(getBundleDiscountPercent(5)).toBe(20);
  expect(getBundleDiscountPercent(10)).toBe(30);

  // Between-tier quantities fall to the next-lowest tier (reference semantics).
  expect(getBundleDiscountPercent(4)).toBe(10);
  expect(getBundleDiscountPercent(6)).toBe(20);
  expect(getBundleDiscountPercent(9)).toBe(20);
  expect(getBundleDiscountPercent(20)).toBe(30);

  // Charged per-unit price applies the percentage.
  expect(applyBundleDiscount(100, 5)).toBeCloseTo(80, 5);
  expect(applyBundleDiscount(100, 10)).toBeCloseTo(70, 5);
});
