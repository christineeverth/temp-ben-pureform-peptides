'use client';

import { useEffect, useMemo, useState } from 'react';
import type { EmailLead } from '@/types/emailLeads';

interface Props {
  active: boolean;
}

function sourceBadge(source: string): string {
  switch (source) {
    case 'coupon':
      return 'bg-yellow-950/60 text-yellow-300 border-yellow-800/50';
    case 'signup':
      return 'bg-blue-950/60 text-blue-300 border-blue-800/50';
    case 'order':
      return 'bg-green-950/60 text-green-300 border-green-800/50';
    default:
      return 'bg-gray-800 text-gray-300 border-gray-700';
  }
}

export default function AdminEmailLeadsPanel({ active }: Props) {
  const [leads, setLeads] = useState<EmailLead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  async function loadLeads() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/email-leads');
      const data = await res.json() as { leads?: EmailLead[]; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Failed to load email leads.');
        return;
      }
      setLeads(data.leads ?? []);
    } catch {
      setError('Failed to load email leads.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!active) return;
    void loadLeads();
  }, [active]);

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((lead) =>
      lead.email.toLowerCase().includes(q) ||
      lead.firstName.toLowerCase().includes(q) ||
      lead.lastName.toLowerCase().includes(q) ||
      lead.sources.some((source) => source.includes(q)),
    );
  }, [leads, query]);

  const counts = useMemo(() => ({
    total: leads.length,
    coupon: leads.filter((lead) => lead.sources.includes('coupon')).length,
    signup: leads.filter((lead) => lead.sources.includes('signup')).length,
    order: leads.filter((lead) => lead.sources.includes('order')).length,
  }), [leads]);

  async function handleRemove(email: string) {
    const confirmed = window.confirm(`Remove ${email} from the admin email list?`);
    if (!confirmed) return;

    try {
      const res = await fetch('/api/admin/email-leads', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error();
      setLeads((prev) => prev.filter((lead) => lead.email !== email));
    } catch {
      setError('Could not remove that email.');
    }
  }

  return (
    <div className="px-4 sm:px-6 py-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-sm font-semibold text-gray-200">Email Leads</h2>
          <p className="text-xs text-gray-500 mt-1">
            Coupon emails, account signups, and order emails in one place.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { void loadLeads(); }}
            className="bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg px-3 py-1.5 text-xs font-medium border border-gray-700 transition-colors"
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <a
            href="/api/admin/email-leads?format=csv"
            className="bg-blue-600 hover:bg-blue-500 text-white rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
          >
            Download CSV
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total Emails', value: counts.total, tone: 'border-gray-800 bg-gray-900 text-gray-100' },
          { label: 'Coupon', value: counts.coupon, tone: 'border-yellow-800/50 bg-yellow-950/30 text-yellow-300' },
          { label: 'Signups', value: counts.signup, tone: 'border-blue-800/50 bg-blue-950/30 text-blue-300' },
          { label: 'Orders', value: counts.order, tone: 'border-green-800/50 bg-green-950/30 text-green-300' },
        ].map((card) => (
          <div key={card.label} className={`rounded-xl border px-4 py-4 ${card.tone}`}>
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-xs mt-1 opacity-80">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-4">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search email, name, or source"
          className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 placeholder:text-gray-600"
        />
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-800/50 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-left">
              <th className="px-4 py-3 text-gray-400 font-medium">Email</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Name</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Source</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Updated</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-gray-500">Loading…</td>
              </tr>
            ) : filteredLeads.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                  {query ? 'No matching emails found.' : 'No emails stored yet.'}
                </td>
              </tr>
            ) : (
              filteredLeads.map((lead, idx) => (
                <tr
                  key={lead.email}
                  className={`border-b border-gray-800/60 ${idx % 2 === 0 ? 'bg-gray-900' : 'bg-gray-950'}`}
                >
                  <td className="px-4 py-3 text-gray-100 font-medium">{lead.email}</td>
                  <td className="px-4 py-3 text-gray-400">
                    {lead.firstName || lead.lastName ? `${lead.firstName} ${lead.lastName}`.trim() : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {lead.sources.map((source) => (
                        <span
                          key={source}
                          className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded border ${sourceBadge(source)}`}
                        >
                          {source}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {new Date(lead.updatedAt).toLocaleString('en-AU', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => { void handleRemove(lead.email); }}
                      className="bg-red-950/60 hover:bg-red-900/60 text-red-300 hover:text-red-200 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors border border-red-800/50"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
