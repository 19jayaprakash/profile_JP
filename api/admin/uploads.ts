import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { list } from '@vercel/blob';

const ADMIN_EMAIL = 'jayaprakash.r024@gmail.com';

interface VercelRequest extends IncomingMessage {
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

function getFirebaseApiKey(): string | null {
  if (process.env.FIREBASE_WEB_API_KEY) {
    return process.env.FIREBASE_WEB_API_KEY;
  }
  try {
    const raw = fs.readFileSync(
      path.join(process.cwd(), 'firebase-applet-config.json'),
      'utf8'
    );
    const parsed = JSON.parse(raw) as { apiKey?: unknown };
    return typeof parsed.apiKey === 'string' && parsed.apiKey.trim()
      ? parsed.apiKey.trim()
      : null;
  } catch {
    return null;
  }
}

async function verifyAdminAuthHeader(req: IncomingMessage): Promise<boolean> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) return false;

  const apiKey = getFirebaseApiKey();
  if (!apiKey) return false;

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) return false;
    const data = (await lookupRes.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    return Boolean(
      user?.email &&
        user.email.toLowerCase() === ADMIN_EMAIL &&
        user.emailVerified === true
    );
  } catch {
    return false;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const authorized = await verifyAdminAuthHeader(req);
  if (!authorized) {
    res.status(401).json({ ok: false, error: 'Unauthorized' });
    return;
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    res.status(200).json({ ok: true, items: [] });
    return;
  }

  try {
    const result = await list({ prefix: 'portfolio/', limit: 50 });
    const items = result.blobs
      .filter((blob) => /^portfolio\/(images|pdfs)\/[^/]+\.(jpg|png|webp|gif|pdf)$/i.test(blob.pathname))
      .map((blob) => {
        const fileName = blob.pathname.split('/').pop() || blob.pathname;
        return {
          fileName,
          url: blob.url,
          kind: blob.pathname.endsWith('.pdf') ? 'pdf' : 'image',
          sizeBytes: blob.size,
          modifiedAt: blob.uploadedAt.toISOString(),
        };
      })
      .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));

    res.status(200).json({ ok: true, items });
  } catch {
    res.status(200).json({ ok: true, items: [] });
  }
}
