import { NextRequest, NextResponse } from 'next/server';
import { removeEmailLead, syncAndListEmailLeads } from '@/lib/emailLeads';
import { isAdminAuthed } from '@/lib/adminAuth';
import type { EmailLead } from '@/types/emailLeads';

export const dynamic = 'force-dynamic';

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function buildCsv(leads: EmailLead[]): string {
  const rows = [
    ['email', 'first_name', 'last_name', 'sources', 'created_at', 'updated_at'],
    ...leads.map((lead) => [
      lead.email,
      lead.firstName,
      lead.lastName,
      lead.sources.join('|'),
      lead.createdAt,
      lead.updatedAt,
    ]),
  ];

  return rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
}

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const leads = await syncAndListEmailLeads();
  if (req.nextUrl.searchParams.get('format') === 'csv') {
    return new NextResponse(buildCsv(leads), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="pureform-email-leads.csv"',
      },
    });
  }

  return NextResponse.json({ leads });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const email = typeof (body as { email?: unknown }).email === 'string'
    ? (body as { email: string }).email
    : '';

  if (!email) {
    return NextResponse.json({ error: 'email is required' }, { status: 400 });
  }

  await removeEmailLead(email);
  return NextResponse.json({ ok: true });
}
