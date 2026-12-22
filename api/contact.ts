import type { IncomingMessage, ServerResponse } from 'http';
import { dispatchContactNotification, validateContactPayload } from '../server/contactMailer';

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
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

  try {
    const result = await dispatchContactNotification(validation.data);
    res.status(200).json(result);
  } catch (err) {
    console.error('Vercel contact handler error:', err);
    res.status(200).json({
      ok: true,
      emailed: false,
      deliveryMode: 'stored_only',
    });
  }
}
