'use client';

import { startTransition, useDeferredValue, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';

interface SearchResult {
  slug: string;
  name: string;
  price: number;
  img: string;
  alt: string;
  inStock: boolean;
}

export default function ProductSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const deferredQuery = useDeferredValue(query.trim());
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    if (open) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!open || deferredQuery.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    fetch(`/api/products/search?q=${encodeURIComponent(deferredQuery)}`, {
      signal: controller.signal,
    })
      .then((response) => response.json())
      .then((data: { results?: SearchResult[] }) => {
        startTransition(() => {
          setResults(data.results ?? []);
        });
      })
      .catch(() => {
        startTransition(() => setResults([]));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [deferredQuery, open]);

  return (
    <div ref={panelRef} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        className="relative p-2 text-foreground/70 hover:text-foreground transition-colors"
        aria-label="Search products"
        aria-expanded={open}
      >
        {open ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-[60] mt-3 w-[min(92vw,30rem)] rounded-2xl border border-border bg-background/95 p-3 shadow-2xl backdrop-blur-md sm:p-4">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search peptides, blends, BAC water..."
              className="h-11 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <div className="mt-3 max-h-[24rem] overflow-y-auto">
            {deferredQuery.length < 2 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                Type at least 2 characters to search products.
              </p>
            ) : loading ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">Searching…</p>
            ) : results.length === 0 ? (
              <div className="px-2 py-3">
                <p className="text-sm text-muted-foreground">No products found.</p>
                <Link
                  href={`/products?search=${encodeURIComponent(deferredQuery)}`}
                  onClick={() => setOpen(false)}
                  className="mt-3 inline-flex text-sm font-medium text-primary hover:underline"
                >
                  Search the full catalogue
                </Link>
              </div>
            ) : (
              <div className="space-y-1">
                {results.map((result) => (
                  <Link
                    key={result.slug}
                    href={`/product/${result.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/70"
                  >
                    <div className="h-14 w-14 overflow-hidden rounded-lg border border-border bg-muted shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={result.img} alt={result.alt} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{result.name}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          AUD {result.price.toFixed(2)}
                        </span>
                        <span className={`text-[10px] font-medium uppercase tracking-wide ${result.inStock ? 'text-primary' : 'text-muted-foreground'}`}>
                          {result.inStock ? 'In Stock' : 'Sold Out'}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
                <Link
                  href={`/products?search=${encodeURIComponent(deferredQuery)}`}
                  onClick={() => setOpen(false)}
                  className="mt-1 flex items-center justify-center rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  View all results
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
