import { Resend } from 'resend';
import { getBankDetails } from '@/lib/bankDetails';

// Lazy init — avoids build-time crash when env var not yet set
function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set');
  return new Resend(key);
}

const FROM = 'Pureform Peptides <noreply@pureformpeptides.co>';
const ADMIN = process.env.ADMIN_EMAIL ?? 'pureformpeptides.store@gmail.com';
const SUPPORT_EMAIL = 'pureformpeptides.store@gmail.com';
// Public storefront base URL — used for customer-facing links in emails.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://pureformpeptides.com.au').replace(/\/$/, '');
// WooCommerce store base URL — used for admin-only order links.
const WC_URL = (process.env.WC_URL ?? 'https://pureformpeptidesstore-zaclv.wpcomstaging.com').replace(/\/$/, '');

export async function sendSubscribeEmail(email: string, couponCode: string) {
  await getResend().emails.send({
    from: FROM,
    to: email,
    subject: 'Your 15% Discount Code — Pureform Peptides',
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb">
        <div style="background:#3B6853;padding:32px 40px;text-align:center">
          <h1 style="color:#fff;margin:0;font-size:22px;font-weight:700;letter-spacing:-0.3px">Pureform Peptides</h1>
          <p style="color:rgba(255,255,255,0.75);margin:6px 0 0;font-size:13px">Research-Grade Peptides · Australia</p>
        </div>
        <div style="padding:40px">
          <h2 style="color:#1a1a1a;font-size:24px;margin:0 0 12px;font-weight:700">Here's your 15% off coupon 🎉</h2>
          <p style="color:#555;font-size:15px;line-height:1.6;margin:0 0 28px">
            Thank you for subscribing! Use the code below at checkout to get 15% off your first order.
          </p>
          <div style="background:#f0f7f4;border:2px dashed #3B6853;border-radius:12px;padding:24px;text-align:center;margin-bottom:28px">
            <p style="color:#3B6853;font-size:11px;text-transform:uppercase;letter-spacing:2px;font-weight:600;margin:0 0 10px">Your discount code</p>
            <p style="color:#1a1a1a;font-size:28px;font-weight:800;letter-spacing:4px;margin:0;font-family:monospace">${couponCode}</p>
            <p style="color:#888;font-size:12px;margin:10px 0 0">Valid for 30 days · One use only</p>
          </div>
          <a href="${SITE_URL}/products"
            style="display:block;background:#3B6853;color:#fff;text-decoration:none;text-align:center;padding:16px;border-radius:10px;font-weight:600;font-size:15px;margin-bottom:28px">
            Shop Now →
          </a>
          <p style="color:#888;font-size:12px;line-height:1.6;margin:0">
            For research purposes only. Not for human consumption.<br/>
            Questions? Email us at <a href="mailto:pureformpeptides.store@gmail.com" style="color:#3B6853">pureformpeptides.store@gmail.com</a>
          </p>
        </div>
        <div style="background:#f9fafb;padding:16px 40px;text-align:center;border-top:1px solid #e5e7eb">
          <p style="color:#aaa;font-size:11px;margin:0">© 2026 Pureform Peptides · Ships within Australia only</p>
        </div>
      </div>
    `,
  });
}

export async function sendContactEmail(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const { name, email, subject, message } = params;
  await getResend().emails.send({
    from: FROM,
    to: ADMIN,
    replyTo: email,
    subject: `[Contact Form] ${subject || 'New message'}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
        <h2 style="color:#2d5c45;margin-top:0">New Contact Form Submission</h2>
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          <tr><td style="padding:8px 0;color:#666;width:100px">Name</td><td style="padding:8px 0;font-weight:600">${name}</td></tr>
          <tr><td style="padding:8px 0;color:#666">Email</td><td style="padding:8px 0"><a href="mailto:${email}">${email}</a></td></tr>
          <tr><td style="padding:8px 0;color:#666">Subject</td><td style="padding:8px 0">${subject || '—'}</td></tr>
        </table>
        <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
        <p style="font-size:14px;color:#333;line-height:1.6;white-space:pre-wrap">${message}</p>
        <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
        <p style="font-size:12px;color:#999">Sent from pureformpeptides.com.au contact form</p>
      </div>
    `,
  });
}

export async function sendOrderEmail(params: {
  orderNumber: string;
  orderId: number;
  total: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  address2: string;
  city: string;
  state: string;
  postcode: string;
  couponCode: string;
  lineItems: Array<{ name: string; quantity: number; total: string }>;
}) {
  const { orderNumber, orderId, total, firstName, lastName, email, phone,
          address, address2, city, state, postcode, couponCode, lineItems } = params;

  const itemRows = lineItems
    .map((li) => `<tr>
      <td style="padding:6px 0;border-bottom:1px solid #eee">${li.name}</td>
      <td style="padding:6px 0;border-bottom:1px solid #eee;text-align:center">${li.quantity}</td>
      <td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right">$${li.total}</td>
    </tr>`)
    .join('');

  const wcAdminUrl = `${WC_URL}/wp-admin/post.php?post=${orderId}&action=edit`;

  await getResend().emails.send({
    from: FROM,
    to: ADMIN,
    replyTo: email,
    subject: `New Order #${orderNumber} — $${total} AUD — Pureform Peptides`,
    headers: {
      'X-Entity-Ref-ID': `order-${orderId}`,
    },
    text: `New Order #${orderNumber}\n\nCustomer: ${firstName} ${lastName}\nEmail: ${email}\nPhone: ${phone || '—'}\nAddress: ${address}${address2 ? ', ' + address2 : ''}, ${city} ${state} ${postcode}, AU\n${couponCode ? `Coupon: ${couponCode}\n` : ''}\nProducts:\n${lineItems.map((li) => `  ${li.name} x${li.quantity} — $${li.total}`).join('\n')}\n\nOrder Total: $${total} AUD\n\nView in WooCommerce: ${wcAdminUrl}`,
    html: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:24px 0">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;max-width:600px">
        <!-- Header -->
        <tr><td style="background:#2d5c45;padding:20px 32px">
          <p style="margin:0;color:#ffffff;font-size:18px;font-weight:700">Pureform Peptides</p>
          <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px">New Order Notification</p>
        </td></tr>
        <!-- Title -->
        <tr><td style="padding:28px 32px 0">
          <h1 style="margin:0;font-size:22px;color:#1a1a1a">Order #${orderNumber} Received</h1>
          <p style="margin:8px 0 0;color:#666;font-size:14px">A new order has been placed on pureformpeptides.co</p>
        </td></tr>
        <!-- Customer info -->
        <tr><td style="padding:20px 32px 0">
          <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-top:1px solid #eee">
            <tr><td style="padding:10px 0;color:#888;width:120px;border-bottom:1px solid #f0f0f0">Customer</td><td style="padding:10px 0;font-weight:600;color:#1a1a1a;border-bottom:1px solid #f0f0f0">${firstName} ${lastName}</td></tr>
            <tr><td style="padding:10px 0;color:#888;border-bottom:1px solid #f0f0f0">Email</td><td style="padding:10px 0;border-bottom:1px solid #f0f0f0"><a href="mailto:${email}" style="color:#2d5c45">${email}</a></td></tr>
            <tr><td style="padding:10px 0;color:#888;border-bottom:1px solid #f0f0f0">Phone</td><td style="padding:10px 0;color:#1a1a1a;border-bottom:1px solid #f0f0f0">${phone || '—'}</td></tr>
            <tr><td style="padding:10px 0;color:#888;border-bottom:1px solid #f0f0f0">Address</td><td style="padding:10px 0;color:#1a1a1a;border-bottom:1px solid #f0f0f0">${address}${address2 ? ', ' + address2 : ''}, ${city} ${state} ${postcode}, AU</td></tr>
            ${couponCode ? `<tr><td style="padding:10px 0;color:#888;border-bottom:1px solid #f0f0f0">Coupon</td><td style="padding:10px 0;color:#1a1a1a;border-bottom:1px solid #f0f0f0">${couponCode}</td></tr>` : ''}
          </table>
        </td></tr>
        <!-- Line items -->
        <tr><td style="padding:20px 32px 0">
          <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
            <tr style="border-bottom:2px solid #2d5c45">
              <th style="padding:8px 0;text-align:left;color:#2d5c45;font-weight:600">Product</th>
              <th style="padding:8px 0;text-align:center;color:#2d5c45;font-weight:600;width:50px">Qty</th>
              <th style="padding:8px 0;text-align:right;color:#2d5c45;font-weight:600;width:80px">Total</th>
            </tr>
            ${itemRows}
          </table>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px">
            <tr><td style="text-align:right;font-size:16px;font-weight:700;color:#2d5c45;padding:8px 0">Order Total: $${total} AUD</td></tr>
          </table>
        </td></tr>
        <!-- CTA -->
        <tr><td style="padding:24px 32px">
          <a href="${wcAdminUrl}" style="display:inline-block;background:#2d5c45;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;font-weight:600">View Order in WooCommerce →</a>
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#f9f9f9;padding:16px 32px;border-top:1px solid #eee">
          <p style="margin:0;font-size:12px;color:#999">Order ID: ${orderId} · Payment: Bank Transfer · pureformpeptides.co</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  });
}

export async function sendCustomerOrderConfirmationEmail(params: {
  orderNumber: string;
  total: string;
  firstName: string;
  email: string;
  lineItems: Array<{ name: string; quantity: number; total: string }>;
  paymentMethod: 'bacs' | 'stripe' | 'cevgate';
}) {
  const { orderNumber, total, firstName, email, lineItems, paymentMethod } = params;
  const itemRows = lineItems
    .map((li) => `<tr>
      <td style="padding:8px 0;border-bottom:1px solid #eee">${li.name}</td>
      <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center">${li.quantity}</td>
      <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">$${li.total}</td>
    </tr>`)
    .join('');

  const bankDetails = paymentMethod === 'bacs' ? await getBankDetails() : null;
  const subject = paymentMethod === 'bacs'
    ? `Order Confirmation #${orderNumber} — Bank Transfer Details`
    : `Order Confirmation #${orderNumber} — Payment Received`;

  const intro = paymentMethod === 'bacs'
    ? `Thanks for your order. Please complete your bank transfer using the details below and use <strong>#${orderNumber}</strong> as the payment reference.`
    : `Thanks for your order. Your payment has been received and your order is now being prepared.`;

  const textBankBlock = bankDetails
    ? `Bank: ${bankDetails.bank}\nAccount Name: ${bankDetails.accountName}\nBSB: ${bankDetails.bsb}\nAccount Number: ${bankDetails.account}\nReference: ${orderNumber}\n`
    : '';

  const htmlBankBlock = bankDetails
    ? `
      <div style="background:#f0f7f4;border:1px solid #c6ddd4;border-radius:12px;padding:24px;margin:24px 0">
        <p style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:2px;color:#3B6853;font-weight:700">Bank Transfer Details</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
          <tr><td style="padding:6px 0;color:#666;width:140px">Bank</td><td style="padding:6px 0;font-weight:600;color:#1a1a1a">${bankDetails.bank}</td></tr>
          <tr><td style="padding:6px 0;color:#666">Account name</td><td style="padding:6px 0;font-weight:600;color:#1a1a1a">${bankDetails.accountName}</td></tr>
          <tr><td style="padding:6px 0;color:#666">BSB</td><td style="padding:6px 0;font-weight:600;color:#1a1a1a">${bankDetails.bsb}</td></tr>
          <tr><td style="padding:6px 0;color:#666">Account number</td><td style="padding:6px 0;font-weight:600;color:#1a1a1a">${bankDetails.account}</td></tr>
          <tr><td style="padding:6px 0;color:#666">Reference</td><td style="padding:6px 0;font-weight:700;color:#3B6853">${orderNumber}</td></tr>
        </table>
      </div>
    `
    : '';

  await getResend().emails.send({
    from: FROM,
    to: email,
    subject,
    headers: {
      'X-Entity-Ref-ID': `customer-order-${orderNumber}`,
    },
    text: `Hi ${firstName},\n\n${paymentMethod === 'bacs'
      ? `Thanks for your order. Please complete your bank transfer and use #${orderNumber} as the payment reference.\n\n${textBankBlock}`
      : 'Thanks for your order. Your payment has been received.\n\n'}Order #${orderNumber}\nOrder total: $${total} AUD\n\nItems:\n${lineItems.map((li) => `  ${li.name} x${li.quantity} — $${li.total}`).join('\n')}\n\nIf you have any questions, reply to this email.`,
    html: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:24px 0">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;max-width:600px">
        <tr><td style="background:#3B6853;padding:24px 32px">
          <p style="margin:0;color:#fff;font-size:18px;font-weight:700">Pureform Peptides</p>
          <p style="margin:4px 0 0;color:rgba(255,255,255,0.75);font-size:13px">Order Confirmation</p>
        </td></tr>
        <tr><td style="padding:32px">
          <h1 style="margin:0 0 10px;font-size:24px;color:#1a1a1a">Hi ${firstName},</h1>
          <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#555">${intro}</p>
          <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:16px 18px;margin-bottom:24px">
            <p style="margin:0 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:2px;color:#888;font-weight:700">Order Number</p>
            <p style="margin:0;font-size:22px;font-weight:800;color:#1a1a1a">#${orderNumber}</p>
          </div>
          ${htmlBankBlock}
          <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
            <tr>
              <th style="padding:8px 0;text-align:left;color:#3B6853;font-weight:700;border-bottom:2px solid #3B6853">Product</th>
              <th style="padding:8px 0;text-align:center;color:#3B6853;font-weight:700;border-bottom:2px solid #3B6853;width:50px">Qty</th>
              <th style="padding:8px 0;text-align:right;color:#3B6853;font-weight:700;border-bottom:2px solid #3B6853;width:90px">Total</th>
            </tr>
            ${itemRows}
          </table>
          <p style="margin:20px 0 0;text-align:right;font-size:18px;font-weight:800;color:#3B6853">Order Total: $${total} AUD</p>
          <p style="margin:24px 0 0;font-size:13px;color:#888;line-height:1.6">
            Questions? Reply to this email or contact us at
            <a href="mailto:${SUPPORT_EMAIL}" style="color:#3B6853">${SUPPORT_EMAIL}</a>.
          </p>
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:16px 32px;border-top:1px solid #eee;text-align:center">
          <p style="margin:0;font-size:12px;color:#aaa">© 2026 Pureform Peptides · Ships within Australia only</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  });
}

export async function sendTrackingEmail(params: {
  orderNumber: string;
  firstName: string;
  email: string;
  tracking: string;
  carrier: string;
}) {
  const { orderNumber, firstName, email, tracking, carrier } = params;
  await getResend().emails.send({
    from: FROM,
    to: email,
    subject: `Your Order #${orderNumber} Has Shipped — Pureform Peptides`,
    html: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:24px 0">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;max-width:600px">
        <tr><td style="background:#3B6853;padding:24px 32px">
          <p style="margin:0;color:#fff;font-size:18px;font-weight:700">Pureform Peptides</p>
          <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px">Your order is on its way!</p>
        </td></tr>
        <tr><td style="padding:32px">
          <h2 style="margin:0 0 8px;font-size:22px;color:#1a1a1a">Hi ${firstName},</h2>
          <p style="margin:0 0 24px;font-size:15px;color:#555;line-height:1.6">
            Great news — your order <strong>#${orderNumber}</strong> has been dispatched and is on its way to you.
          </p>
          <div style="background:#f0f7f4;border:1px solid #c6ddd4;border-radius:12px;padding:24px;margin-bottom:28px;text-align:center">
            <p style="margin:0 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:2px;color:#3B6853;font-weight:600">Tracking Number</p>
            <p style="margin:0 0 4px;font-size:26px;font-weight:800;letter-spacing:3px;font-family:monospace;color:#1a1a1a">${tracking}</p>
            <p style="margin:0;font-size:13px;color:#666">${carrier}</p>
          </div>
          <p style="margin:0 0 28px;font-size:14px;color:#555;line-height:1.6">
            You can track your parcel on the ${carrier} website using the number above.
            Please allow 24 hours for tracking to activate.
          </p>
          <p style="margin:0;font-size:13px;color:#aaa">For research purposes only. Questions? Email <a href="mailto:pureformpeptides.store@gmail.com" style="color:#3B6853">pureformpeptides.store@gmail.com</a></p>
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:16px 32px;border-top:1px solid #eee;text-align:center">
          <p style="margin:0;font-size:12px;color:#aaa">© 2026 Pureform Peptides · Ships within Australia only</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  });
}

const STATUS_LABELS: Record<string, string> = {
  // WC native statuses
  pending: 'Pending Payment',
  processing: 'Processing',
  'on-hold': 'On Hold',
  completed: 'Completed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
  failed: 'Failed',
  // PF custom statuses
  confirmed: 'Order Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
};

const STATUS_COLORS: Record<string, string> = {
  // WC native statuses
  pending: '#b45309',
  processing: '#2563eb',
  'on-hold': '#c2410c',
  completed: '#16a34a',
  cancelled: '#dc2626',
  refunded: '#6b7280',
  failed: '#dc2626',
  // PF custom statuses
  confirmed: '#2563eb',
  shipped: '#7c3aed',
  delivered: '#16a34a',
};

export async function sendStatusEmail(params: {
  orderNumber: string;
  firstName: string;
  email: string;
  status: string;
}) {
  const { orderNumber, firstName, email, status } = params;
  const label = STATUS_LABELS[status] ?? status;
  const color = STATUS_COLORS[status] ?? '#3B6853';

  await getResend().emails.send({
    from: FROM,
    to: email,
    subject: `Order #${orderNumber} Update: ${label} — Pureform Peptides`,
    html: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:24px 0">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;max-width:600px">
        <tr><td style="background:#3B6853;padding:24px 32px">
          <p style="margin:0;color:#fff;font-size:18px;font-weight:700">Pureform Peptides</p>
          <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px">Order Status Update</p>
        </td></tr>
        <tr><td style="padding:32px">
          <h2 style="margin:0 0 8px;font-size:22px;color:#1a1a1a">Hi ${firstName},</h2>
          <p style="margin:0 0 24px;font-size:15px;color:#555;line-height:1.6">
            Your order <strong>#${orderNumber}</strong> has been updated.
          </p>
          <div style="background:#f9fafb;border:1px solid #e5e7eb;border-left:4px solid ${color};border-radius:8px;padding:20px;margin-bottom:28px">
            <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:2px;color:#888;font-weight:600">New Status</p>
            <p style="margin:0;font-size:20px;font-weight:700;color:${color}">${label}</p>
          </div>
          <p style="margin:0 0 28px;font-size:14px;color:#555;line-height:1.6">
            If you have any questions about your order, please don't hesitate to contact us.
          </p>
          <p style="margin:0;font-size:13px;color:#aaa">
            Questions? Email <a href="mailto:pureformpeptides.store@gmail.com" style="color:#3B6853">pureformpeptides.store@gmail.com</a>
          </p>
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:16px 32px;border-top:1px solid #eee;text-align:center">
          <p style="margin:0;font-size:12px;color:#aaa">© 2026 Pureform Peptides · Ships within Australia only</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  });
}

export async function sendMagicLinkEmail(email: string, magicLink: string) {
  if (!magicLink.startsWith('https://') && !magicLink.startsWith('http://')) {
    throw new Error('Invalid magic link URL');
  }
  await getResend().emails.send({
    from: FROM,
    to: email,
    subject: 'Your Pureform Peptides login link',
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#fff">
        <div style="padding:32px 40px 0">
          <p style="color:#3B6853;font-size:18px;font-weight:700;margin:0 0 24px">pureform</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 32px"/>
          <h2 style="color:#1a1a1a;font-size:22px;font-weight:700;margin:0 0 16px">Log in to Pureform Peptides</h2>
          <p style="color:#555;font-size:15px;line-height:1.6;margin:0 0 28px">
            Hi there! Click the button below to log in to your account.<br/>
            This link expires in <strong>15 minutes</strong>.
          </p>
          <a href="${magicLink}"
            style="display:inline-block;background:#3B6853;color:#fff;text-decoration:none;padding:14px 32px;border-radius:10px;font-weight:600;font-size:15px;margin-bottom:32px">
            Log In to My Account
          </a>
          <p style="color:#aaa;font-size:13px;line-height:1.6;margin:0 0 32px">
            If you didn't request this, you can safely ignore this email.
          </p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 24px"/>
          <p style="color:#aaa;font-size:12px;margin:0 0 32px">Best regards, The Pureform Peptides Team</p>
        </div>
      </div>
    `,
  });
}
