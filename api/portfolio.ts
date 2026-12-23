import type { IncomingMessage, ServerResponse } from 'http';
import {
  deleteBlogPostItem,
  deleteContactInquiry,
  deleteExperienceItem,
  deleteProjectItem,
  getPortfolioSnapshot,
  HttpApiError,
  listContactInquiries,
  saveBlogPostItem,
  saveExperienceItem,
  saveProfileData,
  saveProjectItem,
  seedPortfolioDefaults,
  updateContactInquiry,
  verifyAdminAuthHeader,
} from '../server/portfolioStore';

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

function parseJsonBody(raw: unknown): Record<string, unknown> {
  let body = raw;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      throw new HttpApiError(400, 'Invalid JSON payload.');
    }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpApiError(400, 'Request body must be a JSON object.');
  }
  return body as Record<string, unknown>;
}

export async function handlePortfolioRequest(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  const url = new URL(req.url || '/', 'http://localhost');
  const method = (req.method || 'GET').toUpperCase();

  try {
    if (method === 'GET') {
      const resource = url.searchParams.get('resource') || 'snapshot';

      if (resource === 'messages') {
        await verifyAdminAuthHeader(req);
        const result = await listContactInquiries();
        res.status(200).json({ ok: true, ...result });
        return;
      }

      const includeDrafts = url.searchParams.get('includeDrafts') === '1';
      if (includeDrafts) {
        await verifyAdminAuthHeader(req);
      }

      const snapshot = await getPortfolioSnapshot(includeDrafts);
      res.status(200).json({ ok: true, ...snapshot });
      return;
    }

    if (method === 'POST') {
      const admin = await verifyAdminAuthHeader(req);
      const body = parseJsonBody(req.body);
      const action = typeof body.action === 'string' ? body.action : '';

      switch (action) {
        case 'seed': {
          const result = await seedPortfolioDefaults(admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'saveProfile': {
          const result = await saveProfileData(body.profile, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'saveProject': {
          const result = await saveProjectItem(body.project, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'saveExperience': {
          const result = await saveExperienceItem(body.experience, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'saveBlogPost': {
          const result = await saveBlogPostItem(body.post, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'updateMessageStatus': {
          const result = await updateContactInquiry(body.id, body.status, body.emailNotified);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        default:
          throw new HttpApiError(400, `Unsupported action "${action}".`);
      }
    }

    if (method === 'PATCH') {
      await verifyAdminAuthHeader(req);
      const body = parseJsonBody(req.body);
      const result = await updateContactInquiry(body.id, body.status, body.emailNotified);
      res.status(200).json({ ok: true, ...result });
      return;
    }

    if (method === 'DELETE') {
      const admin = await verifyAdminAuthHeader(req);
      const resource = url.searchParams.get('resource') || '';
      const id = url.searchParams.get('id') || '';

      if (!resource || !id) {
        throw new HttpApiError(400, 'Both "resource" and "id" query parameters are required.');
      }

      switch (resource) {
        case 'project': {
          const result = await deleteProjectItem(id, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'experience': {
          const result = await deleteExperienceItem(id, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'post': {
          const result = await deleteBlogPostItem(id, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'message': {
          const result = await deleteContactInquiry(id);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        default:
          throw new HttpApiError(400, `Unsupported delete resource "${resource}".`);
      }
    }

    res.status(405).json({ ok: false, error: 'Method not allowed.' });
  } catch (err) {
    const status = err instanceof HttpApiError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Database request failed.';
    if (status >= 500) {
      console.error('Portfolio API error:', err);
    }
    res.status(status).json({ ok: false, error: message });
  }
}

export default handlePortfolioRequest;
