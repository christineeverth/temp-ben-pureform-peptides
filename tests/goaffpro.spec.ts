import { expect, test } from '@playwright/test';
import { buildGoAffProOrderPayload, signGoAffProOrderPayload } from '../src/lib/goaffpro';

test('builds and signs a secure GoAffPro conversion payload from WooCommerce order data', async () => {
  const payload = buildGoAffProOrderPayload({
    id: 123,
    number: '1001',
    total: '115.00',
    subtotal: '100.00',
    discount_total: '15.00',
    total_tax: '0.00',
    shipping_total: '15.00',
    currency: 'AUD',
    date_created_gmt: '2026-05-18T10:00:00',
    billing: {
      first_name: 'Jane',
      last_name: 'Doe',
      email: 'jane@example.com',
      phone: '+61400000000',
    },
    coupon_lines: [{ code: 'PEPTIDEHUB' }],
    line_items: [
      {
        name: 'MOTS-c 10mg',
        quantity: 2,
        price: 50,
        sku: 'mots-c-10mg',
        product_id: 456,
        total_tax: '0.00',
        subtotal: '100.00',
        total: '85.00',
      },
    ],
  });

  expect(payload).toMatchObject({
    id: '123',
    number: '#1001',
    total: 115,
    subtotal: 100,
    discount: 15,
    shipping: 15,
    currency: 'AUD',
    coupons: ['PEPTIDEHUB'],
    forceSDK: true,
  });
  expect(payload.customer.email).toBe('jane@example.com');
  expect(payload.line_items[0]).toMatchObject({
    name: 'MOTS-c 10mg',
    quantity: 2,
    price: 50,
    sku: 'mots-c-10mg',
    product_id: '456',
    discount: 15,
  });

  const token = await signGoAffProOrderPayload(payload, 'test-secret');
  const { jwtVerify } = await import('jose');
  const verified = await jwtVerify(token, new TextEncoder().encode('test-secret'));

  expect(verified.protectedHeader.alg).toBe('HS256');
  expect(verified.payload.number).toBe('#1001');
  expect(verified.payload.forceSDK).toBe(true);
});
