import { test, expect } from '@playwright/test';

// Variable product in the live Woo store: mots-c (parent id 480) with the 20mg
// variation (id 482) IN STOCK; 10mg / 40mg are out of stock. Read-only.
const VARIABLE_PRODUCT = 'mots-c';
const IN_STOCK_VARIATION_ID = 482;
const IN_STOCK_VARIATION_LABEL = '20mg';

test.describe('Checkout UI', () => {
  test('add a variation to cart → checkout → submit mocked BACS order → success redirect', async ({ page }) => {
    // 1. Open the variable product detail page and pick the in-stock variation.
    //    networkidle lets the CartProvider hydrate from localStorage before we add.
    await page.goto(`/product/${VARIABLE_PRODUCT}`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: IN_STOCK_VARIATION_LABEL, exact: true }).click();
    const addBtn = page.getByRole('button', { name: /add to cart/i }).first();
    await addBtn.click();
    // The button flips to "Added to cart" on success — confirms the item landed.
    await expect(page.getByRole('button', { name: /added to cart/i }).first()).toBeVisible();

    // 2. Open the cart drawer from the navbar and proceed to checkout.
    await page.getByRole('button', { name: /open cart/i }).first().click();
    const proceed = page.getByRole('link', { name: /proceed to secure checkout/i });
    await expect(proceed).toBeVisible();
    await proceed.click();
    await expect(page).toHaveURL(/\/checkout$/);

    // 3. Mock the BACS endpoint — capture the request, assert shape, return success.
    let capturedBody: Record<string, unknown> | null = null;
    await page.route('**/api/checkout/bacs', async (route) => {
      capturedBody = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ orderId: 999999, orderNumber: 'TEST-999999' }),
      });
    });

    // 4. Fill the form (AU phone) and tick the RUO acknowledgement.
    //    Single "Full name" field — split client-side into first/last before POST.
    await page.locator('#email').fill('delivered@resend.dev');
    await page.locator('#fullName').fill('Test Buyer');
    await page.locator('#address').fill('1 Test St');
    await page.locator('#city').fill('Sydney');
    await page.locator('#state').selectOption('NSW');
    await page.locator('#postcode').fill('2000');
    await page.locator('#phone').fill('0412 345 678');
    // Order notes (collapsible) — expand and fill so we can assert it reaches the payload.
    await page.getByText('Add order notes (optional)').click();
    await page.locator('#notes').fill('Leave at front door');
    await page.getByRole('checkbox').check();

    // 5. Submit — desktop "Place Order" button.
    await page.getByRole('button', { name: /place order/i }).first().click();

    // 6. The client redirects toward /checkout/success on a successful mocked order.
    await page.waitForURL(/\/checkout\/success/, { timeout: 20_000 });
    expect(page.url()).toContain('order=TEST-999999');

    // 7. Assert the POST payload shape (exact shape from checkout page submit handler).
    expect(capturedBody).not.toBeNull();
    const body = capturedBody as {
      formData: Record<string, string>;
      items: Array<Record<string, unknown>>;
      couponCode: string;
      shippingCost: number;
    };

    expect(Array.isArray(body.items)).toBeTruthy();
    expect(body.items.length).toBeGreaterThan(0);
    // The variable product carries a numeric variationId.
    expect(typeof body.items[0].variationId).toBe('number');
    expect(body.items[0].variationId).toBe(IN_STOCK_VARIATION_ID);
    expect(typeof body.items[0].slug).toBe('string');
    expect(typeof body.items[0].qty).toBe('number');
    expect(typeof body.items[0].originalPrice).toBe('number');

    // couponCode and shippingCost are part of the payload (no coupon applied here).
    expect(body.couponCode).toBe('');
    expect(typeof body.shippingCost).toBe('number');

    // formData carries the address fields and the phone. NOTE: this codebase
    // normalizes the AU phone CLIENT-side in the submit handler before POSTing
    // (src/app/checkout/page.tsx), so the wire value is already E.164.
    expect(body.formData.email).toBe('delivered@resend.dev');
    expect(body.formData.state).toBe('NSW');
    expect(body.formData.postcode).toBe('2000');
    expect(body.formData.phone).toBe('+61412345678');

    // The single "Full name" field is split on the first space before POST.
    expect(body.formData.firstName).toBe('Test');
    expect(body.formData.lastName).toBe('Buyer');
    // Order notes flow through to the payload for server-side customer_note append.
    expect(body.formData.notes).toBe('Leave at front door');
  });

  test('coupon input keeps focus while typing a multi-char code (remount regression)', async ({ page }) => {
    // Add any product so the checkout page renders its populated state.
    await page.goto('/product/dsip-10mg', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /add to cart/i }).first().click();
    await expect(page.getByRole('button', { name: /added to cart/i }).first()).toBeVisible();
    await page.goto('/checkout', { waitUntil: 'networkidle' });

    const coupon = page.locator('#coupon-code');
    await expect(coupon).toBeVisible();
    await coupon.click();
    // Type char-by-char; if the input subtree remounts on each keystroke it would
    // lose focus and drop characters. Use pressSequentially to simulate real typing.
    await coupon.pressSequentially('WELCOME15', { delay: 40 });

    // The full string must be retained AND the element must still hold focus.
    await expect(coupon).toHaveValue('WELCOME15');
    await expect(coupon).toBeFocused();
  });
});
