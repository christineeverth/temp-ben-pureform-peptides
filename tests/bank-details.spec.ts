import { expect, test } from '@playwright/test';
import { FALLBACK_BANK_DETAILS } from '../src/lib/bankDetails';

test('fallback bank details use the current Pureform Research account', () => {
  expect(FALLBACK_BANK_DETAILS).toEqual({
    bank: 'Commonwealth Bank of Australia',
    accountName: 'PUREFORMRESEARCH PTY LTD',
    bsb: '067 873',
    account: '2381 6954',
  });
});
