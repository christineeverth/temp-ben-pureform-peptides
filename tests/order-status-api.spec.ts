import { expect, test } from '@playwright/test';

// Order #699 is a real, cancelled integration-test order in the live Woo store
// (READ-ONLY here). Its billing email is delivered@resend.dev. We use it to prove
// the public status endpoint enforces email ownership without leaking existence.
const ORDER_ID = 699;
const CORRECT_EMAIL = 'delivered@resend.dev';
const WRONG_EMAIL = 'someone-else@example.com';

test.describe('GET /api/orders/[id]/status', () => {
  test('rejects a wrong email with 404 (no existence leak)', async ({ request }) => {
    const res = await request.get(`/api/orders/${ORDER_ID}/status?email=${encodeURIComponent(WRONG_EMAIL)}`);
    expect(res.status()).toBe(404);
  });

  test('rejects a missing email with 404', async ({ request }) => {
    const res = await request.get(`/api/orders/${ORDER_ID}/status`);
    expect(res.status()).toBe(404);
  });

  test('returns live status + line items for the matching email', async ({ request }) => {
    const res = await request.get(`/api/orders/${ORDER_ID}/status?email=${encodeURIComponent(CORRECT_EMAIL)}`);
    expect(res.status()).toBe(200);
    const body = await res.json() as {
      wooStatus: string;
      pfOrderStatus: string | null;
      pfPaymentStatus: string | null;
      items: Array<{ name: string; quantity: number; total: string }>;
    };
    // #699 is cancelled in Woo, with pf_order_status=cancelled and one DSIP line item.
    expect(body.wooStatus).toBe('cancelled');
    expect(body.pfOrderStatus).toBe('cancelled');
    expect(Array.isArray(body.items)).toBeTruthy();
    expect(body.items.length).toBeGreaterThan(0);
    expect(typeof body.items[0].name).toBe('string');
    expect(typeof body.items[0].quantity).toBe('number');
  });

  test('email match is case-insensitive', async ({ request }) => {
    const res = await request.get(`/api/orders/${ORDER_ID}/status?email=${encodeURIComponent(CORRECT_EMAIL.toUpperCase())}`);
    expect(res.status()).toBe(200);
  });
});
