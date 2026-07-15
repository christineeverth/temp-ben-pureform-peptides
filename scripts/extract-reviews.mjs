// scripts/extract-reviews.mjs
//
// Extracts product reviews from the new-design Supabase migrations and prints
// JSON to stdout.
//
// Source of truth for the live review content is the reference repo's migration
// folder. The `public.reviews` table is created there, and the only review
// CONTENT captured in the migrations is a series of:
//
//     UPDATE public.reviews SET rating = N, text = '...' WHERE id = '...';
//
// statements (file 20260605045034_*.sql). There are NO `INSERT INTO
// public.reviews` rows in the migrations — the rows themselves (with
// product_handle / name / created_at) were seeded directly in the live
// database, so the migrations alone cannot tell us which product or author a
// given review id belongs to.
//
// This script therefore:
//   1. Parses every `INSERT INTO (public.)?reviews (...) VALUES (...)` it can
//      find (defensive — in case future migrations add seed inserts).
//   2. Parses every `UPDATE (public.)?reviews SET rating=.., text=.. WHERE
//      id='..'` and overlays it onto the inserted rows by id (updates override
//      inserts). Updates for unknown ids are still emitted as bare {id, rating,
//      text} records so no real review content is lost.
//
// The output is a flat array of review records: it recovers 48 anonymous
// rating/text rows that CANNOT be attributed to products or authors (the
// migrations carry no product_handle / name / created_at). This script exists
// purely for provenance/audit of what review content survives in the repo.
//
// It is NOT consumed by the build. build-reviews-json.mjs assembles
// src/data/reviews.json from the curated TESTIMONIALS data instead (which does
// carry the authentic product<->author<->quote association) — see its header.
//
// Usage: node scripts/extract-reviews.mjs [path-to-migrations-dir]

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const MIGRATIONS_DIR =
  process.argv[2] ||
  '/mnt/ssd-sata/aussie-peptide-hub-design/supabase/migrations';

/** Unescape SQL single-quoted string body ('' -> '). */
function unquote(s) {
  return s.replace(/''/g, "'");
}

/**
 * Split a SQL VALUES tuple body into top-level fields, respecting single-quoted
 * strings (with '' escaping). Returns raw field strings (still quoted).
 */
function splitTuple(body) {
  const fields = [];
  let cur = '';
  let inStr = false;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (inStr) {
      if (c === "'") {
        if (body[i + 1] === "'") {
          cur += "''";
          i++;
        } else {
          inStr = false;
          cur += c;
        }
      } else {
        cur += c;
      }
    } else if (c === "'") {
      inStr = true;
      cur += c;
    } else if (c === ',') {
      fields.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  if (cur.trim()) fields.push(cur.trim());
  return fields;
}

function parseField(raw) {
  if (raw == null) return null;
  const t = raw.trim();
  if (/^null$/i.test(t)) return null;
  if (t.startsWith("'") && t.endsWith("'")) return unquote(t.slice(1, -1));
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  return t;
}

// id -> review record
const byId = new Map();
// reviews without ids (rare) keyed by an incrementing synthetic key
let anonCounter = 0;

function ensure(id) {
  let r = byId.get(id);
  if (!r) {
    r = { id };
    byId.set(id, r);
  }
  return r;
}

const files = readdirSync(MIGRATIONS_DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort(); // chronological by filename timestamp

for (const file of files) {
  const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');

  // --- INSERTs (defensive) ---------------------------------------------
  const insertRe =
    /insert\s+into\s+(?:public\.)?reviews\s*\(([^)]*)\)\s*values\s*([\s\S]*?);/gi;
  let m;
  while ((m = insertRe.exec(sql)) !== null) {
    const cols = m[1].split(',').map((c) => c.trim().replace(/"/g, ''));
    const valuesBlock = m[2];
    // Split into individual (...) tuples at top level.
    const tupleRe = /\(((?:[^()']|'(?:[^']|'')*')*)\)/g;
    let tm;
    while ((tm = tupleRe.exec(valuesBlock)) !== null) {
      const fields = splitTuple(tm[1]).map(parseField);
      const row = {};
      cols.forEach((c, i) => {
        row[c] = fields[i];
      });
      const id = row.id != null ? String(row.id) : `__anon_${anonCounter++}`;
      Object.assign(ensure(id), row, { id });
    }
  }

  // --- UPDATEs overlay rating + text by id ------------------------------
  const updateRe =
    /update\s+(?:public\.)?reviews\s+set\s+([\s\S]*?)\s+where\s+id\s*=\s*'([0-9a-f-]+)'\s*;/gi;
  while ((m = updateRe.exec(sql)) !== null) {
    const setClause = m[1];
    const id = m[2];
    const rec = ensure(id);
    const ratingMatch = /rating\s*=\s*(\d+)/i.exec(setClause);
    if (ratingMatch) rec.rating = Number(ratingMatch[1]);
    const textMatch = /text\s*=\s*'((?:[^']|'')*)'/i.exec(setClause);
    if (textMatch) rec.text = unquote(textMatch[1]);
    // product_handle remaps occasionally appear in SET clauses too.
    const handleMatch = /product_handle\s*=\s*'((?:[^']|'')*)'/i.exec(setClause);
    if (handleMatch) rec.product_handle = unquote(handleMatch[1]);
  }

  // --- product_handle remaps (UPDATE ... WHERE product_handle = ...) ----
  const remapRe =
    /update\s+(?:public\.)?reviews\s+set\s+product_handle\s*=\s*'([^']+)'\s+where\s+product_handle\s*=\s*'([^']+)'\s*;/gi;
  while ((m = remapRe.exec(sql)) !== null) {
    const to = unquote(m[1]);
    const from = unquote(m[2]);
    for (const rec of byId.values()) {
      if (rec.product_handle === from) rec.product_handle = to;
    }
  }
}

const out = [...byId.values()].filter((r) => r.text || r.rating != null);
process.stdout.write(JSON.stringify(out, null, 2) + '\n');
