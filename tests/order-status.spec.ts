import { expect, test } from '@playwright/test';
import { PF_ORDER_STATUSES, mapOrderTimeline, pfToWooStatus } from '../src/lib/orderStatus';

test('admin order statuses include back order and persist it as an open WooCommerce order', () => {
  const backOrder = PF_ORDER_STATUSES.find((status) => status.value === 'backorder');

  expect(backOrder).toMatchObject({
    value: 'backorder',
    label: 'back order',
  });
  expect(pfToWooStatus('backorder')).toBe('processing');
});

function stateOf(input: Parameters<typeof mapOrderTimeline>[0], key: string) {
  return mapOrderTimeline(input).steps.find((s) => s.key === key)?.state;
}

test('timeline: fresh BACS order (on-hold, unpaid) is awaiting payment', () => {
  const input = { wooStatus: 'on-hold', pfOrderStatus: 'pending', pfPaymentStatus: null, trackingNumber: null };
  const t = mapOrderTimeline(input);
  expect(t.cancelled).toBe(false);
  expect(stateOf(input, 'received')).toBe('done');
  expect(stateOf(input, 'awaiting-payment')).toBe('current');
  expect(stateOf(input, 'payment-confirmed')).toBe('pending');
  expect(stateOf(input, 'processed')).toBe('pending');
  expect(stateOf(input, 'dispatched')).toBe('pending');
});

test('timeline: payment marked paid confirms payment + advances current to processing', () => {
  const input = { wooStatus: 'on-hold', pfOrderStatus: 'pending', pfPaymentStatus: 'paid', trackingNumber: null };
  expect(stateOf(input, 'awaiting-payment')).toBe('done');
  expect(stateOf(input, 'payment-confirmed')).toBe('done');
  // Next pending step becomes current.
  expect(stateOf(input, 'processed')).toBe('current');
});

test('timeline: Woo processing implies payment confirmed even without pf_payment_status', () => {
  const input = { wooStatus: 'processing', pfOrderStatus: 'confirmed', pfPaymentStatus: null, trackingNumber: null };
  expect(stateOf(input, 'payment-confirmed')).toBe('done');
});

test('timeline: shipped order is processed + dispatched with tracking detail', () => {
  const input = { wooStatus: 'processing', pfOrderStatus: 'shipped', pfPaymentStatus: 'paid', trackingNumber: 'AP123' };
  const t = mapOrderTimeline(input);
  expect(stateOf(input, 'processed')).toBe('done');
  expect(stateOf(input, 'dispatched')).toBe('done');
  expect(t.steps.find((s) => s.key === 'dispatched')?.detail).toContain('AP123');
});

test('timeline: cancelled order is flagged cancelled', () => {
  const input = { wooStatus: 'cancelled', pfOrderStatus: 'cancelled', pfPaymentStatus: null, trackingNumber: null };
  expect(mapOrderTimeline(input).cancelled).toBe(true);
});
