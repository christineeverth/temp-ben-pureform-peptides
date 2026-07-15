import api from '@/lib/woocommerce';
import type { EmailLead, EmailLeadSource } from '@/types/emailLeads';

const LEGACY_STORE_EMAIL = 'pf-email-leads@pureformpeptides.co';
const CURRENT_STORE_SKU = 'pf-email-leads-v2';
const CURRENT_STORE_NAME = 'PF Email Leads';
const STORE_META_KEY = 'pf_email_leads_v1';
const SIGNUP_META_KEYS = new Set(['pf_password_hash', 'pf_auth_provider']);

interface WCMeta {
  id?: number;
  key: string;
  value: unknown;
}

interface WCCustomer {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  meta_data?: WCMeta[];
}

interface WCProduct {
  id: number;
  sku?: string;
  name?: string;
  meta_data?: WCMeta[];
}

interface WCOrderSummary {
  billing?: {
    email?: string;
    first_name?: string;
    last_name?: string;
  };
  date_created?: string;
}

interface WCCouponSummary {
  email_restrictions?: string[];
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function cleanName(value: string | undefined): string {
  return (value ?? '').trim();
}

function sortSources(sources: Iterable<EmailLeadSource>): EmailLeadSource[] {
  const order: EmailLeadSource[] = ['coupon', 'signup', 'order'];
  return [...new Set(sources)].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

function normalizeLead(lead: EmailLead): EmailLead {
  return {
    email: normalizeEmail(lead.email),
    firstName: cleanName(lead.firstName),
    lastName: cleanName(lead.lastName),
    sources: sortSources(lead.sources),
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
    removedAt: lead.removedAt ?? null,
  };
}

function parseStoredLeads(raw: string | undefined): EmailLead[] {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown[];
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((item): item is EmailLead => {
        if (!item || typeof item !== 'object') {
          return false;
        }

        const candidate = item as Partial<EmailLead>;
        return typeof candidate.email === 'string' && Array.isArray(candidate.sources);
      })
      .map((lead) =>
        normalizeLead({
          email: lead.email,
          firstName: lead.firstName ?? '',
          lastName: lead.lastName ?? '',
          sources: lead.sources.filter((source): source is EmailLeadSource =>
            source === 'coupon' || source === 'signup' || source === 'order',
          ),
          createdAt: lead.createdAt ?? new Date().toISOString(),
          updatedAt: lead.updatedAt ?? lead.createdAt ?? new Date().toISOString(),
          removedAt: lead.removedAt ?? null,
        }),
      );
  } catch {
    return [];
  }
}

function serializeLeads(leads: EmailLead[]): string {
  return JSON.stringify(
    [...leads]
      .map(normalizeLead)
      .sort((a, b) => a.email.localeCompare(b.email)),
  );
}

function getMetaValue(meta: WCMeta[] | undefined, key: string): string | undefined {
  const found = meta?.find((entry) => entry.key === key)?.value;
  return typeof found === 'string' ? found : undefined;
}

function hasSignupMarker(customer: WCCustomer): boolean {
  return customer.meta_data?.some((entry) => {
    if (entry.key === 'pf_auth_provider') {
      return entry.value === 'google';
    }

    return SIGNUP_META_KEYS.has(entry.key) && typeof entry.value === 'string' && entry.value.length > 0;
  }) ?? false;
}

async function fetchAllPages<T>(resource: string, params: Record<string, unknown> = {}): Promise<T[]> {
  const all: T[] = [];
  let page = 1;

  while (true) {
    const { data } = await api.get(resource, { ...params, per_page: 100, page });
    const batch = data as T[];
    all.push(...batch);
    if (batch.length < 100) {
      break;
    }

    page += 1;
  }

  return all;
}

async function findLeadStoreProduct(): Promise<WCProduct | null> {
  const skuLookup = await api.get('products', { sku: CURRENT_STORE_SKU, per_page: 1, status: 'any' });
  const skuMatches = skuLookup.data as WCProduct[];
  if (skuMatches[0]) {
    return skuMatches[0];
  }

  const searchLookup = await api.get('products', { search: CURRENT_STORE_NAME, per_page: 100, status: 'any' });
  const searchMatches = searchLookup.data as WCProduct[];
  return searchMatches.find((product) => product.sku === CURRENT_STORE_SKU || product.name === CURRENT_STORE_NAME) ?? null;
}

async function getLegacyStoredLeads(): Promise<EmailLead[]> {
  try {
    const { data } = await api.get('customers', { email: LEGACY_STORE_EMAIL, role: 'all', per_page: 1 });
    const existing = data as WCCustomer[];
    if (!existing[0]) {
      return [];
    }

    const { data: customerData } = await api.get(`customers/${existing[0].id}`, {});
    const customer = customerData as WCCustomer;
    return parseStoredLeads(getMetaValue(customer.meta_data, STORE_META_KEY));
  } catch {
    return [];
  }
}

async function getLeadStore(): Promise<{ productId: number | null; leads: EmailLead[] }> {
  try {
    const product = await findLeadStoreProduct();
    if (product) {
      return {
        productId: product.id,
        leads: parseStoredLeads(getMetaValue(product.meta_data, STORE_META_KEY)),
      };
    }

    return { productId: null, leads: await getLegacyStoredLeads() };
  } catch {
    return { productId: null, leads: await getLegacyStoredLeads() };
  }
}

async function ensureLeadStoreProduct(): Promise<number | null> {
  const existing = await findLeadStoreProduct();
  if (existing) {
    return existing.id;
  }

  try {
    const { data } = await api.post('products', {
      name: CURRENT_STORE_NAME,
      sku: CURRENT_STORE_SKU,
      status: 'draft',
      type: 'simple',
      regular_price: '0',
      catalog_visibility: 'hidden',
      meta_data: [{ key: STORE_META_KEY, value: '[]' }],
    });
    return (data as WCProduct).id ?? null;
  } catch {
    const fallback = await findLeadStoreProduct();
    return fallback?.id ?? null;
  }
}

async function saveLeadStore(productId: number, leads: EmailLead[]): Promise<void> {
  await api.put(`products/${productId}`, {
    meta_data: [{ key: STORE_META_KEY, value: serializeLeads(leads) }],
  });
}

function upsertLead(
  leads: Map<string, EmailLead>,
  payload: {
    email: string;
    source: EmailLeadSource;
    firstName?: string;
    lastName?: string;
    timestamp?: string;
    revive?: boolean;
  },
): boolean {
  const email = normalizeEmail(payload.email);
  if (!isValidEmail(email)) {
    return false;
  }

  const firstName = cleanName(payload.firstName);
  const lastName = cleanName(payload.lastName);
  const timestamp = payload.timestamp ?? new Date().toISOString();
  const existing = leads.get(email);

  if (!existing) {
    leads.set(email, {
      email,
      firstName,
      lastName,
      sources: [payload.source],
      createdAt: timestamp,
      updatedAt: timestamp,
      removedAt: null,
    });
    return true;
  }

  const nextSources = sortSources([...existing.sources, payload.source]);
  const nextFirstName = existing.firstName || firstName;
  const nextLastName = existing.lastName || lastName;
  const shouldRevive = payload.revive && existing.removedAt;

  const changed =
    nextSources.join('|') !== existing.sources.join('|') ||
    nextFirstName !== existing.firstName ||
    nextLastName !== existing.lastName ||
    Boolean(shouldRevive);

  if (!changed) {
    return false;
  }

  leads.set(email, {
    ...existing,
    firstName: nextFirstName,
    lastName: nextLastName,
    sources: nextSources,
    updatedAt: timestamp,
    removedAt: shouldRevive ? null : existing.removedAt,
  });
  return true;
}

export async function recordEmailLead(params: {
  email: string;
  source: EmailLeadSource;
  firstName?: string;
  lastName?: string;
}): Promise<void> {
  const { productId, leads } = await getLeadStore();
  const targetProductId = productId ?? await ensureLeadStoreProduct();
  if (!targetProductId) {
    return;
  }

  const map = new Map(leads.map((lead) => [lead.email, lead]));
  const changed = upsertLead(map, { ...params, revive: true });
  if (!changed) {
    return;
  }

  await saveLeadStore(targetProductId, [...map.values()]);
}

export async function removeEmailLead(email: string): Promise<boolean> {
  const normalizedEmail = normalizeEmail(email);
  const { productId, leads } = await getLeadStore();
  const targetProductId = productId ?? await ensureLeadStoreProduct();
  if (!targetProductId) {
    return false;
  }

  let changed = false;
  const nextLeads = leads.map((lead) => {
    if (lead.email !== normalizedEmail || lead.removedAt) {
      return lead;
    }

    changed = true;
    return { ...lead, removedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  });

  if (!changed) {
    return false;
  }

  await saveLeadStore(targetProductId, nextLeads);
  return true;
}

export async function syncAndListEmailLeads(): Promise<EmailLead[]> {
  const { productId, leads } = await getLeadStore();

  const [orders, coupons, customers] = await Promise.all([
    fetchAllPages<WCOrderSummary>('orders'),
    fetchAllPages<WCCouponSummary>('coupons'),
    fetchAllPages<WCCustomer>('customers', { role: 'all' }),
  ]);

  const map = new Map(leads.map((lead) => [lead.email, lead]));
  let changed = false;

  for (const customer of customers) {
    const email = normalizeEmail(customer.email);
    if (!isValidEmail(email) || email === LEGACY_STORE_EMAIL || email === 'pf-analytics@pureformpeptides.co') {
      continue;
    }

    if (hasSignupMarker(customer)) {
      changed = upsertLead(map, {
        email,
        source: 'signup',
        firstName: customer.first_name,
        lastName: customer.last_name,
      }) || changed;
    }
  }

  for (const order of orders) {
    const email = normalizeEmail(order.billing?.email ?? '');
    if (!isValidEmail(email)) {
      continue;
    }

    changed = upsertLead(map, {
      email,
      source: 'order',
      firstName: order.billing?.first_name,
      lastName: order.billing?.last_name,
      timestamp: order.date_created,
    }) || changed;
  }

  for (const coupon of coupons) {
    for (const email of coupon.email_restrictions ?? []) {
      changed = upsertLead(map, { email, source: 'coupon' }) || changed;
    }
  }

  const nextLeads = [...map.values()]
    .map(normalizeLead)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const targetProductId = productId ?? await ensureLeadStoreProduct();
  if (changed && targetProductId) {
    await saveLeadStore(targetProductId, nextLeads);
  }

  return nextLeads.filter((lead) => !lead.removedAt);
}
