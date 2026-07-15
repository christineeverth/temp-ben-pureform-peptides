'use client';

import { useState } from 'react';
import { Star, ChevronLeft, ChevronRight, BadgeCheck } from 'lucide-react';
import type { Review } from '@/lib/reviews';

const StarRating = ({ rating, size = 14 }: { rating: number; size?: number }) => (
  <div className="flex gap-0.5" aria-label={`${rating} out of 5`}>
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        className={star <= rating ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground/25'}
        style={{ width: size, height: size }}
      />
    ))}
  </div>
);

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

interface ProductReviewsProps {
  reviews: Review[];
  productName: string;
  /**
   * Deterministic display review count (5–30) — single source of truth shared
   * with the product card / detail rating row. Drives the summary header so the
   * "(N)" stays consistent everywhere. The review cards below still render the
   * real entries from reviews.json.
   */
  displayCount: number;
}

export default function ProductReviews({ reviews, productName, displayCount }: ProductReviewsProps) {
  const [page, setPage] = useState(0);

  const perPage = 3;
  const totalPages = Math.max(1, Math.ceil(reviews.length / perPage));
  const visible = reviews.slice(page * perPage, page * perPage + perPage);
  // Owner requirement: summary header is always 5.0 across `displayCount` orders.
  const avg = 5;

  // Distribution bars reflect the all-5-star summary (every rating is a 5).
  const dist = [5, 4, 3, 2, 1].map((r) => ({
    r,
    count: r === 5 ? displayCount : 0,
  }));

  return (
    <div>
      <div className="rounded-2xl border border-border bg-gradient-to-b from-muted/30 to-transparent p-6 md:p-8 mb-8">
        <div className="grid md:grid-cols-[auto_1fr] gap-6 md:gap-10 items-center">
          <div className="text-center md:text-left md:border-r md:border-border md:pr-10">
            <p className="text-xs uppercase tracking-[0.25em] font-medium text-primary mb-2">
              Researcher Feedback
            </p>
            <div className="font-display text-4xl md:text-5xl font-semibold text-foreground leading-none mb-2">
              {avg.toFixed(1)}
            </div>
            <div className="flex justify-center md:justify-start mb-2">
              <StarRating rating={Math.round(avg)} size={18} />
            </div>
            <p className="text-xs text-muted-foreground">
              Based on {displayCount} verified {displayCount === 1 ? 'order' : 'orders'}
            </p>
          </div>
          <div className="space-y-1.5">
            {dist.map(({ r, count }) => {
              const pct = displayCount ? (count / displayCount) * 100 : 0;
              return (
                <div key={r} className="flex items-center gap-3 text-xs">
                  <span className="w-3 text-muted-foreground">{r}</span>
                  <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                  <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-yellow-500/80 transition-all duration-700"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-muted-foreground tabular-nums">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {reviews.length === 0 && (
        <p className="text-center text-sm text-muted-foreground mb-4">
          Written feedback for {productName} is collected after dispatch.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        {visible.map((review, i) => (
          <article
            key={`${review.author}-${page}-${i}`}
            className="group h-full rounded-xl border border-border bg-card p-5 flex flex-col transition-all duration-300 hover:border-primary/40 hover:shadow-[0_8px_24px_-12px_hsl(var(--primary)/0.15)] hover:-translate-y-0.5"
          >
            <StarRating rating={review.rating} size={14} />
            <p className="text-sm text-foreground mt-3 mb-4 leading-relaxed flex-1">{review.text}</p>
            <div className="flex items-center gap-2.5 pt-3 border-t border-border/60">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[11px] font-semibold ring-1 ring-primary/15">
                {initials(review.author)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="font-medium text-foreground text-xs truncate">{review.author}</span>
                  <BadgeCheck className="w-3 h-3 text-primary shrink-0" />
                </div>
                <span className="text-[10px] text-muted-foreground">
                  Verified order ·{' '}
                  {new Date(review.date).toLocaleDateString('en-AU', {
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mb-2">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="w-9 h-9 flex items-center justify-center rounded-full border border-border bg-card text-foreground disabled:opacity-30 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
            aria-label="Previous"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs text-muted-foreground tabular-nums">
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page === totalPages - 1}
            className="w-9 h-9 flex items-center justify-center rounded-full border border-border bg-card text-foreground disabled:opacity-30 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
            aria-label="Next"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
