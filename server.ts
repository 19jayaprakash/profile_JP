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

    try {
      const result = await dispatchContactNotification(validation.data);
      res.status(200).json(result);
    } catch (err) {
      console.error('Contact notification dispatch failed:', err);
      res.status(200).json({
        ok: true,
        emailed: false,
        deliveryMode: 'stored_only',
        error: 'Notification service unavailable; inquiry saved to Admin Inbox.',
      });
    }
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
