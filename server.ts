import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  handleAiChatRequest,
  handleAiSpeakRequest,
  handleAiTranscribeRequest,
} from './lib/aiAssistantServer';
import {
  SECURITY_HEADERS,
  buildSecurityStatusPayload,
  getClientIpFromHeaders,
  issueChallengeResponse,
  readHeader,
  validatePostOrigin,
  verifyAdminBearerToken,
  verifySubmissionPayload,
} from './lib/securityCore';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
  for (const [header, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(header, value);
  }
  next();
}

function verifyOriginMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'POST') {
    const check = validatePostOrigin(req.headers, req.path, PORT);
    if (!check.ok) {
      res.status(check.status).json({
        ok: false,
        code: check.code,
        messageAr: check.messageAr,
        messageEn: check.messageEn,
      });
      return;
    }
  }
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(securityHeadersMiddleware);
  // Allow larger payload strictly on /api/ai/transcribe while capping all other JSON routes to 32kb
  app.use('/api/ai/transcribe', express.json({ limit: '4mb' }));
  app.use(express.json({ limit: '32kb' }));

  app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError) {
      res.status(400).json({ ok: false, code: 'INVALID_JSON' });
      return;
    }
    next(err);
  });

  // 1. Issue anti-spam challenge token
  app.get('/api/security/challenge', (req: Request, res: Response) => {
    const ip = getClientIpFromHeaders(req.headers, req.ip || req.socket.remoteAddress);
    const result = issueChallengeResponse(ip);
    res.status(result.status).json(result.body);
  });

  // 2. Verify submission (Rate Limiting + Anti-Spam + Payload Validation)
  app.post('/api/security/verify-submission', verifyOriginMiddleware, (req: Request, res: Response) => {
    const ip = getClientIpFromHeaders(req.headers, req.ip || req.socket.remoteAddress);
    const body = (req.body || {}) as Record<string, unknown>;
    const result = verifySubmissionPayload(ip, body);
    res.status(result.status).json(result.body);
  });

  // 3. Cryptographically verified Admin Server Security Telemetry Status
  app.get('/api/security/status', async (req: Request, res: Response) => {
    const authHeader = readHeader(req.headers, 'authorization');
    const authResult = await verifyAdminBearerToken(authHeader);
    if (!authResult.ok) {
      res.status(authResult.status).json({ ok: false, code: authResult.code });
      return;
    }
    res.json(buildSecurityStatusPayload(IS_PROD));
  });

  // 4. Al Masar Intelligent Assistant API endpoints (chat, audio transcription, speech synthesis)
  app.post('/api/ai/chat', verifyOriginMiddleware, async (req: Request, res: Response) => {
    const ip = getClientIpFromHeaders(req.headers, req.ip || req.socket.remoteAddress);
    const result = await handleAiChatRequest(ip, (req.body || {}) as Record<string, unknown>);
    res.status(result.status).json(result.body);
  });

  app.post('/api/ai/transcribe', verifyOriginMiddleware, async (req: Request, res: Response) => {
    const ip = getClientIpFromHeaders(req.headers, req.ip || req.socket.remoteAddress);
    const result = await handleAiTranscribeRequest(ip, (req.body || {}) as Record<string, unknown>);
    res.status(result.status).json(result.body);
  });

  app.post('/api/ai/speak', verifyOriginMiddleware, async (req: Request, res: Response) => {
    const ip = getClientIpFromHeaders(req.headers, req.ip || req.socket.remoteAddress);
    const result = await handleAiSpeakRequest(ip, (req.body || {}) as Record<string, unknown>);
    res.status(result.status).json(result.body);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '1h', index: false }));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, code: 'NOT_FOUND' });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Al Masar Travel server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
