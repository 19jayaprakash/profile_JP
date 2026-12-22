import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Request, Response } from 'express';

const ADMIN_EMAIL = 'jayaprakash.r024@gmail.com';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_MIMES = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

const ALLOWED_PDF_MIMES = new Map<string, string>([
  ['application/pdf', '.pdf'],
]);

const SAFE_UPLOAD_FILE_REGEX = /^[a-f0-9-]+\.(jpg|png|webp|gif|pdf)$/;

let cachedApiKey: string | null = null;

function getFirebaseApiKey(rootDir: string): string | null {
  if (cachedApiKey) return cachedApiKey;
  if (process.env.FIREBASE_WEB_API_KEY) {
    cachedApiKey = process.env.FIREBASE_WEB_API_KEY;
    return cachedApiKey;
  }
  try {
    const cfgPath = path.join(rootDir, 'firebase-applet-config.json');
    const raw = fs.readFileSync(cfgPath, 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: unknown };
    if (typeof parsed.apiKey === 'string' && parsed.apiKey.trim()) {
      cachedApiKey = parsed.apiKey.trim();
      return cachedApiKey;
    }
  } catch {
    // Missing config
  }
  return null;
}

export function getUploadsDir(rootDir: string): string {
  const dir = path.resolve(rootDir, 'public', 'uploads');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

async function verifyAdminIdToken(
  req: Request,
  rootDir: string
): Promise<{ ok: true; uid: string; email: string } | { ok: false; status: number; error: string }> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing Authorization bearer token.' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    return { ok: false, status: 401, error: 'Invalid authentication token.' };
  }

  const apiKey = getFirebaseApiKey(rootDir);
  if (!apiKey) {
    return { ok: false, status: 500, error: 'Firebase configuration unavailable.' };
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) {
      return { ok: false, status: 401, error: 'Authentication token rejected or expired.' };
    }
    const data = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user || !user.localId || !user.email) {
      return { ok: false, status: 401, error: 'Unable to resolve authenticated user.' };
    }
    if (user.email.toLowerCase() !== ADMIN_EMAIL || user.emailVerified !== true) {
      return {
        ok: false,
        status: 403,
        error: 'Only the verified portfolio owner account can upload or manage media.',
      };
    }
    return { ok: true, uid: user.localId, email: user.email };
  } catch {
    return { ok: false, status: 502, error: 'Unable to verify authentication token.' };
  }
}

function matchesMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (mimeType === 'image/jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimeType === 'image/gif') {
    if (buf.length < 6) return false;
    const header = buf.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mimeType === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

export async function handleAdminUpload(
  req: Request,
  res: Response,
  rootDir: string
): Promise<void> {
  const authResult = await verifyAdminIdToken(req, rootDir);
  if (!authResult.ok) {
    res.status(authResult.status).json({ ok: false, error: authResult.error });
    return;
  }

  const body = req.body as {
    type?: unknown;
    dataUrl?: unknown;
    kind?: unknown;
    fileName?: unknown;
  } | undefined;
  if (
    body?.type === 'blob.generate-presigned-url' ||
    body?.type === 'blob.generate-client-token'
  ) {
    res.status(501).json({
      ok: false,
      fallbackToExpress: true,
      error: 'Vercel Blob is not configured in local dev; using local upload.',
    });
    return;
  }
  const kind = body?.kind === 'pdf' ? 'pdf' : body?.kind === 'image' ? 'image' : null;
  if (!kind) {
    res.status(400).json({ ok: false, error: 'Upload kind must be "image" or "pdf".' });
    return;
  }

  if (typeof body?.dataUrl !== 'string' || !body.dataUrl.startsWith('data:')) {
    res.status(400).json({ ok: false, error: 'Invalid file payload.' });
    return;
  }

  const match = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(body.dataUrl);
  if (!match) {
    res.status(400).json({ ok: false, error: 'Malformed base64 data URL.' });
    return;
  }

  const mimeType = match[1].toLowerCase();
  const base64Body = match[2].replace(/\s+/g, '');

  const extMap = kind === 'pdf' ? ALLOWED_PDF_MIMES : ALLOWED_IMAGE_MIMES;
  const ext = extMap.get(mimeType);
  if (!ext) {
    res.status(415).json({
      ok: false,
      error:
        kind === 'pdf'
          ? 'Only PDF files (.pdf) are allowed.'
          : 'Only JPG, PNG, WebP, or GIF images are allowed.',
    });
    return;
  }

  const maxBytes = kind === 'pdf' ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
  const estimatedBytes = Math.floor((base64Body.length * 3) / 4);
  if (estimatedBytes <= 0 || estimatedBytes > maxBytes) {
    res.status(413).json({
      ok: false,
      error: `File exceeds ${kind === 'pdf' ? '10 MB' : '5 MB'} limit.`,
    });
    return;
  }

  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    res.status(413).json({
      ok: false,
      error: `File exceeds ${kind === 'pdf' ? '10 MB' : '5 MB'} limit.`,
    });
    return;
  }

  if (!matchesMagicBytes(buffer, mimeType)) {
    res.status(400).json({
      ok: false,
      error: 'Uploaded file contents do not match the declared file type.',
    });
    return;
  }

  const uploadsDir = getUploadsDir(rootDir);
  const storedFileName = `${crypto.randomUUID()}${ext}`;
  const targetPath = path.resolve(uploadsDir, storedFileName);

  if (!targetPath.startsWith(uploadsDir + path.sep)) {
    res.status(400).json({ ok: false, error: 'Invalid upload destination.' });
    return;
  }

  try {
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({
      ok: true,
      url: `/uploads/${storedFileName}`,
      fileName: storedFileName,
      mimeType,
      sizeBytes: buffer.length,
    });
  } catch {
    res.status(500).json({ ok: false, error: 'Failed to store uploaded file.' });
  }
}

export async function handleListAdminUploads(
  req: Request,
  res: Response,
  rootDir: string
): Promise<void> {
  const authResult = await verifyAdminIdToken(req, rootDir);
  if (!authResult.ok) {
    res.status(authResult.status).json({ ok: false, error: authResult.error });
    return;
  }

  const uploadsDir = getUploadsDir(rootDir);
  try {
    const entries = fs
      .readdirSync(uploadsDir)
      .filter((name) => SAFE_UPLOAD_FILE_REGEX.test(name))
      .map((name) => {
        const full = path.resolve(uploadsDir, name);
        const stat = fs.statSync(full);
        return {
          fileName: name,
          url: `/uploads/${name}`,
          kind: name.endsWith('.pdf') ? 'pdf' : 'image',
          sizeBytes: stat.size,
          modifiedAt: stat.mtime.toISOString(),
        };
      })
      .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));

    res.status(200).json({ ok: true, items: entries });
  } catch {
    res.status(500).json({ ok: false, error: 'Unable to list uploaded files.' });
  }
}
