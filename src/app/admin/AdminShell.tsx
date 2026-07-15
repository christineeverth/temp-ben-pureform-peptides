'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { WCOrder, WCProduct, WCProductVariation, WCCoupon } from './page';
import AdminOrdersClient from './AdminOrdersClient';
import AdminEmailLeadsPanel from './AdminEmailLeadsPanel';
import AdminBankDetailsPanel from './AdminBankDetailsPanel';
import type { PixelEvent } from '@/app/api/analytics/track/route';

// ── Types ─────────────────────────────────────────────────────────────────────

type Tab = 'orders' | 'products' | 'coupons' | 'emails' | 'bank' | 'password' | 'analytics';

// ── Product row state ─────────────────────────────────────────────────────────

interface ProductRowState {
  name: string;
  stock_quantity: number | null;
  regular_price: string;
  discount_percent: string;   // e.g. "15" → 15% off
  sale_ends_at: string;       // ISO date string "YYYY-MM-DD" or ''
  on_sale: boolean;
  saving: boolean;
}

interface VariationRowState {
  stock_quantity: number | null;
  regular_price: string;
  discount_percent: string;
  sale_ends_at: string;
  on_sale: boolean;
  saving: boolean;
}

/** Derive initial discount % from existing sale/regular prices. */
function initDiscountPercent(regular: string, sale: string): string {
  const r = parseFloat(regular);
  const s = parseFloat(sale);
  if (!r || !s || s >= r) return '';
  return String(Math.round((1 - s / r) * 10000) / 100); // 2 decimals
}

/** Convert WC ISO datetime to date-input value "YYYY-MM-DD". */
function isoToDateInput(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function buildProductState(products: WCProduct[]): Record<number, ProductRowState> {
  return Object.fromEntries(
    products.map((p) => [
      p.id,
      {
        name: p.name,
        stock_quantity: p.stock_quantity,
        regular_price: p.regular_price,
        discount_percent: initDiscountPercent(p.regular_price, p.sale_price),
        sale_ends_at: isoToDateInput(p.date_on_sale_to),
        on_sale: p.on_sale,
        saving: false,
      },
    ]),
  );
}

function buildVariationState(products: WCProduct[]): Record<number, VariationRowState> {
  return Object.fromEntries(
    products.flatMap((product) =>
      (product.stock_variations ?? []).map((variation) => [
        variation.id,
        {
          stock_quantity: variation.stock_quantity,
          regular_price: variation.regular_price,
          discount_percent: initDiscountPercent(variation.regular_price, variation.sale_price),
          sale_ends_at: isoToDateInput(variation.date_on_sale_to),
          on_sale: variation.on_sale,
          saving: false,
        },
      ]),
    ),
  );
}

function variationLabel(variation: WCProductVariation): string {
  const options = variation.attributes
    .map((attribute) => attribute.option || attribute.name)
    .filter(Boolean);

  return options.length > 0 ? options.join(' / ') : `Variation #${variation.id}`;
}

// ── Password form state ───────────────────────────────────────────────────────

interface PasswordFormState {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
  submitting: boolean;
  error: string;
  success: string;
}

const EMPTY_PASSWORD_FORM: PasswordFormState = {
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
  submitting: false,
  error: '',
  success: '',
};

// ── Coupon form state ─────────────────────────────────────────────────────────

interface CouponFormState {
  code: string;
  discount_type: 'percent' | 'fixed_cart' | 'fixed_product';
  amount: string;
  email_restriction: string;
  date_expires: string;
  submitting: boolean;
  error: string;
}

const EMPTY_COUPON_FORM: CouponFormState = {
  code: '',
  discount_type: 'percent',
  amount: '',
  email_restriction: '',
  date_expires: '',
  submitting: false,
  error: '',
};

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  orders: WCOrder[];
  products: WCProduct[];
  coupons: WCCoupon[];
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function AdminShell({ orders, products, coupons: initialCoupons }: Props) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('orders');
  const [productState, setProductState] = useState<Record<number, ProductRowState>>(() =>
    buildProductState(products),
  );
  const [variationState, setVariationState] = useState<Record<number, VariationRowState>>(() =>
    buildVariationState(products),
  );
  const [coupons, setCoupons] = useState<WCCoupon[]>(initialCoupons);
  const [couponForm, setCouponForm] = useState<CouponFormState>(EMPTY_COUPON_FORM);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [passwordForm, setPasswordForm] = useState<PasswordFormState>(EMPTY_PASSWORD_FORM);

  // ── Sign out ────────────────────────────────────────────────────────────────

  async function handleSignOut() {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  }

  // ── Product helpers ─────────────────────────────────────────────────────────

  function patchProduct(id: number, patch: Partial<ProductRowState>) {
    setProductState((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  }

  function patchVariation(id: number, patch: Partial<VariationRowState>) {
    setVariationState((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  }

  const handleStockBlur = useCallback(
    async (id: number) => {
      const row = productState[id];
      if (!row) return;
      patchProduct(id, { saving: true });
      try {
        await fetch(`/api/admin/products/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stock_quantity: row.stock_quantity,
            manage_stock: true,
          }),
        });
      } catch {
        // non-critical
      } finally {
        patchProduct(id, { saving: false });
      }
    },
    [productState],
  );

  const handleProductNameBlur = useCallback(
    async (id: number) => {
      const row = productState[id];
      if (!row) return;

      const name = row.name.trim();
      if (!name) return;

      patchProduct(id, { name, saving: true });
      try {
        await fetch(`/api/admin/products/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
      } catch {
        // non-critical
      } finally {
        patchProduct(id, { saving: false });
      }
    },
    [productState],
  );

  const handleVariationStockBlur = useCallback(
    async (productId: number, variationId: number) => {
      const row = variationState[variationId];
      if (!row) return;
      patchVariation(variationId, { saving: true });
      try {
        await fetch('/api/admin/product-variations', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId,
            variationId,
            stock_quantity: row.stock_quantity,
            manage_stock: true,
          }),
        });
      } catch {
        // non-critical
      } finally {
        patchVariation(variationId, { saving: false });
      }
    },
    [variationState],
  );

  const handleVariationRegularPriceBlur = useCallback(
    async (productId: number, variationId: number) => {
      const row = variationState[variationId];
      if (!row) return;
      patchVariation(variationId, { saving: true });
      try {
        await fetch('/api/admin/product-variations', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId,
            variationId,
            regular_price: row.regular_price,
          }),
        });
      } catch {
        // non-critical
      } finally {
        patchVariation(variationId, { saving: false });
      }
    },
    [variationState],
  );

  const saveVariationSale = useCallback(
    async (productId: number, variationId: number, patch: Partial<VariationRowState>) => {
      const row = { ...variationState[variationId], ...patch };
      if (!row) return;

      patchVariation(variationId, { ...patch, saving: true });

      const salePrice = row.on_sale ? computeSalePrice(row.regular_price, row.discount_percent) : '';
      const dateOnSaleTo = row.on_sale && row.sale_ends_at ? row.sale_ends_at : null;

      try {
        await fetch('/api/admin/product-variations', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId, variationId, sale_price: salePrice, date_on_sale_to: dateOnSaleTo }),
        });
      } catch {
        // non-critical
      } finally {
        patchVariation(variationId, { saving: false });
      }
    },
    [variationState],
  );

  const handleVariationSaleToggle = useCallback(
    async (productId: number, variationId: number, checked: boolean) => {
      const row = variationState[variationId];
      if (!row) return;
      const discountPct = (checked && !row.discount_percent) ? '10' : row.discount_percent;
      await saveVariationSale(productId, variationId, { on_sale: checked, discount_percent: discountPct });
    },
    [variationState, saveVariationSale],
  );

  /** Compute sale_price string from regular_price and discount_percent. Returns '' if invalid. */
  function computeSalePrice(regular: string, discountPct: string): string {
    const r = parseFloat(regular);
    const d = parseFloat(discountPct);
    if (!r || isNaN(d) || d <= 0 || d >= 100) return '';
    return (Math.round(r * (1 - d / 100) * 100) / 100).toFixed(2);
  }

  /** Save sale fields (toggle + discount % + end date) to WC. */
  const saveSale = useCallback(
    async (id: number, patch: Partial<ProductRowState>) => {
      const row = { ...productState[id], ...patch };
      if (!row) return;
      patchProduct(id, { ...patch, saving: true });

      const salePrice = row.on_sale ? computeSalePrice(row.regular_price, row.discount_percent) : '';
      const dateOnSaleTo = row.on_sale && row.sale_ends_at ? row.sale_ends_at : null;

      try {
        await fetch(`/api/admin/products/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sale_price: salePrice, date_on_sale_to: dateOnSaleTo }),
        });
      } catch {
        // non-critical
      } finally {
        patchProduct(id, { saving: false });
      }
    },
    [productState],
  );

  const handleSaleToggle = useCallback(
    async (id: number, checked: boolean) => {
      const row = productState[id];
      if (!row) return;
      // Default to 10% off if no discount entered yet
      const discountPct = (checked && !row.discount_percent) ? '10' : row.discount_percent;
      await saveSale(id, { on_sale: checked, discount_percent: discountPct });
    },
    [productState, saveSale],
  );

  const handleRegularPriceBlur = useCallback(
    async (id: number) => {
      const row = productState[id];
      if (!row) return;
      patchProduct(id, { saving: true });
      try {
        await fetch(`/api/admin/products/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ regular_price: row.regular_price }),
        });
      } catch {
        // non-critical
      } finally {
        patchProduct(id, { saving: false });
      }
    },
    [productState],
  );

  // ── Password helpers ────────────────────────────────────────────────────────

  function patchPasswordForm(patch: Partial<PasswordFormState>) {
    setPasswordForm((prev) => ({ ...prev, ...patch }));
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    patchPasswordForm({ error: '', success: '' });

    if (!passwordForm.oldPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      patchPasswordForm({ error: 'All fields are required.' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      patchPasswordForm({ error: 'New passwords do not match.' });
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      patchPasswordForm({ error: 'New password must be at least 8 characters.' });
      return;
    }

    patchPasswordForm({ submitting: true });
    try {
      const res = await fetch('/api/admin/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok) {
        patchPasswordForm({ error: data.error ?? 'Failed to update password.', submitting: false });
        return;
      }
      setPasswordForm({ ...EMPTY_PASSWORD_FORM, success: 'Password updated successfully.' });
    } catch {
      patchPasswordForm({ error: 'Network error.', submitting: false });
    }
  }

  // ── Coupon helpers ──────────────────────────────────────────────────────────

  function patchForm(patch: Partial<CouponFormState>) {
    setCouponForm((prev) => ({ ...prev, ...patch }));
  }

  async function handleCouponSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!couponForm.code || !couponForm.amount) {
      patchForm({ error: 'Code and amount are required.' });
      return;
    }
    patchForm({ submitting: true, error: '' });
    try {
      const body: Record<string, unknown> = {
        code: couponForm.code.toUpperCase(),
        discount_type: couponForm.discount_type,
        amount: couponForm.amount,
      };
      if (couponForm.email_restriction) {
        body.email_restrictions = [couponForm.email_restriction];
      }
      if (couponForm.date_expires) {
        body.date_expires = couponForm.date_expires;
      }
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        patchForm({ error: data.error ?? 'Failed to create coupon.', submitting: false });
        return;
      }
      const created = await res.json() as WCCoupon;
      setCoupons((prev) => [created, ...prev.filter((coupon) => coupon.id !== created.id)]);
      setCouponForm(EMPTY_COUPON_FORM);
    } catch (err) {
      patchForm({
        error: err instanceof Error ? err.message : 'Network error.',
        submitting: false,
      });
    }
  }

  async function handleCouponDelete(id: number) {
    try {
      await fetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
      setCoupons((prev) => prev.filter((c) => c.id !== id));
    } catch {
      // non-critical
    }
  }

  async function handleCopy(id: number, code: string) {
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  // ── Tab label ───────────────────────────────────────────────────────────────

  const TAB_LABELS: Record<Tab, string> = {
    orders: 'Orders',
    products: 'Products',
    coupons: 'Coupons',
    emails: 'Emails',
    bank: 'Bank Details',
    password: 'Password',
    analytics: '📊 Analytics',
  };

  // ── Analytics state ─────────────────────────────────────────────────────────

  const [pixelEvents, setPixelEvents] = useState<PixelEvent[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  useEffect(() => {
    if (activeTab !== 'analytics') return;
    setAnalyticsLoading(true);
    fetch('/api/analytics/events')
      .then((r) => r.json())
      .then((d: { events: PixelEvent[] }) => setPixelEvents(d.events ?? []))
      .catch(() => {})
      .finally(() => setAnalyticsLoading(false));
  }, [activeTab]);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-gray-900 border-b border-gray-800 px-4 sm:px-6 py-3 flex items-center justify-between">
        <h1 className="text-base font-semibold text-gray-100">
          Admin — {TAB_LABELS[activeTab]}
        </h1>
        <button
          onClick={handleSignOut}
          className="bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-gray-100 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors border border-gray-700"
        >
          Sign Out
        </button>
      </header>

      {/* Tab nav */}
      <nav className="sticky top-[49px] z-10 bg-gray-950 border-b border-gray-800 px-4 sm:px-6 flex gap-1 overflow-x-auto">
        {(['orders', 'products', 'coupons', 'emails', 'bank', 'password', 'analytics'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
              activeTab === tab
                ? 'bg-gray-800 text-white'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </nav>

      {/* Tab panels */}
      {activeTab === 'orders' && <AdminOrdersClient orders={orders} hideHeader />}

      {activeTab === 'products' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-900 border-b border-gray-800 text-left">
                <th className="px-4 py-3 text-gray-400 font-medium">Product</th>
                <th className="px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Stock Qty</th>
                <th className="px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Price (AUD)</th>
                <th className="px-4 py-3 text-gray-400 font-medium whitespace-nowrap">On Sale</th>
                <th className="px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Discount %</th>
                <th className="px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Sale Ends</th>
                <th className="px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product, idx) => {
                const row = productState[product.id];
                if (!row) return null;
                return (
                  <tr
                    key={product.id}
                    className={`border-b border-gray-800/60 ${idx % 2 === 0 ? 'bg-gray-900' : 'bg-gray-950'}`}
                  >
                    {/* Product name */}
                    <td className="px-4 py-3 text-gray-100 font-medium">
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) => patchProduct(product.id, { name: e.target.value })}
                        onBlur={() => handleProductNameBlur(product.id)}
                        disabled={row.saving}
                        className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-1.5 text-sm w-72 max-w-[18rem] focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-50"
                      />
                      {product.type === 'variable' && (product.stock_variations ?? []).length > 0 && (
                        <div className="mt-3 flex min-w-[520px] flex-col gap-2">
                          {product.stock_variations?.map((variation) => {
                            const variationRow = variationState[variation.id];
                            return (
                              <div
                                key={variation.id}
                                className="rounded-lg border border-gray-800 bg-gray-950/70 p-3"
                              >
                                <div className="mb-2 flex items-center justify-between gap-3">
                                  <span className="text-xs font-semibold uppercase tracking-wide text-gray-300">
                                    {variationLabel(variation)}
                                  </span>
                                  <span className="text-[11px] text-gray-500">Variation #{variation.id}</span>
                                </div>
                                <div className="grid grid-cols-[88px_88px_72px_88px_128px] items-end gap-2">
                                  <label className="flex flex-col gap-1">
                                    <span className="text-[10px] uppercase tracking-wide text-gray-500">Stock</span>
                                    <input
                                      type="number"
                                      min={0}
                                      value={variationRow?.stock_quantity ?? ''}
                                      onChange={(e) =>
                                        patchVariation(variation.id, {
                                          stock_quantity: e.target.value === '' ? null : parseInt(e.target.value, 10),
                                        })
                                      }
                                      onBlur={() => handleVariationStockBlur(product.id, variation.id)}
                                      disabled={variationRow?.saving}
                                      className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-1.5 text-sm w-20 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-50"
                                    />
                                  </label>
                                  <label className="flex flex-col gap-1">
                                    <span className="text-[10px] uppercase tracking-wide text-gray-500">Price</span>
                                    <input
                                      type="text"
                                      value={variationRow?.regular_price ?? ''}
                                      onChange={(e) => patchVariation(variation.id, { regular_price: e.target.value })}
                                      onBlur={() => handleVariationRegularPriceBlur(product.id, variation.id)}
                                      disabled={variationRow?.saving}
                                      placeholder="0.00"
                                      className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-1.5 text-sm w-20 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-50 placeholder:text-gray-600"
                                    />
                                  </label>
                                  <label className="flex flex-col gap-1">
                                    <span className="text-[10px] uppercase tracking-wide text-gray-500">Sale</span>
                                    <input
                                      type="checkbox"
                                      checked={variationRow?.on_sale ?? false}
                                      disabled={variationRow?.saving}
                                      onChange={(e) => { void handleVariationSaleToggle(product.id, variation.id, e.target.checked); }}
                                      className="mt-2 h-4 w-4 accent-blue-500 disabled:opacity-50"
                                    />
                                  </label>
                                  <label className="flex flex-col gap-1">
                                    <span className="text-[10px] uppercase tracking-wide text-gray-500">Discount</span>
                                    <div className="relative w-20">
                                      <input
                                        type="number"
                                        min={1}
                                        max={99}
                                        step={1}
                                        value={variationRow?.discount_percent ?? ''}
                                        disabled={!variationRow?.on_sale || variationRow.saving}
                                        onChange={(e) => patchVariation(variation.id, { discount_percent: e.target.value })}
                                        onBlur={() => { if (variationRow?.on_sale) void saveVariationSale(product.id, variation.id, {}); }}
                                        placeholder="10"
                                        className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg pl-3 pr-6 py-1.5 text-sm w-full focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-40 disabled:cursor-not-allowed placeholder:text-gray-600"
                                      />
                                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs pointer-events-none">%</span>
                                    </div>
                                  </label>
                                  <label className="flex flex-col gap-1">
                                    <span className="text-[10px] uppercase tracking-wide text-gray-500">Sale Ends</span>
                                    <input
                                      type="date"
                                      value={variationRow?.sale_ends_at ?? ''}
                                      disabled={!variationRow?.on_sale || variationRow.saving}
                                      onChange={(e) => patchVariation(variation.id, { sale_ends_at: e.target.value })}
                                      onBlur={() => { if (variationRow?.on_sale) void saveVariationSale(product.id, variation.id, {}); }}
                                      className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-1.5 text-sm w-[120px] focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-40 disabled:cursor-not-allowed"
                                      style={{ colorScheme: 'dark' }}
                                    />
                                  </label>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </td>

                    {/* Stock qty */}
                    <td className="px-4 py-3">
                      {product.type === 'variable' ? (
                        <div className="flex min-w-[220px] flex-col gap-2">
                          {(product.stock_variations ?? []).length > 0 ? (
                            product.stock_variations?.map((variation) => {
                              const variationRow = variationState[variation.id];
                              return (
                                <div key={variation.id} className="grid grid-cols-[72px_84px] items-center gap-2">
                                  <span className="text-xs text-gray-300">{variationLabel(variation)}</span>
                                  <input
                                    type="number"
                                    min={0}
                                    value={variationRow?.stock_quantity ?? ''}
                                    onChange={(e) =>
                                      patchVariation(variation.id, {
                                        stock_quantity: e.target.value === '' ? null : parseInt(e.target.value, 10),
                                      })
                                    }
                                    onBlur={() => handleVariationStockBlur(product.id, variation.id)}
                                    disabled={variationRow?.saving}
                                    title={`${variationLabel(variation)} stock`}
                                    className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-1.5 text-sm w-20 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-50"
                                  />
                                </div>
                              );
                            })
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-purple-950/60 text-purple-300 border border-purple-800/50">
                              Variable
                            </span>
                          )}
                        </div>
                      ) : (
                        <input
                          type="number"
                          min={0}
                          value={row.stock_quantity ?? ''}
                          onChange={(e) =>
                            patchProduct(product.id, {
                              stock_quantity: e.target.value === '' ? null : parseInt(e.target.value, 10),
                            })
                          }
                          onBlur={() => handleStockBlur(product.id)}
                          disabled={row.saving}
                          className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-1.5 text-sm w-24 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-50"
                        />
                      )}
                    </td>

                    {/* Stock status */}
                    <td className="px-4 py-3">
                      {product.type === 'variable' ? (
                        <span className="text-gray-500 text-xs">—</span>
                      ) : (
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                            product.stock_status === 'instock'
                              ? 'bg-green-950/60 text-green-300 border border-green-800/50'
                              : 'bg-red-950/60 text-red-300 border border-red-800/50'
                          }`}
                        >
                          {product.stock_status === 'instock' ? 'In Stock' : 'Out of Stock'}
                        </span>
                      )}
                    </td>

                    {/* Regular price */}
                    <td className="px-4 py-3">
                      {product.type === 'variable' ? (
                        <span className="text-gray-500 text-xs">—</span>
                      ) : (
                        <input
                          type="text"
                          value={row.regular_price}
                          onChange={(e) => patchProduct(product.id, { regular_price: e.target.value })}
                          onBlur={() => handleRegularPriceBlur(product.id)}
                          disabled={row.saving}
                          placeholder="0.00"
                          className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-1.5 text-sm w-24 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-50 placeholder:text-gray-600"
                        />
                      )}
                    </td>

                    {/* On sale toggle */}
                    <td className="px-4 py-3">
                      {product.type === 'variable' ? (
                        <span className="text-gray-500 text-xs">—</span>
                      ) : (
                        <input
                          type="checkbox"
                          checked={row.on_sale}
                          disabled={row.saving}
                          onChange={(e) => { void handleSaleToggle(product.id, e.target.checked); }}
                          className="w-4 h-4 accent-blue-500 disabled:opacity-50 cursor-pointer"
                        />
                      )}
                    </td>

                    {/* Discount % */}
                    <td className="px-4 py-3">
                      {product.type === 'variable' ? (
                        <span className="text-gray-500 text-xs">—</span>
                      ) : (
                        <div className="relative w-24">
                          <input
                            type="number"
                            min={1}
                            max={99}
                            step={1}
                            value={row.discount_percent}
                            disabled={!row.on_sale || row.saving}
                            onChange={(e) => patchProduct(product.id, { discount_percent: e.target.value })}
                            onBlur={() => { if (row.on_sale) void saveSale(product.id, {}); }}
                            placeholder="10"
                            className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg pl-3 pr-6 py-1.5 text-sm w-full focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-40 disabled:cursor-not-allowed placeholder:text-gray-600"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs pointer-events-none">%</span>
                        </div>
                      )}
                    </td>

                    {/* Sale ends date */}
                    <td className="px-4 py-3">
                      {product.type === 'variable' ? (
                        <span className="text-gray-500 text-xs">—</span>
                      ) : (
                        <input
                          type="date"
                          value={row.sale_ends_at}
                          disabled={!row.on_sale || row.saving}
                          onChange={(e) => patchProduct(product.id, { sale_ends_at: e.target.value })}
                          onBlur={() => { if (row.on_sale) void saveSale(product.id, {}); }}
                          className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-40 disabled:cursor-not-allowed"
                          style={{ colorScheme: 'dark' }}
                        />
                      )}
                    </td>

                    {/* Actions / saving indicator */}
                    <td className="px-4 py-3">
                      {(row.saving || product.stock_variations?.some((variation) => variationState[variation.id]?.saving)) && (
                        <span className="text-xs text-blue-400 animate-pulse">Saving…</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {products.length === 0 && (
            <p className="text-center text-gray-500 py-16">No products found.</p>
          )}
        </div>
      )}

      {activeTab === 'coupons' && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-8">
          {/* Create coupon form */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-200 mb-4">Create New Coupon</h2>
            <form onSubmit={(e) => { void handleCouponSubmit(e); }} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Code */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-gray-400 font-medium">Code</label>
                  <input
                    type="text"
                    value={couponForm.code}
                    onChange={(e) => patchForm({ code: e.target.value.toUpperCase() })}
                    placeholder="SAVE10"
                    className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 placeholder:text-gray-600 uppercase"
                  />
                </div>

                {/* Discount type */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-gray-400 font-medium">Discount Type</label>
                  <select
                    value={couponForm.discount_type}
                    onChange={(e) =>
                      patchForm({
                        discount_type: e.target.value as CouponFormState['discount_type'],
                      })
                    }
                    className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    <option value="percent">Percentage</option>
                    <option value="fixed_cart">Fixed Cart</option>
                    <option value="fixed_product">Fixed Product</option>
                  </select>
                </div>

                {/* Amount */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-gray-400 font-medium">Amount</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={couponForm.amount}
                    onChange={(e) => patchForm({ amount: e.target.value })}
                    placeholder="10"
                    className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 placeholder:text-gray-600"
                  />
                </div>

                {/* Email restriction */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-gray-400 font-medium">Email Restriction (optional)</label>
                  <input
                    type="email"
                    value={couponForm.email_restriction}
                    onChange={(e) => patchForm({ email_restriction: e.target.value })}
                    placeholder="user@example.com"
                    className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 placeholder:text-gray-600"
                  />
                </div>

                {/* Expires */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-gray-400 font-medium">Expires (optional)</label>
                  <input
                    type="date"
                    value={couponForm.date_expires}
                    onChange={(e) => patchForm({ date_expires: e.target.value })}
                    className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>

              {couponForm.error && (
                <p className="text-red-400 text-sm">{couponForm.error}</p>
              )}

              <button
                type="submit"
                disabled={couponForm.submitting}
                className="self-start bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
              >
                {couponForm.submitting ? 'Creating…' : 'Create Coupon'}
              </button>
            </form>
          </div>

          {/* Coupons table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm bg-gray-900 rounded-xl overflow-hidden border border-gray-800">
              <thead>
                <tr className="border-b border-gray-800 text-left">
                  <th className="px-4 py-3 text-gray-400 font-medium">Code</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Type</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Amount</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Usage</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Expires</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Email</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon, idx) => (
                  <tr
                    key={coupon.id}
                    className={`border-b border-gray-800/60 ${idx % 2 === 0 ? 'bg-gray-900' : 'bg-gray-950'}`}
                  >
                    {/* Code */}
                    <td className="px-4 py-3 font-mono text-gray-100 font-medium whitespace-nowrap">
                      {coupon.code.toUpperCase()}
                    </td>

                    {/* Type */}
                    <td className="px-4 py-3 text-gray-400 whitespace-nowrap">
                      {coupon.discount_type === 'percent'
                        ? 'Percent'
                        : coupon.discount_type === 'fixed_cart'
                          ? 'Fixed Cart'
                          : 'Fixed Product'}
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3 text-gray-200 whitespace-nowrap">
                      {coupon.discount_type === 'percent'
                        ? `${coupon.amount}%`
                        : `$${coupon.amount}`}
                    </td>

                    {/* Usage */}
                    <td className="px-4 py-3 text-gray-400 whitespace-nowrap">
                      {coupon.usage_count}
                      {coupon.usage_limit !== null ? ` / ${coupon.usage_limit}` : ''}
                    </td>

                    {/* Expires */}
                    <td className="px-4 py-3 text-gray-400 whitespace-nowrap">
                      {coupon.date_expires
                        ? new Date(coupon.date_expires).toLocaleDateString('en-AU', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>

                    {/* Email */}
                    <td className="px-4 py-3 text-gray-400 text-xs max-w-[160px]">
                      <span className="truncate block">
                        {coupon.email_restrictions.length > 0
                          ? coupon.email_restrictions.join(', ')
                          : '—'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { void handleCopy(coupon.id, coupon.code); }}
                          className="bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-gray-100 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors border border-gray-700"
                        >
                          {copiedId === coupon.id ? 'Copied!' : 'Copy'}
                        </button>
                        <button
                          onClick={() => { void handleCouponDelete(coupon.id); }}
                          className="bg-red-950/60 hover:bg-red-900/60 text-red-300 hover:text-red-200 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors border border-red-800/50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {coupons.length === 0 && (
              <p className="text-center text-gray-500 py-10">No coupons found.</p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'emails' && <AdminEmailLeadsPanel active={activeTab === 'emails'} />}
      {activeTab === 'bank' && <AdminBankDetailsPanel />}

      {activeTab === 'password' && (
        <div className="max-w-md mx-auto px-4 sm:px-6 py-8">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h2 className="text-sm font-semibold text-gray-200 mb-1">Change Admin Password</h2>
            <p className="text-xs text-gray-500 mb-5">
              Enter your current password to set a new one.
            </p>
            <form
              onSubmit={(e) => { void handlePasswordSubmit(e); }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-gray-400 font-medium">Current Password</label>
                <input
                  type="password"
                  value={passwordForm.oldPassword}
                  onChange={(e) => patchPasswordForm({ oldPassword: e.target.value })}
                  autoComplete="current-password"
                  className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-gray-400 font-medium">New Password</label>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => patchPasswordForm({ newPassword: e.target.value })}
                  autoComplete="new-password"
                  className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-gray-400 font-medium">Confirm New Password</label>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => patchPasswordForm({ confirmPassword: e.target.value })}
                  autoComplete="new-password"
                  className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              {passwordForm.error && (
                <p className="text-red-400 text-sm">{passwordForm.error}</p>
              )}
              {passwordForm.success && (
                <p className="text-green-400 text-sm">{passwordForm.success}</p>
              )}

              <button
                type="submit"
                disabled={passwordForm.submitting}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
              >
                {passwordForm.submitting ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      )}
      {activeTab === 'analytics' && (
        <div className="px-4 sm:px-6 py-6 max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-semibold text-gray-200">TikTok Pixel Events</h2>
            <button
              onClick={() => {
                setAnalyticsLoading(true);
                fetch('/api/analytics/events')
                  .then((r) => r.json())
                  .then((d: { events: PixelEvent[] }) => setPixelEvents(d.events ?? []))
                  .catch(() => {})
                  .finally(() => setAnalyticsLoading(false));
              }}
              className="bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg px-3 py-1.5 text-xs font-medium border border-gray-700 transition-colors"
            >
              {analyticsLoading ? 'Loading…' : 'Refresh'}
            </button>
          </div>

          {/* Summary cards */}
          {(() => {
            const counts: Record<string, number> = {};
            pixelEvents.forEach((e) => { counts[e.type] = (counts[e.type] ?? 0) + 1; });
            const EVENT_COLORS: Record<string, string> = {
              ViewContent: 'border-blue-800/50 bg-blue-950/30 text-blue-300',
              AddToCart: 'border-yellow-800/50 bg-yellow-950/30 text-yellow-300',
              InitiateCheckout: 'border-purple-800/50 bg-purple-950/30 text-purple-300',
              PlaceAnOrder: 'border-green-800/50 bg-green-950/30 text-green-300',
            };
            return (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {(['ViewContent', 'AddToCart', 'InitiateCheckout', 'PlaceAnOrder'] as const).map((type) => (
                  <div key={type} className={`rounded-xl border px-4 py-4 ${EVENT_COLORS[type]}`}>
                    <p className="text-2xl font-bold">{counts[type] ?? 0}</p>
                    <p className="text-xs mt-1 opacity-80">{type}</p>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* Events table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-left">
                  <th className="px-4 py-3 text-gray-400 font-medium">Event</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Product / Order</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Value</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Time</th>
                </tr>
              </thead>
              <tbody>
                {analyticsLoading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-gray-500">Loading…</td>
                  </tr>
                ) : pixelEvents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-gray-500">
                      No events yet. Events appear here as visitors interact with the site.
                    </td>
                  </tr>
                ) : (
                  pixelEvents.map((ev, idx) => {
                    const badge: Record<string, string> = {
                      ViewContent: 'bg-blue-950/60 text-blue-300 border-blue-800/50',
                      AddToCart: 'bg-yellow-950/60 text-yellow-300 border-yellow-800/50',
                      InitiateCheckout: 'bg-purple-950/60 text-purple-300 border-purple-800/50',
                      PlaceAnOrder: 'bg-green-950/60 text-green-300 border-green-800/50',
                    };
                    return (
                      <tr key={idx} className={`border-b border-gray-800/60 ${idx % 2 === 0 ? 'bg-gray-900' : 'bg-gray-950'}`}>
                        <td className="px-4 py-3">
                          <span className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded border ${badge[ev.type] ?? 'bg-gray-800 text-gray-300 border-gray-700'}`}>
                            {ev.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-300 text-xs">
                          {ev.productName ?? ev.orderId ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-300 text-xs tabular-nums">
                          {ev.value != null ? `AUD ${ev.value.toFixed(2)}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs tabular-nums whitespace-nowrap">
                          {new Date(ev.timestamp).toLocaleString('en-AU', {
                            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                          })}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-600 mt-3">Stores the last 200 events.</p>
        </div>
      )}
    </div>
  );
}
