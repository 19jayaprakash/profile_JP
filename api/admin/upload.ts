import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { issueSignedToken } from '@vercel/blob';
import {
  handleUpload,
  handleUploadPresigned,
  type HandleUploadBody,
  type HandleUploadPresignedBody,
} from '@vercel/blob/client';

const ADMIN_EMAIL = 'jayaprakash.r024@gmail.com';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const SAFE_IMAGE_PATH_RE = /^portfolio\/images\/[a-f0-9-]+\.(jpg|png|webp|gif)$/;
const SAFE_PDF_PATH_RE = /^portfolio\/pdfs\/[a-f0-9-]+\.pdf$/;

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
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

class HttpUploadError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function verifyAdminAuthHeader(req: IncomingMessage): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new HttpUploadError(401, 'Missing Authorization bearer token.');
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    throw new HttpUploadError(401, 'Invalid authentication token.');
  }

  const apiKey = getFirebaseApiKey();
  if (!apiKey) {
    throw new HttpUploadError(500, 'Firebase configuration unavailable.');
  }

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!lookupRes.ok) {
    throw new HttpUploadError(401, 'Authentication token rejected or expired.');
  }

  const data = (await lookupRes.json()) as {
    users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
  };
  const user = data.users?.[0];
  if (!user?.email || user.email.toLowerCase() !== ADMIN_EMAIL || user.emailVerified !== true) {
    throw new HttpUploadError(403, 'Only the verified admin account can upload media.');
  }
}

function getValidatedConstraints(pathname: string) {
  const isImage = SAFE_IMAGE_PATH_RE.test(pathname);
  const isPdf = SAFE_PDF_PATH_RE.test(pathname);
  if (!isImage && !isPdf) {
    throw new HttpUploadError(400, 'Invalid upload path or file type.');
  }
  return {
    allowedContentTypes: isPdf
      ? ['application/pdf']
      : ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    maximumSizeInBytes: isPdf ? MAX_PDF_BYTES : MAX_IMAGE_BYTES,
    validUntil: Date.now() + 5 * 60 * 1000,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const hasOidcStore = Boolean(process.env.BLOB_STORE_ID);
  const hasReadWriteToken = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  if (!hasOidcStore && !hasReadWriteToken) {
    res.status(503).json({
      ok: false,
      error:
        'Vercel Blob is not connected yet. Open Vercel → Storage → Create Database → Blob (Free Hobby plan), connect it to this project, then redeploy.',
    });
    return;
  }

  let body: unknown = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ ok: false, error: 'Invalid JSON payload.' });
      return;
    }
  }

  const eventType =
    body && typeof body === 'object' && 'type' in body
      ? String((body as { type?: unknown }).type || '')
      : '';

  try {
    // OIDC Presigned Upload Mode (uses BLOB_STORE_ID + BLOB_WEBHOOK_PUBLIC_KEY + VERCEL_OIDC_TOKEN)
    if (eventType === 'blob.generate-presigned-url' || (!hasReadWriteToken && hasOidcStore)) {
      const jsonResponse = await handleUploadPresigned({
        body: body as HandleUploadPresignedBody,
        request: req,
        getSignedToken: async (pathname) => {
          await verifyAdminAuthHeader(req);
          const constraints = getValidatedConstraints(pathname);
          const token = await issueSignedToken({
            pathname,
            operations: ['put'],
            allowedContentTypes: constraints.allowedContentTypes,
            maximumSizeInBytes: constraints.maximumSizeInBytes,
            validUntil: constraints.validUntil,
          });
          return {
            token,
            urlOptions: {
              addRandomSuffix: false,
              cacheControlMaxAge: 31536000,
            },
          };
        },
        onUploadCompleted: async () => {
          // URL is returned directly to the admin client and saved to Firestore on submit.
        },
      });
      res.status(200).json(jsonResponse);
      return;
    }

    // Fallback: static BLOB_READ_WRITE_TOKEN mode
    const jsonResponse = await handleUpload({
      body: body as HandleUploadBody,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        await verifyAdminAuthHeader(req);
        const constraints = getValidatedConstraints(pathname);
        return {
          allowedContentTypes: constraints.allowedContentTypes,
          maximumSizeInBytes: constraints.maximumSizeInBytes,
          validUntil: constraints.validUntil,
          addRandomSuffix: false,
          cacheControlMaxAge: 31536000,
        };
      },
      onUploadCompleted: async () => {
        // URL is returned directly to the admin client and saved to Firestore on submit.
      },
    });

    res.status(200).json(jsonResponse);
  } catch (err) {
    const status = err instanceof HttpUploadError ? err.status : 400;
    const message = err instanceof Error ? err.message : 'Upload authorization failed.';
    res.status(status).json({ ok: false, error: message });
  }
}
