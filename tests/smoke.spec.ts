import { test, expect, devices, type Page, type BrowserContext } from '@playwright/test';

const ADMIN_SECRET = process.env.ADMIN_SECRET ?? '';

async function dismissEmailPopupIfVisible(page: Page) {
  const closeButton = page.getByLabel('Close').first();
  if (await closeButton.isVisible().catch(() => false)) {
    await closeButton.click();
  }
}

/**
 * Log in to the admin area for real via POST /api/admin/auth, which sets the
 * HMAC-signed `pf_admin` session cookie on the browser context. This replaces
 * the old hardcoded `pf_admin: authenticated` cookie that no longer validates
 * against the signed-session auth in src/lib/adminAuth.ts.
 */
async function loginAdmin(context: BrowserContext, baseURL: string) {
  const res = await context.request.post(`${baseURL}/api/admin/auth`, {
    data: { password: ADMIN_SECRET },
  });
  expect(res.ok(), 'admin auth should succeed with ADMIN_SECRET from env').toBeTruthy();
}

test('catalogue search finds KPV', async ({ page }) => {
  await page.goto('/products', { waitUntil: 'domcontentloaded' });
  await dismissEmailPopupIfVisible(page);
  // The navbar no longer carries a search trigger (1:1 with reference design);
  // the catalogue page has its own search box that filters via URL params.
  await page.locator('input[type="search"]:visible').first().fill('kpv');
  await page.locator('input[type="search"]:visible').first().press('Enter');
  await expect(page.locator('a[href="/product/kpv-10mg"]')).toBeVisible();
});

test('mobile catalogue search finds BAC Water', async ({ browser }) => {
  // Emulate a mobile viewport via a dedicated context (device presets can't be
  // applied inside a describe group without forcing a new worker).
  const context = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await context.newPage();
  await page.goto('/products', { waitUntil: 'domcontentloaded' });
  await dismissEmailPopupIfVisible(page);
  await page.locator('input[type="search"]:visible').first().fill('bac');
  await page.locator('input[type="search"]:visible').first().press('Enter');
  await expect(page.locator('a[href="/product/bac-water"]')).toBeVisible();
  await context.close();
});

test('admin emails tab opens and CSV export responds', async ({ browser, baseURL }) => {
  const context = await browser.newContext();
  // Real login — replaces the obsolete hardcoded `pf_admin: authenticated` cookie.
  await loginAdmin(context, baseURL!);

  const page = await context.newPage();
  // networkidle so the client tab shell hydrates before we click a tab.
  await page.goto('/admin', { waitUntil: 'networkidle' });
  // Confirm we were NOT redirected to /admin/login (i.e. the session is valid).
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole('button', { name: 'Emails' }).click();
  await expect(page.locator('h1')).toContainText('Emails');
  await expect(page.getByText('Email Leads')).toBeVisible();

  // The CSV export link carries Content-Disposition: attachment → triggers a download.
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download CSV' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain('pureform-email-leads.csv');

  // Also assert the CSV endpoint itself responds 200 with CSV content-type (read-only).
  const csvRes = await context.request.get(`${baseURL}/api/admin/email-leads?format=csv`);
  expect(csvRes.ok()).toBeTruthy();
  expect(csvRes.headers()['content-type']).toContain('text/csv');

  await context.close();
});
