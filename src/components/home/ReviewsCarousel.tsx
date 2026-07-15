'use client';

import { useEffect, useRef, useState } from 'react';
import { Star, ChevronLeft, ChevronRight, BadgeCheck, Quote } from 'lucide-react';
import Reveal from '@/components/home/Reveal';

export interface CarouselReview {
  author: string;
  rating: number;
  text: string;
  /** Product display name shown under the author. */
  product: string;
}

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

const StarRow = ({ rating }: { rating: number }) => (
  <div className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((s) => (
      <Star
        key={s}
        className={`w-4 h-4 ${s <= rating ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground/25'}`}
      />
    ))}
  </div>
);

const ReviewCardView = ({ review }: { review: CarouselReview }) => (
  <div className="group h-full rounded-2xl border border-border bg-card p-6 flex flex-col text-left transition-all duration-300 hover:border-primary/40 hover:shadow-[0_8px_30px_-12px_hsl(var(--primary)/0.18)] hover:-translate-y-0.5">
    <div className="flex items-center justify-between mb-4">
      <StarRow rating={review.rating} />
      <Quote className="w-5 h-5 text-primary/30 group-hover:text-primary/60 transition-colors" />
    </div>
    <p className="text-[15px] leading-relaxed text-foreground mb-5 flex-1">{review.text}</p>
    <div className="flex items-center gap-3 pt-4 border-t border-border/60">
      <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold ring-1 ring-primary/15">
        {initials(review.author)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-foreground text-sm truncate">{review.author}</span>
          <BadgeCheck className="w-3.5 h-3.5 text-primary shrink-0" />
        </div>
        <span className="text-[11px] text-muted-foreground truncate block">
          Verified order · {review.product}
        </span>
      </div>
    </div>
  </div>
);

interface ReviewsCarouselProps {
  reviews: CarouselReview[];
}

// Reviews are chunked into fixed pages of PAGE_SIZE cards. The column count
// within a page is PURE CSS (grid-cols-1 / sm:grid-cols-2 / lg:grid-cols-4), so
// SSR renders the correct desktop layout with no hydration reflow. JS only
// advances which page is in view via translateX.
const PAGE_SIZE = 4;
const AUTOPLAY_MS = 7000;

export default function ReviewsCarousel({ reviews }: ReviewsCarouselProps) {
  const [page, setPage] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalPages = Math.max(1, Math.ceil(reviews.length / PAGE_SIZE));
  const showNav = totalPages > 1;

  const startTimer = () => {
    if (timer.current) clearInterval(timer.current);
    if (totalPages <= 1) return;
    timer.current = setInterval(() => setPage((p) => (p + 1) % totalPages), AUTOPLAY_MS);
  };
  const stopTimer = () => {
    if (timer.current) clearInterval(timer.current);
  };

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages - 1));
  }, [totalPages]);

  // Autoplay — restarts whenever page count changes.
  useEffect(() => {
    startTimer();
    return stopTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalPages]);

  if (reviews.length === 0) return null;

  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  // Manual nav resets the autoplay timer so the carousel doesn't jump right after a click.
  const prev = () => {
    setPage((p) => (p - 1 + totalPages) % totalPages);
    startTimer();
  };
  const next = () => {
    setPage((p) => (p + 1) % totalPages);
    startTimer();
  };

  return (
    <section className="py-16 md:py-24 bg-gradient-to-b from-background via-muted/20 to-background">
      <div className="container">
        <Reveal>
          <div className="text-center mb-12 md:mb-14 max-w-2xl mx-auto">
            <p className="text-xs uppercase tracking-[0.28em] font-medium text-primary mb-3">
              Researcher Feedback
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-foreground mb-4">
              Feedback from recent orders
            </h2>
            <p className="text-muted-foreground text-[15px] leading-relaxed">
              Simple, unedited feedback from customers on ordering, packaging, dispatch and support.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground">
              <StarRow rating={Math.round(avg)} />
              <span className="font-medium text-foreground">{avg.toFixed(1)}</span>
              <span>· {reviews.length} verified orders</span>
            </div>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div
            className="relative flex items-center"
            onMouseEnter={stopTimer}
            onMouseLeave={startTimer}
          >
            {showNav && (
              <button
                onClick={prev}
                className="hidden md:flex shrink-0 w-10 h-10 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all mr-4"
                aria-label="Previous reviews"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <div className="flex-1 min-w-0 overflow-hidden">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${page * 100}%)` }}
              >
                {Array.from({ length: totalPages }).map((_, pageIdx) => (
                  <div key={pageIdx} className="shrink-0 w-full">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {reviews
                        .slice(pageIdx * PAGE_SIZE, pageIdx * PAGE_SIZE + PAGE_SIZE)
                        .map((review, i) => (
                          <ReviewCardView key={`${pageIdx}-${i}`} review={review} />
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {showNav && (
              <button
                onClick={next}
                className="hidden md:flex shrink-0 w-10 h-10 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all ml-4"
                aria-label="Next reviews"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {showNav && (
            <div className="flex items-center justify-center gap-3 mt-8 md:hidden">
              <button
                onClick={prev}
                className="w-10 h-10 flex items-center justify-center rounded-full border border-border bg-card text-foreground"
                aria-label="Previous"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={next}
                className="w-10 h-10 flex items-center justify-center rounded-full border border-border bg-card text-foreground"
                aria-label="Next"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
