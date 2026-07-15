import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/adminAuth';
import api from '@/lib/woocommerce';
import { getBankDetails, type BankDetails } from '@/lib/bankDetails';

export const dynamic = 'force-dynamic';

/**
 * Admin bank-details editor.
 *
 * In this headless setup the WooCommerce REST API does not expose the native
 * BACS "Account details" table, so bank details are persisted as a JSON blob in
 * the BACS gateway's `instructions` setting — the exact source getBankDetails()
 * reads. Editing here updates the checkout success page + order emails live,
 * and the value remains visible/editable in WooCommerce (Payments → Direct bank
 * transfer → Instructions).
 */

export async function GET() {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json(await getBankDetails());
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<BankDetails>;
    const clean: BankDetails = {
      bank: (body.bank ?? '').trim(),
      accountName: (body.accountName ?? '').trim(),
      bsb: (body.bsb ?? '').trim(),
      account: (body.account ?? '').trim(),
    };

    if (!clean.bank || !clean.accountName || !clean.bsb || !clean.account) {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });
    }

    await api.put('payment_gateways/bacs', {
      settings: { instructions: JSON.stringify(clean) },
    });

    return NextResponse.json(clean);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save bank details.';
    console.error('[admin/bank-details] save failed:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
