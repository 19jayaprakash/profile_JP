import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dispatchContactNotification, validateContactPayload } from './server/contactMailer.ts';
import {
  getUploadsDir,
  handleAdminUpload,
  handleListAdminUploads,
} from './server/mediaUpload.ts';
import { saveContactInquiry } from './server/portfolioStore.ts';
import { handlePortfolioRequest } from './api/portfolio.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Simple per-IP sliding window rate limiter for /api/contact
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 5;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  return false;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const uploadsDir = getUploadsDir(__dirname);
  app.use(
    '/uploads',
    express.static(uploadsDir, {
      index: false,
      fallthrough: true,
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  // Scoped higher JSON limit strictly for authenticated media upload endpoint
  app.post('/api/admin/upload', express.json({ limit: '15mb' }), (req, res) => {
    void handleAdminUpload(req, res, __dirname);
  });

  // Scoped 1MB JSON limit for portfolio CMS API (supports rich blog articles & seed payloads)
  app.all('/api/portfolio', express.json({ limit: '1mb' }), (req, res) => {
    void handlePortfolioRequest(req, res);
  });

  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/admin/uploads', (req, res) => {
    void handleListAdminUploads(req, res, __dirname);
  });

  app.post('/api/contact', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'Too many requests. Please wait a minute before sending another inquiry.',
      });
      return;
    }

    const validation = validateContactPayload(req.body);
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
      console.error('Contact notification dispatch failed:', err);
      notificationError = 'Notification service unavailable; inquiry saved to Admin Inbox.';
    }

    let storedInServerDb = false;
    let id: string | undefined;
    try {
      const saved = await saveContactInquiry({
        ...validation.data,
        emailNotified: emailed,
      });
      storedInServerDb = saved.storedInServerDb;
      id = saved.id;
    } catch (err) {
      console.error('Contact DB save failed:', err);
    }

    res.status(200).json({
      ok: true,
      emailed,
      deliveryMode,
      storedInServerDb,
      ...(id ? { id } : {}),
      ...(notificationError ? { error: notificationError } : {}),
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
