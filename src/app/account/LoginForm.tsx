// src/app/account/LoginForm.tsx
'use client';

import { useState } from 'react';

export default function LoginForm({ error }: { error?: string }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/auth/magic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string };
        setSubmitError(body.error ?? 'Something went wrong. Please try again.');
        return;
      }
      setSent(true);
    } catch {
      setSubmitError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="text-center py-8">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-7 h-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
          </svg>
        </div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-2">Check your inbox</h2>
        <p className="text-sm text-muted-foreground">
          We sent a login link to <strong className="text-foreground">{email}</strong>.
          It expires in 15 minutes.
        </p>
      </div>
    );
  }

  return (
    <div>
      {error === 'invalid-link' && (
        <div className="mb-6 p-4 rounded-lg border border-destructive/20 bg-destructive/5">
          <p className="text-sm text-destructive">
            That login link has expired or is invalid. Please request a new one.
          </p>
        </div>
      )}
      <h1 className="font-display text-2xl font-semibold text-foreground mb-1">
        Log in to your account
      </h1>
      <p className="text-sm text-muted-foreground mb-8">
        Enter your email and we&apos;ll send you a login link.
      </p>
      {submitError && (
        <div className="mb-4 p-3 rounded-lg border border-destructive/20 bg-destructive/5">
          <p className="text-sm text-destructive">{submitError}</p>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1.5">
            Email address
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-11 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 transition"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-lg text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-60"
        >
          {loading ? 'Sending…' : 'Send login link'}
        </button>
      </form>
    </div>
  );
}
