import { test, expect, devices } from '@playwright/test';

// Product-detail links are the most stable signal that a product card rendered.
const PRODUCT_LINK = 'a[href^="/product/"]';

test.describe('Catalogue (/products)', () => {
  test('renders product cards and never leaks admin-storage product names', async ({ page }) => {
    await page.goto('/products', { waitUntil: 'domcontentloaded' });

    // At least one product card is present (live Woo store has 16 visible products).
    const cards = page.locator(PRODUCT_LINK);
    expect(await cards.count()).toBeGreaterThan(0);

    // The internal app-storage products must never appear in storefront copy.
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/PF Admin Auth/i);
    expect(bodyText).not.toMatch(/PF Email Leads/i);
    expect(bodyText).not.toMatch(/pf-admin-auth/i);
    expect(bodyText).not.toMatch(/pf-email-leads/i);
  });

  test('pathway category pill click filters the grid via ?category=', async ({ page }) => {
    await page.goto('/products', { waitUntil: 'domcontentloaded' });
    const allCount = await page.locator(PRODUCT_LINK).count();

    // "GH/IGF Pathway" maps a subset of the catalogue — smaller than "All".
    await page.getByRole('link', { name: /GH\/IGF Pathway/i }).first().click();
    await expect(page).toHaveURL(/[?&]category=growth-hormone-secretagogues/);

    const filteredCount = await page.locator(PRODUCT_LINK).count();
    expect(filteredCount).toBeGreaterThan(0);
    expect(filteredCount).toBeLessThan(allCount);

    // Direct URL navigation to a pathway also filters server-side.
    await page.goto('/products?category=cognitive-neuropeptides', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/category=cognitive-neuropeptides/);
    expect(await page.locator(PRODUCT_LINK).count()).toBeGreaterThan(0);
  });

  test('mobile (375px) grid uses grid-cols-2', async ({ browser }) => {
    const context = await browser.newContext({ ...devices['iPhone SE'], viewport: { width: 375, height: 800 } });
    const page = await context.newPage();
    await page.goto('/products', { waitUntil: 'domcontentloaded' });

    // The in-stock grid container carries `grid-cols-2 lg:grid-cols-4`.
    const grid = page.locator('div.grid.grid-cols-2').first();
    await expect(grid).toHaveClass(/grid-cols-2/);
    await expect(grid).toHaveClass(/lg:grid-cols-4/);
    await context.close();
  });

  test('desktop (1280px) grid uses lg:grid-cols-4', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto('/products', { waitUntil: 'domcontentloaded' });
    const grid = page.locator('div.grid.lg\\:grid-cols-4').first();
    await expect(grid).toHaveClass(/lg:grid-cols-4/);
    await context.close();
  });

  test('a product card links through to /product/<slug> and the detail page renders its title', async ({ page }) => {
    await page.goto('/products', { waitUntil: 'domcontentloaded' });

    const firstCard = page.locator(PRODUCT_LINK).first();
    const href = await firstCard.getAttribute('href');
    expect(href).toMatch(/^\/product\/[a-z0-9-]+$/);

    await page.goto(href!, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(new RegExp(href!.replace(/[/]/g, '\\/')));
    // The detail page renders the product name as an <h1>.
    await expect(page.locator('h1')).toBeVisible();
    const h1 = (await page.locator('h1').first().innerText()).trim();
    expect(h1.length).toBeGreaterThan(0);
  });
});
