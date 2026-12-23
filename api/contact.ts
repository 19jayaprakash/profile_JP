import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { MongoClient } from 'mongodb';
import nodemailer from 'nodemailer';

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

interface ContactNotificationPayload {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
}

interface StoredContactDoc {
  _id: string;
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: 'unread' | 'replied' | 'archived';
  emailNotified: boolean;
  createdAt: string;
}

declare global {
  var __jpContactMongoPromise: Promise<MongoClient> | undefined;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOCAL_DB_DIR = path.resolve(process.cwd(), '.local-db');
const LOCAL_DB_FILE = path.resolve(LOCAL_DB_DIR, 'portfolio-db.json');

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

function validateContactPayload(
  body: unknown
): { valid: true; data: ContactNotificationPayload } | { valid: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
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

async function dispatchContactNotification(payload: ContactNotificationPayload): Promise<{
  ok: boolean;
  emailed: boolean;
  deliveryMode: 'smtp' | 'resend' | 'stored_only';
  error?: string;
}> {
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

async function saveContactInquiry(
  payload: ContactNotificationPayload,
  emailNotified: boolean
): Promise<{ id: string; storedInServerDb: boolean }> {
  const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const doc: StoredContactDoc = {
    _id: id,
    id,
    senderName: payload.senderName,
    senderEmail: payload.senderEmail,
    subject: payload.subject,
    message: payload.message,
    status: 'unread',
    emailNotified,
    createdAt: new Date().toISOString(),
  };

  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    if (!globalThis.__jpContactMongoPromise) {
      const client = new MongoClient(mongoUri, {
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 8000,
      });
      globalThis.__jpContactMongoPromise = client.connect().catch((err) => {
        globalThis.__jpContactMongoPromise = undefined;
        throw err;
      });
    }
    const client = await globalThis.__jpContactMongoPromise;
    const dbName = process.env.MONGODB_DB_NAME?.trim() || 'portfolio_jp';
    await client.db(dbName).collection<StoredContactDoc>('contact_messages').insertOne(doc);
    return { id, storedInServerDb: true };
  }

  // Local dev file fallback only when running outside Vercel Blob mode
  if (!process.env.BLOB_STORE_ID && !process.env.BLOB_READ_WRITE_TOKEN) {
    if (!fs.existsSync(LOCAL_DB_DIR)) {
      fs.mkdirSync(LOCAL_DB_DIR, { recursive: true });
    }
    if (LOCAL_DB_FILE.startsWith(LOCAL_DB_DIR + path.sep)) {
      let current: Record<string, unknown> = { initialized: false, contactMessages: [] };
      if (fs.existsSync(LOCAL_DB_FILE)) {
        try {
          current = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, 'utf8')) as Record<string, unknown>;
        } catch {
          // Reset malformed local file
        }
      }
      const existingMsgs = Array.isArray(current.contactMessages) ? current.contactMessages : [];
      current.contactMessages = [doc, ...existingMsgs].slice(0, 200);
      const tmpFile = `${LOCAL_DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(current, null, 2), 'utf8');
      fs.renameSync(tmpFile, LOCAL_DB_FILE);
      return { id, storedInServerDb: true };
    }
  }

  return { id, storedInServerDb: false };
}

export async function handleContactRequest(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  let parsedBody: unknown = req.body;
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      res.status(400).json({ ok: false, error: 'Invalid JSON payload.' });
      return;
    }
  }

  const validation = validateContactPayload(parsedBody);
  if (!validation.valid) {
    res.status(400).json({ ok: false, error: validation.error });
    return;
  }

  let emailed = false;
  let deliveryMode: 'smtp' | 'resend' | 'stored_only' = 'stored_only';
  let notificationError: string | undefined;

  try {
    const result = await dispatchContactNotification(validation.data);
    emailed = Boolean(result.emailed);
    deliveryMode = result.deliveryMode;
    notificationError = result.error;
  } catch (err) {
    console.error('Contact email error:', err);
    notificationError = 'Notification service unavailable; inquiry preserved.';
  }

  let storedInServerDb = false;
  let id: string | undefined;
  try {
    const saved = await saveContactInquiry(validation.data, emailed);
    storedInServerDb = saved.storedInServerDb;
    id = saved.id;
  } catch (err) {
    console.error('Contact DB save error:', err);
  }

  res.status(200).json({
    ok: true,
    emailed,
    deliveryMode,
    storedInServerDb,
    ...(id ? { id } : {}),
    ...(notificationError ? { error: notificationError } : {}),
  });
}

export default handleContactRequest;
