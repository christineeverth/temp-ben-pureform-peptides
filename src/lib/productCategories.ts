/**
 * Product categories for the catalogue.
 *
 * Ported verbatim from the reference design (aussie-peptide-hub-design).
 * Grouping reflects research-use classification only. All products are supplied
 * strictly for in-vitro laboratory research — not for human consumption,
 * therapeutic, diagnostic or cosmetic use. Categories are organisational
 * descriptors and do not imply any approved medical indication. Products are
 * not evaluated or approved by the TGA.
 */

import type { Product } from '@/types/product';

export type ProductCategory =
  | 'all'
  | 'growth-hormone-secretagogues'
  | 'tissue-repair'
  | 'metabolic-longevity'
  | 'cognitive-neuropeptides'
  | 'pigmentation'
  | 'reconstitution';

export interface CategoryDef {
  id: ProductCategory;
  label: string;
  shortLabel?: string;
  description: string;
}

export const CATEGORIES: CategoryDef[] = [
  {
    id: 'all',
    label: 'Full Catalogue',
    shortLabel: 'All',
    description: 'Complete research catalogue.',
  },
  {
    id: 'growth-hormone-secretagogues',
    label: 'GH/IGF Pathway Research Peptides',
    shortLabel: 'GH/IGF Pathway',
    description:
      'Reference peptides studied in growth hormone and IGF axis signalling research using in-vitro and pre-clinical models.',
  },
  {
    id: 'tissue-repair',
    label: 'Tissue Matrix & Cellular Signalling Peptides',
    shortLabel: 'Tissue Matrix',
    description:
      'Peptides and copper complexes investigated in extracellular matrix, angiogenesis and dermal cell signalling research.',
  },
  {
    id: 'metabolic-longevity',
    label: 'Metabolic Signalling Research Peptides',
    shortLabel: 'Metabolic Signalling',
    description:
      'Reference compounds studied in metabolic, mitochondrial and cellular bioenergetic research pathways.',
  },
  {
    id: 'cognitive-neuropeptides',
    label: 'Neural Signalling Research Peptides',
    shortLabel: 'Neural Signalling',
    description:
      'Neuropeptides examined in neural signalling, neurochemistry and behavioural research models.',
  },
  {
    id: 'pigmentation',
    label: 'Melanocortin Pathway Research Peptides',
    shortLabel: 'Melanocortin',
    description:
      'Melanocortin receptor analogues studied in pigmentation pathway and receptor research.',
  },
  {
    id: 'reconstitution',
    label: 'Laboratory & Research Supplies',
    shortLabel: 'Lab Supplies',
    description:
      'Sterile diluents and laboratory consumables used in the reconstitution of lyophilised research peptides.',
  },
];

type LeafCategory = Exclude<ProductCategory, 'all'>;

/**
 * Slug → category. Exact slug matches take priority over the keyword rules below.
 * Mirrors the reference PRODUCT_CATEGORY_MAP (handle → category), adapted to our
 * WooCommerce product slugs. Add new products here when they're added to the catalogue.
 */
export const PRODUCT_CATEGORY_MAP: Record<string, LeafCategory> = {
  // Growth Hormone Secretagogues
  'cjc-1295-ipamorelin-blend-10mg-no-dac': 'growth-hormone-secretagogues',
  'cjc-1295-ipamorelin-10mg': 'growth-hormone-secretagogues',
  'sermorelin-10mg': 'growth-hormone-secretagogues',
  'tesamorelin-10mg': 'growth-hormone-secretagogues',

  // Tissue Matrix & Cellular Signalling
  'bpc-157-tb-500-blend-10mg': 'tissue-repair',
  'bpc157-tb500-10mg': 'tissue-repair',
  'ghk-cu-50mg': 'tissue-repair',
  'ahk-cu-50mg': 'tissue-repair',
  'ahk-cu-100mg': 'tissue-repair',
  'glow-70mg': 'tissue-repair',
  'kpv-10mg': 'tissue-repair',

  // Metabolic & Longevity
  retatrutide: 'metabolic-longevity',
  'retatrutide-10mg': 'metabolic-longevity',
  'retatrutide-20mg': 'metabolic-longevity',
  'mots-c': 'metabolic-longevity',
  'mots-c-20mg': 'metabolic-longevity',
  'mots-c-40mg': 'metabolic-longevity',
  'nad-500mg': 'metabolic-longevity',

  // Cognitive & Neuropeptides
  'selank-10mg': 'cognitive-neuropeptides',
  'semax-10mg': 'cognitive-neuropeptides',
  'dsip-10mg': 'cognitive-neuropeptides',

  // Pigmentation
  'melanotan-2-10mg': 'pigmentation',

  // Reconstitution
  'bac-water': 'reconstitution',
  'bac-water-10ml': 'reconstitution',
};

/**
 * Keyword rules applied when a slug isn't in PRODUCT_CATEGORY_MAP. Matches on the
 * product slug (handle equivalent), keeping the reference's keyword-driven semantics
 * so new variant slugs (e.g. "mots-c-60mg") still classify correctly. First match wins.
 */
const KEYWORD_RULES: { match: RegExp; category: LeafCategory }[] = [
  { match: /(cjc|ipamorelin|sermorelin|tesamorelin)/i, category: 'growth-hormone-secretagogues' },
  { match: /(bpc|tb-?500|ghk|ahk|glow|kpv)/i, category: 'tissue-repair' },
  { match: /(selank|semax|dsip)/i, category: 'cognitive-neuropeptides' },
  { match: /(melanotan|mt-?2)/i, category: 'pigmentation' },
  { match: /(bac-?water|bacteriostatic|diluent)/i, category: 'reconstitution' },
  { match: /(retatrutide|mots-?c|nad)/i, category: 'metabolic-longevity' },
];

/**
 * Resolve a product's research-pathway category from its slug/name.
 * Accepts our Product type (or a bare slug). Unmatched products default to
 * "metabolic-longevity" so they remain visible — same fallback as the reference.
 */
export function getProductCategory(input: Product | string): LeafCategory {
  const slug = typeof input === 'string' ? input : input.slug;
  const exact = PRODUCT_CATEGORY_MAP[slug];
  if (exact) return exact;

  const haystack = typeof input === 'string' ? slug : `${input.slug} ${input.name}`;
  for (const rule of KEYWORD_RULES) {
    if (rule.match.test(haystack)) return rule.category;
  }
  return 'metabolic-longevity';
}
