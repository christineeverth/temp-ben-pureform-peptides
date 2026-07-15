import api from '@/lib/woocommerce';

export interface BankDetails {
  bank: string;
  accountName: string;
  bsb: string;
  account: string;
}

export const FALLBACK_BANK_DETAILS: BankDetails = {
  bank: process.env.NEXT_PUBLIC_BANK_NAME ?? 'Commonwealth Bank of Australia',
  accountName: process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME ?? 'PUREFORMRESEARCH PTY LTD',
  bsb: process.env.NEXT_PUBLIC_BANK_BSB ?? '067 873',
  account: process.env.NEXT_PUBLIC_BANK_ACCOUNT ?? '2381 6954',
};

interface WCGatewaySettings {
  bank_name?: { value?: string };
  account_name?: { value?: string };
  sort_code?: { value?: string };
  account_number?: { value?: string };
  instructions?: { value?: string };
}

export async function getBankDetails(): Promise<BankDetails> {
  try {
    const { data } = await api.get('payment_gateways/bacs', {});
    const gateway = data as { settings?: WCGatewaySettings };
    const s = gateway.settings ?? {};

    const raw = s.instructions?.value?.trim() ?? '';
    if (raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw) as Partial<BankDetails>;
        if (parsed.bank || parsed.accountName || parsed.bsb || parsed.account) {
          return {
            bank: parsed.bank ?? FALLBACK_BANK_DETAILS.bank,
            accountName: parsed.accountName ?? FALLBACK_BANK_DETAILS.accountName,
            bsb: parsed.bsb ?? FALLBACK_BANK_DETAILS.bsb,
            account: parsed.account ?? FALLBACK_BANK_DETAILS.account,
          };
        }
      } catch {
        // Fall through to dedicated gateway fields.
      }
    }

    const bank = s.bank_name?.value?.trim() || '';
    const accountName = s.account_name?.value?.trim() || '';
    const bsb = s.sort_code?.value?.trim() || '';
    const account = s.account_number?.value?.trim() || '';

    if (bank || accountName || bsb || account) {
      return {
        bank: bank || FALLBACK_BANK_DETAILS.bank,
        accountName: accountName || FALLBACK_BANK_DETAILS.accountName,
        bsb: bsb || FALLBACK_BANK_DETAILS.bsb,
        account: account || FALLBACK_BANK_DETAILS.account,
      };
    }
  } catch {
    // Fall back to env/default values if WC is unreachable.
  }

  return FALLBACK_BANK_DETAILS;
}
