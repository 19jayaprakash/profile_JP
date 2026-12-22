import nodemailer from 'nodemailer';

export interface ContactNotificationPayload {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
}

export interface ContactNotificationResult {
  ok: boolean;
  emailed: boolean;
  deliveryMode: 'smtp' | 'resend' | 'stored_only';
  error?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function stripHeaderBreaks(val: string): string {
  return val.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateContactPayload(
  body: unknown
): { valid: true; data: ContactNotificationPayload } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request payload.' };
  }

  const raw = body as Record<string, unknown>;
  const senderName = typeof raw.senderName === 'string' ? stripHeaderBreaks(raw.senderName) : '';
  const senderEmail = typeof raw.senderEmail === 'string' ? stripHeaderBreaks(raw.senderEmail) : '';
  const subject = typeof raw.subject === 'string' ? stripHeaderBreaks(raw.subject) : '';
  const message = typeof raw.message === 'string' ? raw.message.trim() : '';

  if (senderName.length < 2 || senderName.length > 100) {
    return { valid: false, error: 'Name must be between 2 and 100 characters.' };
  }
  if (senderEmail.length < 5 || senderEmail.length > 150 || !EMAIL_RE.test(senderEmail)) {
    return { valid: false, error: 'Please provide a valid email address.' };
  }
  if (subject.length < 2 || subject.length > 160) {
    return { valid: false, error: 'Subject must be between 2 and 160 characters.' };
  }
  if (message.length < 10 || message.length > 3000) {
    return { valid: false, error: 'Message must be between 10 and 3000 characters.' };
  }

  return {
    valid: true,
    data: { senderName, senderEmail, subject, message },
  };
}

export async function dispatchContactNotification(
  payload: ContactNotificationPayload
): Promise<ContactNotificationResult> {
  const recipient = process.env.CONTACT_RECIPIENT_EMAIL || 'jayaprakash.r024@gmail.com';
  const safeName = escapeHtml(payload.senderName);
  const safeEmail = escapeHtml(payload.senderEmail);
  const safeSubject = escapeHtml(payload.subject);
  const safeMessage = escapeHtml(payload.message).replace(/\n/g, '<br />');

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; color: #18181b;">
      <h2 style="margin-bottom: 8px;">New Portfolio Inquiry</h2>
      <p style="color: #52525b; font-size: 14px; margin-top: 0;">
        From <strong>${safeName}</strong> (${safeEmail})
      </p>
      <div style="border-top: 1px solid #e4e4e7; padding-top: 16px; margin-top: 16px;">
        <p style="font-size: 14px; font-weight: 600; margin-bottom: 8px;">Subject: ${safeSubject}</p>
        <p style="font-size: 14px; line-height: 1.6; color: #27272a;">${safeMessage}</p>
      </div>
    </div>
  `;

  const textBody = `New Portfolio Inquiry\nFrom: ${payload.senderName} <${payload.senderEmail}>\nSubject: ${payload.subject}\n\n${payload.message}`;

  // Option 1: Resend API
  if (process.env.RESEND_API_KEY) {
    const fromAddress = process.env.SMTP_FROM || 'Portfolio <onboarding@resend.dev>';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [recipient],
        reply_to: payload.senderEmail,
        subject: `[Portfolio] ${payload.subject}`,
        text: textBody,
        html: htmlBody,
      }),
    });

    if (!response.ok) {
      return {
        ok: true,
        emailed: false,
        deliveryMode: 'stored_only',
        error: 'Email service returned an error; inquiry preserved in Admin Inbox.',
      };
    }

    return { ok: true, emailed: true, deliveryMode: 'resend' };
  }

  // Option 2: SMTP via Nodemailer
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: recipient,
      replyTo: payload.senderEmail,
      subject: `[Portfolio] ${payload.subject}`,
      text: textBody,
      html: htmlBody,
    });

    return { ok: true, emailed: true, deliveryMode: 'smtp' };
  }

  return { ok: true, emailed: false, deliveryMode: 'stored_only' };
}
