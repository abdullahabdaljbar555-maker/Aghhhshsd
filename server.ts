import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral cryptographically random fallback secret if CHALLENGE_SECRET is not injected via env
const CHALLENGE_SECRET =
  process.env.CHALLENGE_SECRET ||
  process.env.SESSION_SECRET ||
  crypto.randomBytes(32).toString('hex');

interface RateBucket {
  timestamps: number[];
}

interface SecurityEventItem {
  id: string;
  eventType: 'rate_limit_blocked' | 'spam_blocked' | 'csrf_blocked' | 'validation_blocked';
  severity: 'warning' | 'critical';
  action: string;
  summaryAr: string;
  summaryEn: string;
  createdAtIso: string;
}

const rateBuckets = new Map<string, RateBucket>();
const usedNonces = new Map<string, number>();
const serverSecurityEvents: SecurityEventItem[] = [];

let totalBlockedCount = 0;
let rateLimitBlockedCount = 0;
let spamBlockedCount = 0;

function recordServerEvent(
  eventType: SecurityEventItem['eventType'],
  severity: SecurityEventItem['severity'],
  action: string,
  summaryAr: string,
  summaryEn: string
) {
  totalBlockedCount += 1;
  if (eventType === 'rate_limit_blocked') rateLimitBlockedCount += 1;
  if (eventType === 'spam_blocked' || eventType === 'csrf_blocked') spamBlockedCount += 1;

  serverSecurityEvents.unshift({
    id: `srv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    eventType,
    severity,
    action,
    summaryAr,
    summaryEn,
    createdAtIso: new Date().toISOString(),
  });
  if (serverSecurityEvents.length > 60) {
    serverSecurityEvents.length = 60;
  }
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function hashValue(value: string): string {
  return crypto.createHmac('sha256', CHALLENGE_SECRET).update(value).digest('hex');
}

function pruneSlidingWindow(key: string, windowMs: number, limit: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key) || { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(now);
  rateBuckets.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

function pruneExpiredNonces() {
  const now = Date.now();
  for (const [nonce, exp] of usedNonces.entries()) {
    if (exp <= now) usedNonces.delete(nonce);
  }
}

function containsUnsafeMarkup(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes('<script') ||
    lower.includes('javascript:') ||
    /on(error|load|click|mouseover)\s*=/i.test(text)
  );
}

function verifyOriginMiddleware(req: Request, res: Response, next: NextFunction) {
  const customHeader = req.get('x-almasar-request');
  if (req.method === 'POST' && customHeader !== '1') {
    recordServerEvent(
      'csrf_blocked',
      'critical',
      req.path,
      'حظر طلب POST يفتقد ترويسة التحقق الأمنية (حماية CSRF)',
      'Blocked POST request missing security verification header (CSRF guard)'
    );
    res.status(403).json({
      ok: false,
      code: 'CSRF_HEADER_REQUIRED',
      messageAr: 'طلب غير مصرح به.',
      messageEn: 'Unauthorized request origin.',
    });
    return;
  }

  const origin = req.get('origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const requestHost = req.get('host') || '';
      const appUrl = process.env.APP_URL ? new URL(process.env.APP_URL).host : '';
      const allowedHosts = new Set([requestHost, appUrl, `localhost:${PORT}`, `127.0.0.1:${PORT}`].filter(Boolean));
      if (!allowedHosts.has(originHost)) {
        recordServerEvent(
          'csrf_blocked',
          'critical',
          req.path,
          'رفض طلب قادم من مصدر خارجي غير موثوق',
          'Rejected cross-origin request from untrusted origin'
        );
        res.status(403).json({
          ok: false,
          code: 'ORIGIN_MISMATCH',
          messageAr: 'مصدر الطلب غير مصرح به.',
          messageEn: 'Origin not allowed.',
        });
        return;
      }
    } catch {
      res.status(400).json({ ok: false, code: 'INVALID_ORIGIN' });
      return;
    }
  }

  next();
}

function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  // Preserve popup communication required for Firebase signInWithPopup
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com",
      "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
  );
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '32kb' }));

  // Handle malformed JSON payloads gracefully
  app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError) {
      res.status(400).json({ ok: false, code: 'INVALID_JSON' });
      return;
    }
    next(err);
  });

  // 1. Issue anti-spam challenge token
  app.get('/api/security/challenge', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rate = pruneSlidingWindow(`challenge:${ip}`, 10 * 60 * 1000, 45);
    if (!rate.allowed) {
      recordServerEvent(
        'rate_limit_blocked',
        'warning',
        'challenge',
        'تجاوز الحد المسموح لطلبات التحقق الأمني',
        'Exceeded security challenge request rate limit'
      );
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        retryAfterSec: rate.retryAfterSec,
      });
      return;
    }

    const a = crypto.randomInt(2, 10);
    const b = crypto.randomInt(1, 9);
    const nonce = crypto.randomBytes(12).toString('hex');
    const exp = Date.now() + 15 * 60 * 1000;
    const payload = Buffer.from(
      JSON.stringify({
        nonce,
        ansHash: hashValue(`${nonce}:${a + b}`),
        exp,
        issuedAt: Date.now(),
      })
    ).toString('base64url');
    const sig = hashValue(payload);

    res.json({
      ok: true,
      token: `${payload}.${sig}`,
      a,
      b,
      questionAr: `للتحقق الأمني: ما ناتج ${a} + ${b} ؟`,
      questionEn: `Security Check: What is ${a} + ${b}?`,
    });
  });

  // 2. Verify submission (Rate Limiting + Anti-Spam + Payload Validation)
  app.post('/api/security/verify-submission', verifyOriginMiddleware, (req: Request, res: Response) => {
    pruneExpiredNonces();
    const ip = getClientIp(req);
    const body = (req.body || {}) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : '';

    if (!['booking', 'contact', 'track'].includes(action)) {
      res.status(400).json({ ok: false, code: 'INVALID_ACTION' });
      return;
    }

    // Per-action sliding window rate limit
    const limit = action === 'track' ? 20 : 10;
    const windowCheck = pruneSlidingWindow(`${action}:${ip}`, 10 * 60 * 1000, limit);
    if (!windowCheck.allowed) {
      recordServerEvent(
        'rate_limit_blocked',
        'warning',
        action,
        `تم حظر تكرار مفرط في (${action}) لحماية الخدمة من الإغراق`,
        `Blocked excessive ${action} submissions from single source`
      );
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        retryAfterSec: windowCheck.retryAfterSec,
        messageAr: `يرجى الانتظار ${windowCheck.retryAfterSec} ثانية قبل إعادة المحاولة.`,
        messageEn: `Too many requests. Please wait ${windowCheck.retryAfterSec} seconds.`,
      });
      return;
    }

    // Honeypot check (automated bots often fill hidden 'website' trap field)
    if (typeof body.honeypot === 'string' && body.honeypot.trim().length > 0) {
      recordServerEvent(
        'spam_blocked',
        'critical',
        action,
        'رصد وحظر محاولة إرسال آلي عبر حقل الفخ الأمني',
        'Detected and blocked automated bot submission via honeypot trap'
      );
      res.status(403).json({
        ok: false,
        code: 'BOT_DETECTED',
        messageAr: 'تم رفض الطلب لأسباب أمنية.',
        messageEn: 'Submission rejected by security filter.',
      });
      return;
    }

    // Validate sanitized fields against dangerous script markup
    const fieldsToInspect = ['fullName', 'details', 'subject', 'message', 'originCountry', 'destination'];
    for (const field of fieldsToInspect) {
      const val = body[field];
      if (typeof val === 'string' && containsUnsafeMarkup(val)) {
        recordServerEvent(
          'validation_blocked',
          'critical',
          action,
          'حظر إدخال يحتوي على وسوم برمجية غير آمنة (حماية XSS)',
          'Blocked submission containing unsafe script markup (XSS filter)'
        );
        res.status(400).json({
          ok: false,
          code: 'UNSAFE_INPUT',
          messageAr: 'النص المدخل يحتوي على رموز غير مسموح بها.',
          messageEn: 'Input contains disallowed characters or script tags.',
        });
        return;
      }
    }

    // Verify signed math challenge for booking & contact submissions
    if (action === 'booking' || action === 'contact') {
      const token = typeof body.challengeToken === 'string' ? body.challengeToken : '';
      const answerRaw = typeof body.challengeAnswer === 'string' || typeof body.challengeAnswer === 'number'
        ? String(body.challengeAnswer).trim()
        : '';

      const parts = token.split('.');
      if (parts.length !== 2 || hashValue(parts[0]) !== parts[1]) {
        recordServerEvent(
          'spam_blocked',
          'warning',
          action,
          'فشل التحقق من رمز الأمان المرفق مع النموذج',
          'Invalid anti-spam challenge signature'
        );
        res.status(400).json({
          ok: false,
          code: 'INVALID_CHALLENGE',
          messageAr: 'انتهت صلاحية رمز التحقق الأمني، يرجى إعادة التحقق.',
          messageEn: 'Security verification expired. Please try again.',
        });
        return;
      }

      try {
        const decoded = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
          nonce: string;
          ansHash: string;
          exp: number;
        };

        if (Date.now() > decoded.exp) {
          res.status(400).json({
            ok: false,
            code: 'CHALLENGE_EXPIRED',
            messageAr: 'انتهت مهلة سؤال التحقق، تم تحديث سؤال جديد.',
            messageEn: 'Verification expired. Please answer the refreshed security check.',
          });
          return;
        }

        if (usedNonces.has(decoded.nonce)) {
          recordServerEvent(
            'spam_blocked',
            'warning',
            action,
            'منع إعادة استخدام رمز التحقق (حماية من التكرار الآلي)',
            'Prevented replay of single-use anti-spam token'
          );
          res.status(400).json({
            ok: false,
            code: 'CHALLENGE_REUSED',
            messageAr: 'تم استخدام رمز التحقق مسبقاً، يرجى التحديث والمحاولة مجدداً.',
            messageEn: 'Security token already used. Please refresh and retry.',
          });
          return;
        }

        if (!answerRaw || hashValue(`${decoded.nonce}:${answerRaw}`) !== decoded.ansHash) {
          res.status(400).json({
            ok: false,
            code: 'WRONG_CHALLENGE_ANSWER',
            messageAr: 'إجابة التحقق الحسابي غير صحيحة، يرجى التأكد.',
            messageEn: 'Incorrect security math verification answer.',
          });
          return;
        }

        usedNonces.set(decoded.nonce, decoded.exp);
      } catch {
        res.status(400).json({ ok: false, code: 'MALFORMED_CHALLENGE' });
        return;
      }
    }

    res.json({ ok: true, verifiedAt: new Date().toISOString() });
  });

  // 3. Honest Server Security Telemetry Status for Admin Security Center
  app.get('/api/security/status', (req: Request, res: Response) => {
    const authHeader = req.get('authorization') || '';
    if (!authHeader.startsWith('Bearer ') || authHeader.length < 24) {
      res.status(401).json({ ok: false, code: 'AUTH_REQUIRED' });
      return;
    }

    res.json({
      ok: true,
      controls: {
        securityHeadersEnabled: true,
        cspEnabled: true,
        rateLimitingEnabled: true,
        antiSpamChallengeEnabled: true,
        csrfOriginGuardEnabled: true,
        httpsRedirectNote: IS_PROD ? 'Managed by hosting reverse proxy' : 'Development HTTP localhost',
        mfaEnforcementNote: 'Requires Firebase Auth Multi-Factor enrollment on Google Workspace / Firebase Console',
        appCheckNote: 'Optional reCAPTCHA Enterprise / Firebase App Check can be bound in Firebase Console',
      },
      metrics: {
        totalBlockedCount,
        rateLimitBlockedCount,
        spamBlockedCount,
        activeRateBuckets: rateBuckets.size,
      },
      recentEvents: serverSecurityEvents.slice(0, 20),
    });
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
    app.get('*', (_req: Request, res: Response) => {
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
