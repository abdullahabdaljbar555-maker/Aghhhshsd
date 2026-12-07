import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  SECURITY_HEADERS,
  buildSecurityStatusPayload,
  getClientIpFromHeaders,
  issueChallengeResponse,
  readHeader,
  validatePostOrigin,
  verifyAdminBearerToken,
  verifySubmissionPayload,
} from '../../lib/securityCore.js';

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

async function readJsonBody(req: ServerlessReq): Promise<Record<string, unknown> | null> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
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
    if (totalBytes > 32 * 1024) {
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
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    const actionParam = Array.isArray(req.query?.action)
      ? req.query?.action[0]
      : req.query?.action || (req.url || '').split('?')[0].split('/').pop() || '';

    const ip = getClientIpFromHeaders(req.headers, req.socket?.remoteAddress);

    if (req.method === 'GET' && actionParam === 'challenge') {
      const result = issueChallengeResponse(ip);
      sendJson(res, result.status, result.body);
      return;
    }

    if (req.method === 'POST' && actionParam === 'verify-submission') {
      const originCheck = validatePostOrigin(req.headers, '/api/security/verify-submission');
      if (!originCheck.ok) {
        sendJson(res, originCheck.status, {
          ok: false,
          code: originCheck.code,
          messageAr: originCheck.messageAr,
          messageEn: originCheck.messageEn,
        });
        return;
      }

      try {
        const parsedBody = await readJsonBody(req);
        if (!parsedBody) {
          sendJson(res, 400, { ok: false, code: 'INVALID_JSON' });
          return;
        }
        const result = verifySubmissionPayload(ip, parsedBody);
        sendJson(res, result.status, result.body);
        return;
      } catch (err) {
        if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
          sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE' });
          return;
        }
        sendJson(res, 400, { ok: false, code: 'INVALID_REQUEST' });
        return;
      }
    }

    if (req.method === 'GET' && actionParam === 'status') {
      const authHeader = readHeader(req.headers, 'authorization');
      const authResult = await verifyAdminBearerToken(authHeader);
      if (!authResult.ok) {
        sendJson(res, authResult.status, { ok: false, code: authResult.code });
        return;
      }
      sendJson(res, 200, buildSecurityStatusPayload(true));
      return;
    }

    sendJson(res, 404, { ok: false, code: 'NOT_FOUND' });
  } catch (err) {
    console.error('[AlMasar Security Serverless Error]', err instanceof Error ? err.message : String(err));
    sendJson(res, 500, { ok: false, code: 'INTERNAL_SERVER_ERROR' });
  }
}
