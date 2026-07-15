# Catalog Audit — Задача 16к (2026-06-11)

Script: `scripts/catalog-audit.mjs` (READ-ONLY against Woo). Run with `node scripts/catalog-audit.mjs`.
Store: https://pureformpeptidesstore-zaclv.wpcomstaging.com (LIVE owner store — no writes).

## Summary counts

| Metric | Count |
|---|---|
| Woo publish + storefront-visible products | 16 |
| Design catalogue handles (reference `localProducts.ts`) | 15 |
| (a) Design handles with no exact Woo slug | 6 (all prefix-match a Woo product) |
| (b) Woo slugs with no design counterpart | 3 |
| (c) Woo products without an image in Woo | 4 |
| (d) Woo products with no LOCAL_IMAGES mapping (→Woo-hosted fallback) | 0 |
| (e) Woo products with NO COA at all (no gallery img[1], no COA_PATHS) | 5 |
| LOCAL_IMAGES mappings pointing at a missing file | 0 |
| COA_PATHS mappings pointing at a missing file | 0 |

## (a) Design handle → Woo slug mismatches (naming only, NOT broken)

The new-design handles use sized slugs (`-10mg`, `-20mg`, `-100mg`); the LIVE Woo store
uses shorter / differently-worded slugs. mapWCProduct keys images off **both** Woo `slug`
**and** `sku`, and resolution was verified working for every product, so these are cosmetic
naming divergences, not storefront breakage:

| Design handle | Matched Woo slug (sku) |
|---|---|
| `bac-water-10ml` | `bac-water` (`bac-water`) |
| `bpc157-tb500-10mg` | `bpc-157-tb-500-blend-10mg` (`bpc-157-tb-500`) |
| `cjc-1295-ipamorelin-10mg` | `cjc-1295-ipamorelin-blend-10mg-no-dac` (`cjc-1295-ipamorelin`) |
| `ahk-cu-100mg` | `ahk-cu-50mg` (`ahk-cu-50mg`) — **mass differs (100mg design vs 50mg Woo)** |
| `mots-c-20mg` | `mots-c` (`mots-c`, variable) |
| `retatrutide-10mg` | `retatrutide` (`retatrutide-parent`, variable) |

Note `ahk-cu`: design lists **100mg** but the live Woo SKU/product is **50mg**. The local
image `ahk-cu-50mg.jpeg` matches the live 50mg product (correct for the storefront). The
design's 100mg variant does not exist in Woo — OWNER decision whether to add it.

## (b) Woo products with no design counterpart — all FINE

- `kpv-10mg` (KPV 10MG) — sells live, has Woo image + local image; design just never listed it.
- `bpc-157-tb-500-blend-10mg` — same product as design `bpc157-tb500-10mg` (slug wording differs).
- `cjc-1295-ipamorelin-blend-10mg-no-dac` — same product as design `cjc-1295-ipamorelin-10mg`.

The latter two are matched in (a); only KPV is genuinely design-absent and it renders correctly.

## (c) Woo products without a Woo-hosted image — all covered locally

`glow-70mg`, `retatrutide`, `mots-c`, `ahk-cu-50mg` have **0** images uploaded in Woo.
**All four resolve to an existing local image** via LOCAL_IMAGES (slug or sku key), so their
product cards are NOT broken:
- `glow-70mg` → `/products/glow-70mg.jpeg` ✓
- `retatrutide` (sku `retatrutide-parent`) → `/products/retatrutide-10mg.jpeg` ✓ (via slug key `retatrutide`)
- `mots-c` → `/products/mots-c-10mg.jpeg` ✓
- `ahk-cu-50mg` → `/products/ahk-cu-50mg.jpeg` ✓

Cosmetic-only: uploading these to Woo would let the owner manage them, but not required.

## (d) No LOCAL_IMAGES mapping — none

All 16 visible Woo products have a LOCAL_IMAGES entry (by slug or sku). Verified each mapped
file exists on disk. No product falls back to `/products/placeholder.png`.

## (e) COA / lab-report coverage — the one MATTERS finding

COA hover image resolves as `images[1] ?? COA_PATHS[slug] ?? COA_PATHS[sku]`. No Woo product
currently has a 2nd gallery image, so COA depends entirely on COA_PATHS.

**11 of 16 have a COA** (file verified present). **5 have NO COA and no source file exists**
anywhere (target or reference `public/lab-reports`):

| Woo slug | COA status |
|---|---|
| `glow-70mg` | MISSING — no file to map |
| `mots-c` | MISSING — no file to map |
| `ahk-cu-50mg` | MISSING — no file to map |
| `kpv-10mg` | MISSING — no file to map |
| `bac-water` | MISSING — no file to map (BAC water has no COA; arguably N/A) |

Impact: COA hover image absent on these 5 cards/PDPs. This is **not auto-fixable locally** —
there is no COA artwork in either repo to map. Requires OWNER/dev to supply the COA images.
(`bac-water` plausibly never needs a COA since it's bacteriostatic water, not a peptide.)

## What matters vs cosmetic

- **Matters (storefront-visible gap):** COA hover missing for glow-70mg, mots-c, ahk-cu-50mg,
  kpv-10mg (section e). Needs source artwork — owner/dev action.
- **Cosmetic / no action needed:** slug-naming divergences (a/b), Woo products lacking
  Woo-hosted images (c) — all covered by local images; no placeholder cards anywhere.
- **Data note:** ahk-cu mass mismatch (design 100mg vs Woo 50mg) — owner decision.

## Local fixes applied

- **Image/COA mappings:** none needed. Every Woo product already maps to an existing local
  image; every COA that *has* a source file is already mapped. The 5 COA gaps have no file to
  map, so they are reported (not invented).
- **Image copy:** none needed — `public/products` already contains every reference image
  (ref-only set is empty).
- **`public/sitemap.xml` + `public/robots.txt`:** created (were absent in target). Domain
  `pureformpeptides.com.au` (matches the codebase-wide `NEXT_PUBLIC_SITE_URL` fallback and the
  reference). Routes verified against `src/app/**/page.tsx` — all listed routes are real, no
  legacy `/menu` `/wine` routes, added public `order-lookup`. Transactional/auth/api routes
  excluded from sitemap and `Disallow`ed in robots.

## OWNER action items (Woo — not auto-fixed)

1. Upload COA / lab-report images for: **Glow 70mg, MOTS-c, AHK-Cu, KPV 10mg** (and decide if
   BAC Water needs one). Best done as a 2nd product-gallery image in WP Admin (admin-manageable,
   preferred over hardcoding), or supply artwork for dev to add under `public/lab-reports`.
2. Optional: upload primary product images in Woo for **Glow 70mg, Retatrutide, MOTS-c,
   AHK-Cu 50mg** (currently rendered from local fallback images — fine, but owner-unmanageable).
3. Decide AHK-Cu mass: design references 100mg, live Woo product is 50mg.
