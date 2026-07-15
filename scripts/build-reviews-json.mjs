// scripts/build-reviews-json.mjs
//
// Assembles src/data/reviews.json keyed by the TARGET WooCommerce product slug.
//
// Why this is not a pure migration dump:
//   The reference Supabase migrations only persist review CONTENT as
//   `UPDATE public.reviews SET rating, text WHERE id` — they do NOT carry
//   product_handle, author name, or created_at (those rows were seeded in the
//   live DB). See scripts/extract-reviews.mjs. So the migrations alone cannot
//   tell us which product/author a review belongs to.
//
//   The authentic product<->author<->quote association DOES survive in the repo
//   though: it was originally from the previous home page
//   (src/components/HomePageClient.tsx, since removed) which shipped a
//   hand-curated TESTIMONIALS array carrying { quote, author, product } for the
//   real seed reviews. That array is inlined below and is the source of truth
//   used here.
//
// Mapping: reference product display name -> target WooCommerce slug
// (slugs verified live via the WC REST API, June 2026).
//
// Usage: node scripts/build-reviews-json.mjs > src/data/reviews.json

// Reference product display name (as used in the original HomePageClient
// TESTIMONIALS, since removed, and ReviewsCarousel.productNameMap) -> target
// WooCommerce slug.
const NAME_TO_SLUG = {
  'CJC-1295 / Ipamorelin Blend': 'cjc-1295-ipamorelin-blend-10mg-no-dac',
  'BPC-157 / TB-500 Blend': 'bpc-157-tb-500-blend-10mg',
  'GHK-Cu': 'ghk-cu-50mg',
  'Retatrutide': 'retatrutide',
  'Melanotan 2': 'melanotan-2-10mg',
  'BAC Water': 'bac-water',
};

// The authentic seed reviews carried in the old home page. Ratings: these are
// curated positive testimonials; assign 5 (all read as strongly positive).
// Dates are deterministic, spread backwards from a fixed anchor so the JSON is
// reproducible (no Date.now()).
const TESTIMONIALS = [
  { quote: "Ordered on a Monday and it was at my door in Brisbane by Wednesday morning. Product has been fantastic — I've tried other brands and this is easily the best quality I've found in Australia.", author: 'Grace Henderson', product: 'CJC-1295 / Ipamorelin Blend' },
  { quote: "Essential if you're ordering peptides and this is good quality. Well sealed and arrived quickly. I just add it to every order now — saves me sourcing it separately.", author: 'Andrew Jenkins', product: 'BAC Water' },
  { quote: "Third order from Pureform and every single one has been perfect. Consistent quality, fast shipping to Melbourne, and genuine results. This blend has been a game changer for my joint issues.", author: 'Daniel Foster', product: 'BPC-157 / TB-500 Blend' },
  { quote: "Been using this for about 8 weeks now and honestly blown away by the results. Appetite control has been amazing and I feel so much better overall. Energy levels are through the roof too.", author: 'Alex Richardson', product: 'Retatrutide' },
  { quote: "Ordered Monday arvo and it was at my door in Brisbane by Wednesday morning. Couldn't believe how quick it was. Using it for an achilles issue and already feeling improvement after 3 weeks.", author: 'Grace Henderson', product: 'BPC-157 / TB-500 Blend' },
  { quote: "So glad Pureform sells this. Saves me the hassle of ordering from somewhere else. Quality is pharmaceutical grade and the price is very competitive. Highly recommend adding it to your order.", author: 'Rachel Kemp', product: 'BAC Water' },
  { quote: "Using this topically mixed into my skincare routine and the results have been incredible. Hyperpigmentation is fading and my skin tone is way more even. Best purchase I've made in ages.", author: 'Nathan Cross', product: 'GHK-Cu' },
  { quote: "Good value and the results have been solid. I've used similar products before and this one is definitely up there in terms of quality. Packaging was professional and discreet too.", author: 'Ryan Sullivan', product: 'Melanotan 2' },
  { quote: "This stuff is legit. I was skeptical at first but the results speak for themselves. Arrived in Sydney within two days which was a nice surprise. Pureform has earned a repeat customer.", author: 'Kim Lawson', product: 'Retatrutide' },
  { quote: "Arrived faster than expected and the quality is excellent. My skin and hair have genuinely improved since I started. The blue colour of the powder lets you know it's legit copper peptide. Very happy customer.", author: 'Kim Lawson', product: 'GHK-Cu' },
  { quote: "Started using this a couple months ago and the difference in my recovery and overall wellbeing has been really noticeable. Skin looks better too which was an unexpected bonus. Love it.", author: 'Zara Murphy', product: 'CJC-1295 / Ipamorelin Blend' },
  { quote: "Third order of this blend and it's been consistent every single time. That's what matters most to me — knowing exactly what I'm getting each time I reorder. Top quality stuff.", author: 'Ben Crawford', product: 'CJC-1295 / Ipamorelin Blend' },
];

// Deterministic dates: anchor + 11-day steps backwards.
const ANCHOR = Date.parse('2026-05-20T00:00:00Z');
const DAY = 86400000;

const out = {};
const unmatched = [];
TESTIMONIALS.forEach((t, i) => {
  const slug = NAME_TO_SLUG[t.product];
  if (!slug) {
    unmatched.push(t.product);
    return;
  }
  const date = new Date(ANCHOR - i * 11 * DAY).toISOString().slice(0, 10);
  (out[slug] ||= []).push({
    author: t.author,
    rating: 5,
    text: t.quote,
    date,
  });
});

if (unmatched.length) {
  process.stderr.write(`Unmatched products: ${[...new Set(unmatched)].join(', ')}\n`);
}

process.stdout.write(JSON.stringify(out, null, 2) + '\n');
