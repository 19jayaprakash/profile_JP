import type { IncomingMessage, ServerResponse } from 'http';
import { dispatchContactNotification, validateContactPayload } from '../server/contactMailer';
import { saveContactInquiry } from '../server/portfolioStore';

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

  let emailed = false;
  let deliveryMode: 'smtp' | 'resend' | 'stored_only' = 'stored_only';

  try {
    const result = await dispatchContactNotification(validation.data);
    emailed = Boolean(result.emailed);
    deliveryMode = result.deliveryMode;
  } catch (err) {
    console.error('Vercel contact email error:', err);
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
    console.error('Vercel contact DB save error:', err);
  }

  res.status(200).json({
    ok: true,
    emailed,
    deliveryMode,
    storedInServerDb,
    ...(id ? { id } : {}),
  });
}
