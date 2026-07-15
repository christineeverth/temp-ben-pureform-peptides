import { expect, test } from '@playwright/test';
import { isSupportedCheckoutPhone, normalizeAustralianPhone } from '../src/lib/phone';

test('normalizes Australian local phone numbers for checkout', () => {
  expect(normalizeAustralianPhone('0400 000 000')).toBe('+61400000000');
  expect(normalizeAustralianPhone('04-0000-0000')).toBe('+61400000000');
  expect(normalizeAustralianPhone('61400000000')).toBe('+61400000000');
  expect(normalizeAustralianPhone('+61 400 000 000')).toBe('+61400000000');
});

test('accepts normalized checkout phone formats', () => {
  expect(isSupportedCheckoutPhone('0400 000 000')).toBe(true);
  expect(isSupportedCheckoutPhone('+61 400 000 000')).toBe(true);
  expect(isSupportedCheckoutPhone('400000000')).toBe(false);
});
