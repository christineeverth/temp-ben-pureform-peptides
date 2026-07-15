// scripts/catalog-audit.mjs — Задача 16к: audit WooCommerce catalogue vs new design.
// READ ONLY against Woo. Reports discrepancies, fixes nothing.
// Run: node scripts/catalog-audit.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const REF_ROOT = resolve(ROOT, '../aussie-peptide-hub-design');

// ---- .env ----
const env = Object.fromEntries(
  readFileSync(join(ROOT, '.env'), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);

// ---- replicate isStorefrontVisibleProduct from src/lib/mapWCProduct.ts ----
const HIDDEN_STOREFRONT_KEYS = new Set([
  'pf-admin-auth-v2', 'pf-admin-config-v1', 'pf-email-leads-v2',
  'pf-admin-auth', 'pf-admin-config', 'pf-email-leads',
]);
const normalizeHiddenKey = (v) => (v ?? '').trim().toLowerCase().replace(/\s+/g, '-');
function isStorefrontVisibleProduct(p) {
  if (p.status && p.status !== 'publish') return false;
  if (p.catalog_visibility === 'hidden') return false;
  const keys = [normalizeHiddenKey(p.slug), normalizeHiddenKey(p.sku), normalizeHiddenKey(p.name)];
  return !keys.some((k) => HIDDEN_STOREFRONT_KEYS.has(k));
}

// ---- parse LOCAL_IMAGES and COA_PATHS from mapWCProduct.ts (single source of truth) ----
function parseRecord(src, varName) {
  const re = new RegExp(`const ${varName}: Record<string, string> = \\{([\\s\\S]*?)\\};`);
  const m = src.match(re);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split('\n')) {
    const lm = line.match(/['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/);
    if (lm) out[lm[1]] = lm[2];
  }
  return out;
}
const mapSrc = readFileSync(join(ROOT, 'src/lib/mapWCProduct.ts'), 'utf8');
const LOCAL_IMAGES = parseRecord(mapSrc, 'LOCAL_IMAGES');
const COA_PATHS = parseRecord(mapSrc, 'COA_PATHS');

// ---- design catalogue handles from reference src/lib/localProducts.ts ----
const localProductsSrc = readFileSync(join(REF_ROOT, 'src/lib/localProducts.ts'), 'utf8');
const designHandles = [...localProductsSrc.matchAll(/makeLocalProduct\(\s*\n?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);

// ---- image inventory ----
const listDir = (p) => (existsSync(p) ? readdirSync(p).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)) : []);
const targetProductImgs = listDir(join(ROOT, 'public/products'));
const refProductImgs = listDir(join(REF_ROOT, 'public/products'));
const targetLabReports = listDir(join(ROOT, 'public/lab-reports'));

// ---- fetch Woo products ----
const auth = Buffer.from(`${env.WC_CONSUMER_KEY}:${env.WC_CONSUMER_SECRET}`).toString('base64');
const res = await fetch(`${env.WC_URL}/wp-json/wc/v3/products?per_page=100&status=publish`, {
  headers: { Authorization: `Basic ${auth}` },
});
if (!res.ok) {
  console.error(`Woo fetch failed: ${res.status}`);
  process.exit(1);
}
const rawProducts = await res.json();
const wooProducts = rawProducts
  .filter(isStorefrontVisibleProduct)
  .map((p) => ({
    slug: p.slug || p.sku,
    sku: p.sku,
    name: p.name,
    type: p.type,
    imageCount: (p.images || []).length,
    firstImage: p.images?.[0]?.src ?? null,
  }));
const wooSlugs = wooProducts.map((p) => p.slug);

// ---- helpers ----
const fileExists = (publicPath) => existsSync(join(ROOT, 'public', publicPath.replace(/^\//, '')));
const prefixMatch = (handle, slugs) =>
  slugs.find((s) => handle.startsWith(s) || s.startsWith(handle) ||
    handle.replace(/-\d+m?g$|-\d+ml$/, '') === s.replace(/-\d+m?g$|-\d+ml$/, ''));

// ---- (a) design handles with no matching Woo slug ----
const sectionA = designHandles.map((h) => {
  const exact = wooSlugs.includes(h);
  const pref = exact ? null : prefixMatch(h, wooSlugs);
  return { handle: h, exact, prefixMatchWoo: pref || null };
}).filter((r) => !r.exact);

// ---- (b) Woo slugs with no design counterpart ----
const sectionB = wooProducts.filter((p) => {
  if (designHandles.includes(p.slug)) return false;
  return !prefixMatch(p.slug, designHandles);
}).map((p) => ({ slug: p.slug, name: p.name }));

// ---- (c) Woo products without images in Woo ----
const sectionC = wooProducts.filter((p) => p.imageCount === 0).map((p) => ({ slug: p.slug, name: p.name }));

// ---- (d) Woo products whose slug has NO LOCAL_IMAGES mapping (fall back to Woo-hosted) ----
const sectionD = wooProducts.filter((p) => !LOCAL_IMAGES[p.slug] && !LOCAL_IMAGES[p.sku])
  .map((p) => ({ slug: p.slug, name: p.name, hasWooImage: p.imageCount > 0 }));

// ---- (e) COA coverage: mapWCProduct resolves coa = images[1] ?? COA_PATHS[slug] ?? COA_PATHS[sku] ----
const sectionE = wooProducts.map((p) => {
  const coaPath = COA_PATHS[p.slug] || COA_PATHS[p.sku] || null;
  const galleryHover = p.imageCount > 1; // images[1] present
  return {
    slug: p.slug,
    name: p.name,
    coaMapped: !!coaPath,
    coaPath,
    coaFileExists: coaPath ? fileExists(coaPath) : null,
    galleryHover,
    hasAnyCoa: galleryHover || !!coaPath,
  };
});

// ---- mapping-file integrity: do mapped files actually exist? ----
const localImageMissing = Object.entries(LOCAL_IMAGES)
  .filter(([, p]) => !fileExists(p)).map(([k, v]) => ({ slug: k, path: v }));
const coaMissing = Object.entries(COA_PATHS)
  .filter(([, p]) => !fileExists(p)).map(([k, v]) => ({ slug: k, path: v }));

// ---- output ----
const out = {
  summary: {
    wooPublishVisible: wooProducts.length,
    designHandles: designHandles.length,
    a_designNoWooSlug: sectionA.length,
    b_wooNoDesign: sectionB.length,
    c_wooNoImage: sectionC.length,
    d_wooNoLocalImageMapping: sectionD.length,
    e_wooNoAnyCoa: sectionE.filter((r) => !r.hasAnyCoa).length,
    localImageMappingsBroken: localImageMissing.length,
    coaMappingsBroken: coaMissing.length,
  },
  wooProducts,
  designHandles,
  sectionA,
  sectionB,
  sectionC,
  sectionD,
  sectionE,
  localImageMissing,
  coaMissing,
  inventory: {
    targetProductImgs,
    refProductImgs,
    refOnlyProductImgs: refProductImgs.filter((f) => !targetProductImgs.includes(f)),
    targetLabReports,
  },
};

console.log(JSON.stringify(out, null, 2));
