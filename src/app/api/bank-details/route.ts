import { NextResponse } from 'next/server';
import { getBankDetails, type BankDetails } from '@/lib/bankDetails';

export const dynamic = 'force-dynamic';

export async function GET() {
  const details = await getBankDetails();
  return NextResponse.json(details satisfies BankDetails);
}
