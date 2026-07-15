'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { X, Loader2 } from 'lucide-react';

const STORAGE_KEY = 'pp_popup_dismissed';

const POPUP_EXCLUDED_PATHS = ['/admin', '/products', '/product', '/checkout'];

function isPopupExcludedPath(pathname: string): boolean {
  return POPUP_EXCLUDED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export default function EmailPopup() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [emailValid, setEmailValid] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isPopupExcludedPath(pathname)) return;
    if (localStorage.getItem(STORAGE_KEY)) return;
    const t = setTimeout(() => setVisible(true), 3000);
    return () => clearTimeout(t);
  }, [pathname]);

  function dismiss() {
    setVisible(false);
    localStorage.setItem(STORAGE_KEY, '1');
  }

  function handleEmailChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEmail(e.target.value);
    if (!emailValid) setEmailValid(true);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailValid(false);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed');
      setSuccess(true);
      localStorage.setItem(STORAGE_KEY, '1');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!visible || isPopupExcludedPath(pathname)) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center px-4"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) dismiss(); }}
    >
      <div
        className="relative w-full max-w-sm bg-background rounded-2xl shadow-2xl overflow-hidden"
        style={{ animation: 'fadeUp 0.3s ease-out' }}
      >
        {/* Close button */}
        <button
          onClick={dismiss}
          className="absolute top-4 right-4 p-1 text-muted-foreground hover:text-foreground transition-colors z-10"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-8 py-10 text-center">
          {success ? (
            <>
              <p className="font-display text-5xl font-bold text-primary mb-3" style={{ letterSpacing: '-1px' }}>
                Check your inbox!
              </p>
              <p className="text-base text-foreground font-medium mb-2">Coupon on its way</p>
              <p className="text-sm text-muted-foreground mb-8">
                We&apos;ve sent your <strong className="text-foreground">15% discount code</strong> to{' '}
                <span className="text-primary">{email}</span>.
              </p>
              <button
                onClick={dismiss}
                className="w-full h-12 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
              >
                Start Shopping
              </button>
            </>
          ) : (
            <>
              {/* Big headline */}
              <p
                className="font-display text-6xl font-bold text-primary mb-2"
                style={{ letterSpacing: '-2px', lineHeight: 1 }}
              >
                15% OFF
              </p>
              <p className="font-display text-xl font-semibold text-foreground mb-3">
                Your First Order
              </p>
              <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
                Enter your email below and we&apos;ll send you a discount code.
              </p>

              <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                <div>
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={handleEmailChange}
                    className={`w-full h-12 px-4 rounded-xl border text-sm text-foreground bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 transition ${
                      emailValid
                        ? 'border-input focus:ring-primary/30'
                        : 'border-destructive focus:ring-destructive/30'
                    }`}
                  />
                  {!emailValid && (
                    <p className="text-xs text-destructive mt-1.5 text-left">
                      Please enter a valid email address
                    </p>
                  )}
                  {error && (
                    <p className="text-xs text-destructive mt-1.5 text-left">{error}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    'Get My 15% Off'
                  )}
                </button>
              </form>

              <button
                onClick={dismiss}
                className="mt-4 text-xs text-muted-foreground hover:text-foreground transition-colors underline-offset-2 hover:underline"
              >
                No thanks, I&apos;ll pay full price
              </button>
            </>
          )}
        </div>
      </div>

      <style jsx global>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
