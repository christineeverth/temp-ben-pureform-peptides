import { test, expect } from '@playwright/test';

const ADMIN_SECRET = process.env.ADMIN_SECRET ?? '';

test.describe('Admin UI', () => {
  test('real login renders the admin dashboard with all tabs', async ({ browser, baseURL }) => {
    const context = await browser.newContext();
    // Real admin login — POST /api/admin/auth sets the signed pf_admin cookie.
    const authRes = await context.request.post(`${baseURL}/api/admin/auth`, {
      data: { password: ADMIN_SECRET },
    });
    expect(authRes.ok(), 'admin auth should succeed with ADMIN_SECRET from env').toBeTruthy();

    const page = await context.newPage();
    // networkidle ensures the client tab shell has hydrated before we interact.
    await page.goto('/admin', { waitUntil: 'networkidle' });
    // Authed → not redirected to /admin/login.
    await expect(page).toHaveURL(/\/admin$/);

    // Tab nav buttons. Analytics is rendered as "📊 Analytics" in the UI.
    await expect(page.getByRole('button', { name: 'Orders' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Products' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Coupons' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Emails' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Password' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Analytics/ })).toBeVisible();

    await context.close();
  });

  test('Orders tab shows at least one order from the live store (read-only)', async ({ browser, baseURL }) => {
    const context = await browser.newContext();
    const authRes = await context.request.post(`${baseURL}/api/admin/auth`, {
      data: { password: ADMIN_SECRET },
    });
    expect(authRes.ok()).toBeTruthy();

    const page = await context.newPage();
    await page.goto('/admin', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Orders' }).click();
    await expect(page.locator('h1')).toContainText('Orders');

    // Orders render as cards. Each card shows its order number in a `.font-mono`
    // span; the empty state shows "No orders found." The live store has ≥1 order
    // (e.g. the prior authorized test order #699). Read-only — nothing is mutated.
    await expect(page.getByText('No orders found.')).toHaveCount(0);
    const orderNumbers = page.locator('span.font-mono');
    expect(await orderNumbers.count()).toBeGreaterThan(0);

    await context.close();
  });

  test('unauthenticated /admin redirects to /admin/login', async ({ page }) => {
    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
