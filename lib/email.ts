import nodemailer from 'nodemailer';

export interface QuoteItemPayload {
  /** Empty for ranges Capapie publishes without item codes (e.g. Trap & Skeet). */
  product_code?: string;
  name: string;
  category: string;
  quantity: number;
  /** Manufacturer product page, if published. */
  product_link?: string;
  /** Absolute Laferla Sports product URL. */
  page_url?: string;
}

export interface QuoteRequestPayload {
  customerName: string;
  email: string;
  notes?: string;
  items: QuoteItemPayload[];
}

export interface ContactMessagePayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function requireMailConfig() {
  const missing = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'].filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Email is not configured. Missing: ${missing.join(', ')}`);
  }
}

const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: smtpPort,
  secure: smtpSecure,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Sends a quote request notification email to the site owner.
 */
export async function sendQuoteRequestEmail(quote: QuoteRequestPayload) {
  requireMailConfig();
  const orderEmail = process.env.ORDER_EMAIL || 'info@laferlasports.com';

  const itemsHtml = quote.items
    .map((item) => {
      const name = escapeHtml(item.name);
      const sku = escapeHtml(item.product_code || '—');
      const category = escapeHtml(item.category);
      const links = [
        item.page_url
          ? `<a href="${escapeHtml(item.page_url)}" style="color:#b11217;">product page</a>`
          : '',
        item.product_link
          ? `<a href="${escapeHtml(item.product_link)}" style="color:#b11217;">manufacturer</a>`
          : '',
      ]
        .filter(Boolean)
        .join(' · ');
      return `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #ddd;">${name}${links ? ` ${links}` : ''}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd;">${sku}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd;">${category}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
    </tr>`;
    })
    .join('');

  const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 640px; margin: 0 auto; padding: 20px; }
    .header { background-color: #0b0b0b; color: white; padding: 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 20px; }
    .content { background-color: #f8f9fa; padding: 20px; }
    .section { margin-bottom: 20px; }
    .section-title { font-weight: bold; color: #0b0b0b; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th { background-color: #0b0b0b; color: white; padding: 10px; text-align: left; }
    .footer { text-align: center; padding: 20px; color: #6c757d; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header"><h1>New Quote Request — Laferla Sports</h1></div>
    <div class="content">
      <div class="section">
        <div class="section-title">Customer</div>
        <p><strong>Name:</strong> ${escapeHtml(quote.customerName)}</p>
        <p><strong>Email:</strong> ${escapeHtml(quote.email)}</p>
      </div>

      <div class="section">
        <div class="section-title">Requested Items</div>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th style="text-align: center;">Qty</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>
      </div>

      ${
        quote.notes
          ? `<div class="section"><div class="section-title">Notes</div><p>${escapeHtml(quote.notes)}</p></div>`
          : ''
      }

      <div class="section">
        <p><strong>Next steps:</strong> reply to this customer with pricing &amp; availability.</p>
      </div>
    </div>
    <div class="footer">
      <p>Automated notification from the Laferla Sports website.</p>
      <p>Generated at ${new Date().toLocaleString('en-ZA')}</p>
    </div>
  </div>
</body>
</html>`;

  const emailText = `New Quote Request — Laferla Sports

Customer:
Name: ${quote.customerName}
Email: ${quote.email}

Requested Items:
${quote.items
  .map((item) => {
    const sku = item.product_code ? `SKU ${item.product_code}, ` : '';
    const url = item.page_url ? ` ${item.page_url}` : '';
    return `- ${item.name} (${sku}${item.category}) x ${item.quantity}${url}`;
  })
  .join('\n')}

${quote.notes ? `Notes:\n${quote.notes}\n` : ''}
Reply to this customer with pricing and availability.

Generated at ${new Date().toLocaleString('en-ZA')}`;

  try {
    const info = await transporter.sendMail({
      from: `"Laferla Sports" <${process.env.SMTP_USER}>`,
      to: orderEmail,
      subject: `New Quote Request from ${quote.customerName}`,
      text: emailText,
      html: emailHtml,
      replyTo: quote.email,
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Failed to send quote request email');
  }
}

function requireResendConfig() {
  const missing = ['RESEND_API_KEY', 'EMAIL_FROM', 'EMAIL_TO'].filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Email is not configured. Missing: ${missing.join(', ')}`);
  }
}

/**
 * Sends a contact form message via the Resend REST API.
 * Quote requests still use SMTP (sendQuoteRequestEmail).
 */
export async function sendContactEmail(contact: ContactMessagePayload) {
  requireResendConfig();
  const from = process.env.EMAIL_FROM as string;
  const to = process.env.EMAIL_TO as string;

  const emailHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 640px; margin: 0 auto; padding: 20px;">
    <div style="background:#0b0b0b;color:#fff;padding:20px;text-align:center;">
      <h1 style="margin:0;font-size:20px;">New Contact Message — Laferla Sports</h1>
    </div>
    <div style="background:#f8f9fa;padding:20px;">
      <p><strong>Name:</strong> ${escapeHtml(contact.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(contact.email)}</p>
      <p><strong>Subject:</strong> ${escapeHtml(contact.subject)}</p>
      <p><strong>Message:</strong></p>
      <p style="white-space:pre-line;">${escapeHtml(contact.message)}</p>
    </div>
    <div style="text-align:center;padding:20px;color:#6c757d;font-size:12px;">
      <p>Sent from the Laferla Sports website contact form.</p>
      <p>Generated at ${new Date().toLocaleString('en-ZA')}</p>
    </div>
  </div>
</body>
</html>`;

  const emailText = `New Contact Message — Laferla Sports

Name: ${contact.name}
Email: ${contact.email}
Subject: ${contact.subject}

Message:
${contact.message}

Generated at ${new Date().toLocaleString('en-ZA')}`;

  const apiKey = process.env.RESEND_API_KEY as string;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `Contact: ${contact.subject} — ${contact.name}`,
        text: emailText,
        html: emailHtml,
        reply_to: contact.email,
      }),
    });

    const payload = (await response.json().catch(() => null)) as
      | { id?: string; message?: string; name?: string }
      | null;

    if (!response.ok || !payload?.id) {
      const reason = payload?.message || payload?.name || `HTTP ${response.status}`;
      console.error('Resend rejected the contact email:', reason);
      throw new Error('Failed to send contact message');
    }

    return { success: true, messageId: payload.id };
  } catch (error) {
    if (error instanceof Error && error.message === 'Failed to send contact message') {
      throw error;
    }
    console.error('Error sending contact email:', error instanceof Error ? error.message : 'unknown');
    throw new Error('Failed to send contact message');
  }
}
