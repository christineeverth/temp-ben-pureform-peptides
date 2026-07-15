// scripts/import-reviews-txt.mjs
//
// Regenerates src/data/reviews.json from the owner-supplied plain-text review
// file (default: /mnt/ssd-sata/Downloads/reveiws.txt).
//
// Input format — blank-line-separated entries, each 5 lines:
//   <Author>
//   Approved
//   <product-handle>
//   · DD Mon YYYY
//   "review text in quotes"
//
// Handle -> target WooCommerce slug mapping:
//   Explicit overrides below; any other handle is matched by prefix against the
//   live slug list (LIVE_SLUGS, mirroring LOCAL_IMAGES keys in
//   src/lib/mapWCProduct.ts). Unmapped handles are reported to stderr.
//
// rating: 5 for every review. date: parsed from the entry, emitted as ISO.
//
// Usage:
//   node scripts/import-reviews-txt.mjs [path-to-reveiws.txt] > src/data/reviews.json
// or write in place:
//   node scripts/import-reviews-txt.mjs --write

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const WRITE = args.includes('--write');
const inputPath =
  args.find((a) => !a.startsWith('--')) || '/mnt/ssd-sata/Downloads/reveiws.txt';
const outPath = join(__dirname, '..', 'src', 'data', 'reviews.json');

// Explicit handle -> target slug overrides (from the task brief).
const HANDLE_OVERRIDES = {
  'cjc-1295-ipamorelin': 'cjc-1295-ipamorelin-blend-10mg-no-dac',
  'bpc-157-tb-500': 'bpc-157-tb-500-blend-10mg',
  'ghk-cu': 'ghk-cu-50mg',
  'melanotan-2': 'melanotan-2-10mg',
  'bac-water': 'bac-water',
  'retatrutide': 'retatrutide',
};

// Live storefront slugs (mirrors LOCAL_IMAGES keys / WC export). Used for
// prefix matching of any handle not covered by an explicit override.
const LIVE_SLUGS = [
  'bac-water',
  'bpc-157-tb-500-blend-10mg',
  'cjc-1295-ipamorelin-blend-10mg-no-dac',
  'ghk-cu-50mg',
  'ahk-cu-50mg',
  'melanotan-2-10mg',
  'retatrutide',
  'mots-c',
  'dsip-10mg',
  'kpv-10mg',
  'nad-500mg',
  'selank-10mg',
  'semax-10mg',
  'sermorelin-10mg',
  'tesamorelin-10mg',
];

const MONTHS = {
  Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
  Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12',
};

function toISODate(raw) {
  // raw like "· 25 Mar 2026" or "25 Mar 2026"
  const m = raw.replace(/^·\s*/, '').trim().match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (!m) return null;
  const [, d, mon, y] = m;
  const mm = MONTHS[mon];
  if (!mm) return null;
  return `${y}-${mm}-${d.padStart(2, '0')}`;
}

function resolveSlug(handle) {
  if (HANDLE_OVERRIDES[handle]) return HANDLE_OVERRIDES[handle];
  // Prefix match against live slugs (longest match wins).
  const matches = LIVE_SLUGS.filter((s) => s.startsWith(handle)).sort(
    (a, b) => b.length - a.length,
  );
  return matches[0] || null;
}

const text = readFileSync(inputPath, 'utf8');
// Split into entries on blank line(s).
const blocks = text
  .split(/\n\s*\n/)
  .map((b) => b.trim())
  .filter(Boolean);

const out = {};
const stats = { total: 0, parsed: 0, perSlug: {}, unmapped: {}, malformed: [] };
const unmappedSlugByHandle = {};

for (const block of blocks) {
  const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 5) {
    stats.malformed.push(block.slice(0, 40));
    continue;
  }
  stats.total++;
  const [author, approved, handle, dateLine, ...rest] = lines;
  // text is the remaining joined lines, strip surrounding quotes.
  const textRaw = rest.join(' ').trim();
  const reviewText = textRaw.replace(/^"|"$/g, '').trim();
  const date = toISODate(dateLine);

  const slug = resolveSlug(handle);
  if (!slug) {
    stats.unmapped[handle] = (stats.unmapped[handle] || 0) + 1;
    continue;
  }
  if (!date) {
    stats.malformed.push(`${author} / bad date: ${dateLine}`);
    continue;
  }

  (out[slug] ||= []).push({
    author,
    rating: 5,
    text: reviewText,
    date,
  });
  stats.parsed++;
  stats.perSlug[slug] = (stats.perSlug[slug] || 0) + 1;
}

// Sort each slug's reviews newest-first for stable, sensible display order.
for (const slug of Object.keys(out)) {
  out[slug].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

const json = JSON.stringify(out, null, 2) + '\n';

if (WRITE) {
  writeFileSync(outPath, json);
  process.stderr.write(`Wrote ${outPath}\n`);
} else {
  process.stdout.write(json);
}

// Report.
process.stderr.write('\n--- import-reviews-txt report ---\n');
process.stderr.write(`Entries found: ${blocks.length}\n`);
process.stderr.write(`Parsed & mapped: ${stats.parsed}\n`);
process.stderr.write('Per-slug counts:\n');
for (const [slug, n] of Object.entries(stats.perSlug).sort()) {
  process.stderr.write(`  ${slug}: ${n}\n`);
}
if (Object.keys(stats.unmapped).length) {
  process.stderr.write('UNMAPPED handles:\n');
  for (const [h, n] of Object.entries(stats.unmapped)) {
    process.stderr.write(`  ${h}: ${n}\n`);
  }
} else {
  process.stderr.write('Unmapped handles: none\n');
}
if (stats.malformed.length) {
  process.stderr.write(`Malformed/skipped entries: ${stats.malformed.length}\n`);
  for (const m of stats.malformed) process.stderr.write(`  ${m}\n`);
}
