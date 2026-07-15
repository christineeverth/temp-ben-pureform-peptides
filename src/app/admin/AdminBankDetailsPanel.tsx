'use client';

import { useEffect, useState } from 'react';

interface BankDetails {
  bank: string;
  accountName: string;
  bsb: string;
  account: string;
}

const EMPTY: BankDetails = { bank: '', accountName: '', bsb: '', account: '' };

const FIELDS: Array<{ key: keyof BankDetails; label: string; placeholder: string }> = [
  { key: 'bank', label: 'Bank Name', placeholder: 'Commonwealth Bank of Australia' },
  { key: 'accountName', label: 'Account Name', placeholder: 'PUREFORMRESEARCH PTY LTD' },
  { key: 'bsb', label: 'BSB', placeholder: '067 873' },
  { key: 'account', label: 'Account Number', placeholder: '2381 6954' },
];

export default function AdminBankDetailsPanel() {
  const [form, setForm] = useState<BankDetails>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetch('/api/admin/bank-details', { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d: BankDetails) => setForm({
        bank: d.bank ?? '', accountName: d.accountName ?? '', bsb: d.bsb ?? '', account: d.account ?? '',
      }))
      .catch(() => setError('Could not load current bank details.'))
      .finally(() => setLoading(false));
  }, []);

  function patch(p: Partial<BankDetails>) {
    setForm((prev) => ({ ...prev, ...p }));
    setSuccess('');
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.bank || !form.accountName || !form.bsb || !form.account) {
      setError('All fields are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/bank-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(form),
      });
      const data = await res.json() as Partial<BankDetails> & { error?: string };
      if (!res.ok || data.error) throw new Error(data.error || 'Save failed');
      setSuccess('Bank details saved. They now show on the order success page and in customer emails.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save bank details.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-8">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-gray-200 mb-1">Bank Transfer Details</h2>
        <p className="text-xs text-gray-500 mb-5">
          Shown to customers paying by bank transfer — on the order confirmation page and in the
          confirmation email. Stored in WooCommerce (Direct Bank Transfer settings).
        </p>

        {loading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : (
          <form onSubmit={(e) => { void handleSubmit(e); }} className="flex flex-col gap-4">
            {FIELDS.map((f) => (
              <div key={f.key} className="flex flex-col gap-1.5">
                <label className="text-xs text-gray-400 font-medium">{f.label}</label>
                <input
                  type="text"
                  value={form[f.key]}
                  placeholder={f.placeholder}
                  onChange={(e) => patch({ [f.key]: e.target.value })}
                  className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
            ))}

            {error && <p className="text-red-400 text-sm">{error}</p>}
            {success && <p className="text-green-400 text-sm">{success}</p>}

            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
            >
              {saving ? 'Saving…' : 'Save Bank Details'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
