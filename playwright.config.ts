import { defineConfig } from '@playwright/test';
import { config as loadEnv } from 'dotenv';

// Load .env so tests that import modules with top-level API clients work correctly
// and so specs can read ADMIN_SECRET / WC creds the same way the app does.
loadEnv();

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './tests',
  // The redesign UI specs hit the live WooCommerce REST API (read-only); allow a
  // couple of retries so transient upstream latency doesn't flake the suite.
  retries: process.env.CI ? 2 : 1,
  // Live API round-trips (admin SSR, product fetch) can be slow — give actions room.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: BASE_URL,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  // Boot the production server (built via `npm run build`) for the UI specs.
  // Reuse an already-running dev/prod server locally to speed up iteration.
  webServer: {
    command: 'npm run start',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
  projects: [
    {
      // Pure unit specs — no server, no network. Kept isolated so they stay fast.
      name: 'unit',
      testMatch: ['phone.spec.ts', 'goaffpro.spec.ts', 'order-status.spec.ts', 'checkout-stock.spec.ts', 'bank-details.spec.ts'],
    },
    {
      // E2E / UI specs that run against the local server + live (read-only) Woo data.
      name: 'e2e',
      testMatch: ['catalogue.spec.ts', 'checkout-ui.spec.ts', 'admin-ui.spec.ts', 'smoke.spec.ts', 'order-status-api.spec.ts'],
    },
  ],
});
