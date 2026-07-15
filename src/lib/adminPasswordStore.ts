import api from '@/lib/woocommerce';

const CURRENT_CONFIG_SKU = 'pf-admin-auth-v2';
const LEGACY_CONFIG_SKU = 'pf-admin-config-v1';
const HASH_META_KEY = 'pf_admin_password_hash';

interface AdminConfigMeta {
  id?: number;
  key: string;
  value: string;
}

interface AdminConfigProduct {
  id: number;
  sku?: string;
  name?: string;
  description?: string;
  meta_data?: AdminConfigMeta[];
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

async function findConfigProductBySku(sku: string, fallbackName: string): Promise<AdminConfigProduct | null> {
  const skuLookup = await api.get('products', { sku, per_page: 1, status: 'any' });
  const skuMatches = skuLookup.data as AdminConfigProduct[];
  if (skuMatches[0]) {
    return skuMatches[0];
  }

  const searchLookup = await api.get('products', { search: sku, per_page: 100, status: 'any' });
  const searchMatches = searchLookup.data as AdminConfigProduct[];
  const exactSkuMatch = searchMatches.find((product) => product.sku === sku);
  if (exactSkuMatch) {
    return exactSkuMatch;
  }

  const nameLookup = await api.get('products', { search: fallbackName, per_page: 100, status: 'any' });
  const nameMatches = nameLookup.data as AdminConfigProduct[];
  return nameMatches.find((product) => product.sku === sku || product.name === fallbackName) ?? null;
}

async function getCurrentConfigProduct(): Promise<AdminConfigProduct | null> {
  return findConfigProductBySku(CURRENT_CONFIG_SKU, 'PF Admin Auth');
}

async function getLegacyConfigProduct(): Promise<AdminConfigProduct | null> {
  return findConfigProductBySku(LEGACY_CONFIG_SKU, 'PF Admin Config');
}

export async function getStoredAdminPasswordHash(): Promise<string | null> {
  try {
    const currentProduct = await getCurrentConfigProduct();
    if (currentProduct) {
      const metaHash = currentProduct.meta_data?.find((item) => item.key === HASH_META_KEY)?.value?.trim();
      if (metaHash?.startsWith('$2')) {
        return metaHash;
      }
    }

    const legacyProduct = await getLegacyConfigProduct();
    if (!legacyProduct) {
      return null;
    }

    const legacyMetaHash = legacyProduct.meta_data?.find((item) => item.key === HASH_META_KEY)?.value?.trim();
    if (legacyMetaHash?.startsWith('$2')) {
      return legacyMetaHash;
    }

    const descriptionHash = stripHtml(legacyProduct.description ?? '');
    return descriptionHash.startsWith('$2') ? descriptionHash : null;
  } catch {
    return null;
  }
}

export async function setStoredAdminPasswordHash(hash: string): Promise<void> {
  const updateProduct = async (product: AdminConfigProduct): Promise<void> => {
    const existingMeta = product.meta_data?.find((item) => item.key === HASH_META_KEY);
    const meta_data = existingMeta
      ? [{ id: existingMeta.id, key: HASH_META_KEY, value: hash }]
      : [{ key: HASH_META_KEY, value: hash }];

    await api.put(`products/${product.id}`, { meta_data });
  };

  const product = await getCurrentConfigProduct();
  if (product) {
    await updateProduct(product);
    return;
  }

  try {
    await api.post('products', {
      name: 'PF Admin Auth',
      sku: CURRENT_CONFIG_SKU,
      status: 'draft',
      type: 'simple',
      regular_price: '0',
      catalog_visibility: 'hidden',
      meta_data: [{ key: HASH_META_KEY, value: hash }],
    });
  } catch (err) {
    const existingProduct = await getCurrentConfigProduct();
    if (!existingProduct) {
      throw err;
    }

    await updateProduct(existingProduct);
  }
}
