import { NextRequest, NextResponse } from 'next/server';
import api from '@/lib/woocommerce';
import { sendContactEmail } from '@/lib/email';

interface ContactRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export async function POST(req: NextRequest) {
  try {
    const { name, email, subject, message } = (await req.json()) as ContactRequest;

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const results: string[] = [];

    // ── 1. Send email notification via Resend ────────────────────────────────
    try {
      await sendContactEmail({ name, email, subject, message });
      results.push('email_sent');
    } catch (emailErr) {
      console.error('[contact] email failed:', emailErr instanceof Error ? emailErr.message : emailErr);
      results.push('email_skipped');
    }

    // ── 2. Create / find WooCommerce customer ────────────────────────────────
    try {
      const { data: existing } = await api.get('customers', { email, per_page: 1 });
      const customers = existing as Array<{ id: number }>;

      let customerId: number;

      if (customers.length > 0) {
        customerId = customers[0].id;
      } else {
        const [firstName, ...rest] = name.trim().split(' ');
        const { data: created } = await api.post('customers', {
          email,
          first_name: firstName,
          last_name: rest.join(' ') || '',
          username: email,
        });
        customerId = (created as { id: number }).id;
      }

      // ── 3. Create a WooCommerce order as a contact "ticket" ──────────────
      await api.post('orders', {
        status: 'pending',
        payment_method: 'contact_form',
        payment_method_title: 'Contact Form',
        set_paid: false,
        customer_id: customerId,
        billing: {
          first_name: name.split(' ')[0],
          last_name: name.split(' ').slice(1).join(' ') || '',
          email,
          country: 'AU',
          address_1: '',
          city: '',
          state: '',
          postcode: '',
        },
        line_items: [],
        customer_note: `[Contact Form — ${subject || 'No subject'}]\n\n${message}`,
        meta_data: [
          { key: '_contact_form', value: 'true' },
          { key: '_contact_subject', value: subject || '' },
        ],
      });

      results.push('wc_order_created');
    } catch (wcErr) {
      console.error('[contact] WooCommerce write failed:', wcErr instanceof Error ? wcErr.message : wcErr);
      results.push('wc_skipped');
    }

    console.log('[contact] submission processed', { email, results });
    return NextResponse.json({ ok: true, results });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[contact] failed:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
