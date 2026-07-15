'use client';

import { useState } from 'react';
import { Mail, MapPin, Clock, ShieldCheck, Loader2 } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Reveal from '@/components/Reveal';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

interface FormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export default function ContactPage() {
  const [form, setForm] = useState<FormData>({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  function handleInput(field: keyof FormData) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to send message');
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="overflow-hidden">
        <section className="relative pt-24 md:pt-32 pb-20 md:pb-28 overflow-hidden bg-mesh-soft">
          <div className="absolute inset-0 bg-grid-soft pointer-events-none opacity-60" />
          <div className="container max-w-5xl relative">
            <Reveal className="text-center mb-14 max-w-2xl mx-auto">
              <p className="text-[10.5px] uppercase tracking-[0.28em] font-semibold text-primary mb-3">Researcher Support</p>
              <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground mb-4 leading-[1.1]">
                Get in touch with our <span className="text-shimmer">laboratory team</span>
              </h1>
              <p className="text-muted-foreground">
                Questions about a specific lot, dispatch status, analytical documentation, or
                bulk research enquiries — our Australian-based team responds within 24 hours.
              </p>
            </Reveal>

            <div className="grid md:grid-cols-5 gap-6 md:gap-10">
              {/* Info */}
              <Reveal delay={80} className="md:col-span-2 space-y-3">
                {[
                  { Icon: Mail, label: 'Email', value: 'pureformpeptides.store@gmail.com' },
                  { Icon: MapPin, label: 'Location', value: 'Australia-wide dispatch · AusPost Express' },
                  { Icon: Clock, label: 'Response Time', value: 'Within 24 hours, Mon–Fri AEST' },
                  { Icon: ShieldCheck, label: 'Confidentiality', value: 'Encrypted contact form · GDPR-aware' },
                ].map(({ Icon, label, value }) => (
                  <div key={label} className="card-premium p-5 flex items-start gap-4">
                    <div className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] tracking-[0.2em] uppercase font-semibold text-muted-foreground">{label}</p>
                      <p className="text-sm text-foreground mt-1 break-words">{value}</p>
                    </div>
                  </div>
                ))}
              </Reveal>

              {/* Form */}
              <Reveal delay={150} className="md:col-span-3">
                {submitted ? (
                  <div className="card-premium p-6 md:p-8 text-center py-16">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <Mail className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-foreground mb-2">Message Sent!</h3>
                    <p className="text-sm text-muted-foreground">
                      Thank you for reaching out. We&apos;ll get back to you within 24 hours.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="card-premium p-6 md:p-8 space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] tracking-[0.2em] uppercase font-semibold text-muted-foreground">Name</label>
                        <Input
                          name="name"
                          placeholder="Dr. Jane Smith"
                          required
                          className="h-11"
                          value={form.name}
                          onChange={handleInput('name')}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] tracking-[0.2em] uppercase font-semibold text-muted-foreground">Email</label>
                        <Input
                          name="email"
                          type="email"
                          placeholder="researcher@lab.edu.au"
                          required
                          className="h-11"
                          value={form.email}
                          onChange={handleInput('email')}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] tracking-[0.2em] uppercase font-semibold text-muted-foreground">Subject</label>
                      <Input
                        name="subject"
                        placeholder="Lot enquiry, dispatch, bulk supply…"
                        className="h-11"
                        value={form.subject}
                        onChange={handleInput('subject')}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] tracking-[0.2em] uppercase font-semibold text-muted-foreground">Message</label>
                      <Textarea
                        name="message"
                        placeholder="Tell us about your research enquiry…"
                        rows={6}
                        required
                        value={form.message}
                        onChange={handleInput('message')}
                      />
                    </div>
                    {error && (
                      <p className="text-xs text-destructive">{error}</p>
                    )}
                    <Button
                      type="submit"
                      variant="hero"
                      className="w-full h-12 text-[11px] tracking-[0.22em] uppercase font-semibold glow-primary glow-primary-hover press"
                      disabled={submitting}
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Sending…
                        </>
                      ) : (
                        'Send Message'
                      )}
                    </Button>
                    <p className="text-[11px] text-muted-foreground text-center pt-1">
                      All enquiries are treated as research-use-only correspondence. We do not
                      provide dosing, medical, or human-use guidance.
                    </p>
                  </form>
                )}
              </Reveal>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
