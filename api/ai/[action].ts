import type { IncomingMessage, ServerResponse } from 'node:http';
import dotenv from 'dotenv';
import {
  getAiHealthStatus,
  handleAiChatRequest,
  handleAiSpeakRequest,
  handleAiTranscribeRequest,
} from '../../lib/aiAssistantServer.js';
import {
  SECURITY_HEADERS,
  getClientIpFromHeaders,
  validatePostOrigin,
} from '../../lib/securityCore.js';

dotenv.config({ quiet: true });

interface ServerlessReq extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ServerlessRes extends ServerResponse {
  status?: (code: number) => ServerlessRes;
  json?: (payload: unknown) => void;
}

function applyHeaders(res: ServerlessRes) {
  for (const [key, val] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, val);
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
}

function sendJson(res: ServerlessRes, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function') {
    const nextRes = res.status(statusCode);
    if (typeof nextRes.json === 'function') {
      nextRes.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

async function readJsonBody(
  req: ServerlessReq,
  maxBytes: number
): Promise<Record<string, unknown> | null> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  applyHeaders(res);

  try {
    const actionParam = Array.isArray(req.query?.action)
      ? req.query?.action[0]
      : req.query?.action || (req.url || '').split('?')[0].split('/').pop() || '';

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method === 'GET' && actionParam === 'health') {
      const health = await getAiHealthStatus('vercel');
      sendJson(res, health.status, health.body);
      return;
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED' });
      return;
    }

    const originCheck = validatePostOrigin(req.headers, `/api/ai/${actionParam}`);
    if (!originCheck.ok) {
      sendJson(res, originCheck.status, {
        ok: false,
        code: originCheck.code,
        messageAr: originCheck.messageAr,
        messageEn: originCheck.messageEn,
      });
      return;
    }

    const ip = getClientIpFromHeaders(req.headers, req.socket?.remoteAddress);
    const maxBodyBytes = actionParam === 'transcribe' ? 3_800_000 : 36_000;

    const body = await readJsonBody(req, maxBodyBytes);
    if (!body) {
      sendJson(res, 400, { ok: false, code: 'INVALID_JSON' });
      return;
    }

    if (actionParam === 'chat') {
      const result = await handleAiChatRequest(ip, body);
      sendJson(res, result.status, result.body);
      return;
    }
    if (actionParam === 'transcribe') {
      const result = await handleAiTranscribeRequest(ip, body);
      sendJson(res, result.status, result.body);
      return;
    }
    if (actionParam === 'speak') {
      const result = await handleAiSpeakRequest(ip, body);
      sendJson(res, result.status, result.body);
      return;
    }

    sendJson(res, 404, { ok: false, code: 'NOT_FOUND' });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE' });
      return;
    }
    console.error('[AlMasar AI Serverless Error]', err instanceof Error ? err.message : String(err));
    sendJson(res, 500, {
      ok: false,
      code: 'INTERNAL_SERVER_ERROR',
      messageAr: 'حدث خطأ داخلي في خادم المساعد الذكي. يرجى إعادة المحاولة.',
      messageEn: 'Internal AI server error. Please try again.',
    });
  }
}
