'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const STORAGE_KEY = 'pf-age-confirmed';

/**
 * 18+ / research-use-only age gate shown before entering the site.
 * Renders by default (SSR-safe, no content flash for new visitors); hides once
 * the visitor has confirmed (persisted in localStorage).
 */
export default function AgeGate() {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only readable post-mount
    if (localStorage.getItem(STORAGE_KEY) === '1') setOpen(false);
  }, []);

  // Lock background scroll while the gate is visible.
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  function confirm() {
    localStorage.setItem(STORAGE_KEY, '1');
    setOpen(false);
  }

  function leave() {
    window.location.href = 'https://www.google.com';
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-foreground/70 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-background shadow-2xl px-7 py-9 sm:px-10 sm:py-10 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-primary">
          Research Use Only
        </p>
        <p className="mt-1 text-2xl font-bold text-foreground" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
          pureform
        </p>

        <hr className="my-6 border-border" />

        <h2 id="age-gate-title" className="font-display text-3xl sm:text-4xl font-bold text-foreground">
          Confirm your age
        </h2>
        <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
          All products are supplied strictly for laboratory and research use only — not
          for human or veterinary use. By entering, you confirm you are 18 or older and
          agree to our{' '}
          <Link href="/terms-of-service" className="text-primary underline underline-offset-2 hover:text-primary/80">
            Terms &amp; Conditions
          </Link>.
        </p>

        <button
          type="button"
          onClick={confirm}
          className="mt-7 w-full h-12 inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground text-xs font-semibold uppercase tracking-[0.16em] shadow-lg hover:bg-primary/90 transition-colors"
        >
          I&apos;m 18 or older — Enter
        </button>

        <p className="mt-5 text-xs text-muted-foreground">
          Under 18?{' '}
          <button type="button" onClick={leave} className="font-semibold text-primary hover:text-primary/80 underline underline-offset-2">
            Leave this site
          </button>
        </p>
      </div>
    </div>
  );
}
