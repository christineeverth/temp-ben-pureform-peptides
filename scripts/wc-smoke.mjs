// scripts/wc-smoke.mjs — проверка доступности WooCommerce REST API.
// Запуск: node scripts/wc-smoke.mjs
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
);

const auth = Buffer.from(`${env.WC_CONSUMER_KEY}:${env.WC_CONSUMER_SECRET}`).toString('base64');
const endpoints = ['products', 'orders', 'coupons', 'customers', 'payment_gateways/bacs', 'products/categories'];

let failed = 0;
for (const ep of endpoints) {
  const res = await fetch(`${env.WC_URL}/wp-json/wc/v3/${ep}?per_page=1`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  console.log(`${res.ok ? 'OK ' : 'FAIL'} ${res.status} ${ep}`);
  if (!res.ok) failed++;
}

const res = await fetch(`${env.WC_URL}/wp-json/wc/v3/products?sku=pf-admin-auth-v2,pf-email-leads-v2&status=draft`, {
  headers: { Authorization: `Basic ${auth}` },
});
const hidden = await res.json();
console.log(`hidden app-storage products: ${hidden.length} (ожидается 2)`);
if (hidden.length !== 2) failed++;

process.exit(failed ? 1 : 0);
