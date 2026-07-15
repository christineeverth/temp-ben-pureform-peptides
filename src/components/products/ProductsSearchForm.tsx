'use client';

import { FormEvent, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';

interface Props {
  initialSearch: string;
  categorySlug?: string;
}

export default function ProductsSearchForm({ initialSearch, categorySlug }: Props) {
  const [search, setSearch] = useState(initialSearch);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function submit(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    const nextSearch = search.trim();

    if (nextSearch) params.set('search', nextSearch);
    else params.delete('search');

    if (categorySlug) params.set('category', categorySlug);
    else params.delete('category');

    router.push(params.toString() ? `${pathname}?${params.toString()}` : pathname);
  }

  function clearSearch() {
    setSearch('');
    const params = new URLSearchParams(searchParams.toString());
    params.delete('search');
    if (categorySlug) params.set('category', categorySlug);
    router.push(params.toString() ? `${pathname}?${params.toString()}` : pathname);
  }

  return (
    <form onSubmit={submit} className="mt-6 max-w-xl">
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-background/90 px-3 shadow-sm">
        <Search className="h-4 w-4 text-muted-foreground shrink-0" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search the catalogue"
          className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        {search && (
          <button
            type="button"
            onClick={clearSearch}
            className="p-1 text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          className="inline-flex h-9 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Search
        </button>
      </div>
    </form>
  );
}
