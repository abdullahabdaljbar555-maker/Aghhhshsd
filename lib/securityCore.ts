import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface SecurityEventItem {
  id: string;
  eventType: 'rate_limit_blocked' | 'spam_blocked' | 'csrf_blocked' | 'validation_blocked';
  severity: 'warning' | 'critical';
  action: string;
  summaryAr: string;
  summaryEn: string;
  createdAtIso: string;
}

export interface HeaderMap {
  [key: string]: string | string[] | undefined;
}

interface RateBucket {
  timestamps: number[];
}

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

// Read non-secret Firebase project/database identifiers from firebase-applet-config.json if present
function loadFirebaseIdentifiers(): { projectId: string; databaseId: string } {
  const envProject = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '';
  const envDb = process.env.FIREBASE_DATABASE_ID || '(default)';
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
        projectId?: string;
        firestoreDatabaseId?: string;
      };
      return {
        projectId: envProject || parsed.projectId || '',
        databaseId: parsed.firestoreDatabaseId || envDb || '(default)',
      };
    }
  } catch {
    // Fallback to env-provided project ID
  }
  return { projectId: envProject, databaseId: envDb };
}

const BOOTSTRAP_OWNER_EMAIL = 'abdullahabdaljbar555@gmail.com';
const FIREBASE_IDS = loadFirebaseIdentifiers();

// Ephemeral cryptographically random fallback secret per runtime instance if CHALLENGE_SECRET is unset
const EPHEMERAL_RUNTIME_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.CHALLENGE_SECRET || process.env.SESSION_SECRET || EPHEMERAL_RUNTIME_SECRET;
}

const rateBuckets = new Map<string, RateBucket>();
const usedNonces = new Map<string, number>();
const serverSecurityEvents: SecurityEventItem[] = [];

let totalBlockedCount = 0;
let rateLimitBlockedCount = 0;
let spamBlockedCount = 0;
let certCache: CertCache = { certs: {}, expiresAt: 0 };

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
  'X-Frame-Options': 'SAMEORIGIN',
  // Preserve popup communication required for Firebase signInWithPopup
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob:",
    "connect-src 'self' https://*.googleapis.com https://fonts.gstatic.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com",
    "worker-src 'self' blob:",
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};

export function readHeader(headers: HeaderMap, name: string): string {
  const lower = name.toLowerCase();
  const val = headers[lower] ?? headers[name];
  if (Array.isArray(val)) return String(val[0] || '');
  return typeof val === 'string' ? val : '';
}

export function getClientIpFromHeaders(headers: HeaderMap, fallbackIp?: string): string {
  const forwarded = readHeader(headers, 'x-forwarded-for');
  if (forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = readHeader(headers, 'x-real-ip');
  if (realIp.trim()) {
    return realIp.trim();
  }
  return fallbackIp || 'unknown';
}

export function recordServerEvent(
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

function hashValue(value: string): string {
  return crypto.createHmac('sha256', getSigningSecret()).update(value).digest('hex');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

export function pruneSlidingWindow(
  key: string,
  windowMs: number,
  limit: number
): { allowed: boolean; retryAfterSec: number } {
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

export function containsUnsafeMarkup(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes('<script') ||
    lower.includes('javascript:') ||
    lower.includes('<iframe') ||
    lower.includes('data:text/html') ||
    /on(error|load|click|mouseover|focus|mouseenter)\s*=/i.test(text)
  );
}

export function validatePostOrigin(
  headers: HeaderMap,
  actionPath: string,
  port: number = Number(process.env.PORT || 3000)
): { ok: true } | { ok: false; status: number; code: string; messageAr?: string; messageEn?: string } {
  const customHeader = readHeader(headers, 'x-almasar-request');
  if (customHeader !== '1') {
    recordServerEvent(
      'csrf_blocked',
      'critical',
      actionPath,
      'حظر طلب POST يفتقد ترويسة التحقق الأمنية (حماية CSRF)',
      'Blocked POST request missing security verification header (CSRF guard)'
    );
    return {
      ok: false,
      status: 403,
      code: 'CSRF_HEADER_REQUIRED',
      messageAr: 'طلب غير مصرح به.',
      messageEn: 'Unauthorized request origin.',
    };
  }

  const origin = readHeader(headers, 'origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const originHostname = new URL(origin).hostname.toLowerCase();
      const requestHost = readHeader(headers, 'host').toLowerCase();
      const forwardedHost = readHeader(headers, 'x-forwarded-host').split(',')[0].trim().toLowerCase();
      const appUrlHost = process.env.APP_URL ? new URL(process.env.APP_URL).host.toLowerCase() : '';
      const vercelHost = (process.env.VERCEL_URL || '').toLowerCase();
      const vercelProdHost = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').toLowerCase();

      const allowedHosts = new Set(
        [
          requestHost,
          forwardedHost,
          appUrlHost,
          vercelHost,
          vercelProdHost,
          'masar-travel.vercel.app',
          'sar-travel.vercel.app',
          `localhost:${port}`,
          `127.0.0.1:${port}`,
          'localhost:3000',
          '127.0.0.1:3000',
        ].filter(Boolean)
      );

      const isTrustedHostingDomain =
        originHostname.endsWith('.vercel.app') ||
        originHostname.endsWith('.run.app') ||
        originHostname === 'localhost' ||
        originHostname === '127.0.0.1';

      if (!allowedHosts.has(originHost) && !isTrustedHostingDomain) {
        recordServerEvent(
          'csrf_blocked',
          'critical',
          actionPath,
          'رفض طلب قادم من مصدر خارجي غير موثوق',
          'Rejected cross-origin request from untrusted origin'
        );
        return {
          ok: false,
          status: 403,
          code: 'ORIGIN_MISMATCH',
          messageAr: 'مصدر الطلب غير مصرح به.',
          messageEn: 'Origin not allowed.',
        };
      }
    } catch {
      return { ok: false, status: 400, code: 'INVALID_ORIGIN' };
    }
  }

  return { ok: true };
}

export function issueChallengeResponse(ip: string): { status: number; body: Record<string, unknown> } {
  const rate = pruneSlidingWindow(`challenge:${ip}`, 10 * 60 * 1000, 45);
  if (!rate.allowed) {
    recordServerEvent(
      'rate_limit_blocked',
      'warning',
      'challenge',
      'تجاوز الحد المسموح لطلبات التحقق الأمني',
      'Exceeded security challenge request rate limit'
    );
    return {
      status: 429,
      body: {
        ok: false,
        code: 'RATE_LIMITED',
        retryAfterSec: rate.retryAfterSec,
      },
    };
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

  return {
    status: 200,
    body: {
      ok: true,
      token: `${payload}.${sig}`,
      a,
      b,
      questionAr: `للتحقق الأمني: ما ناتج ${a} + ${b} ؟`,
      questionEn: `Security Check: What is ${a} + ${b}?`,
    },
  };
}

export function verifySubmissionPayload(
  ip: string,
  body: Record<string, unknown>
): { status: number; body: Record<string, unknown> } {
  pruneExpiredNonces();
  const action = typeof body.action === 'string' ? body.action : '';

  if (!['booking', 'contact', 'track'].includes(action)) {
    return { status: 400, body: { ok: false, code: 'INVALID_ACTION' } };
  }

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
    return {
      status: 429,
      body: {
        ok: false,
        code: 'RATE_LIMITED',
        retryAfterSec: windowCheck.retryAfterSec,
        messageAr: `يرجى الانتظار ${windowCheck.retryAfterSec} ثانية قبل إعادة المحاولة.`,
        messageEn: `Too many requests. Please wait ${windowCheck.retryAfterSec} seconds.`,
      },
    };
  }

  if (typeof body.honeypot === 'string' && body.honeypot.trim().length > 0) {
    recordServerEvent(
      'spam_blocked',
      'critical',
      action,
      'رصد وحظر محاولة إرسال آلي عبر حقل الفخ الأمني',
      'Detected and blocked automated bot submission via honeypot trap'
    );
    return {
      status: 403,
      body: {
        ok: false,
        code: 'BOT_DETECTED',
        messageAr: 'تم رفض الطلب لأسباب أمنية.',
        messageEn: 'Submission rejected by security filter.',
      },
    };
  }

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
      return {
        status: 400,
        body: {
          ok: false,
          code: 'UNSAFE_INPUT',
          messageAr: 'النص المدخل يحتوي على رموز غير مسموح بها.',
          messageEn: 'Input contains disallowed characters or script tags.',
        },
      };
    }
  }

  if (action === 'booking' || action === 'contact') {
    const token = typeof body.challengeToken === 'string' ? body.challengeToken : '';
    const answerRaw =
      typeof body.challengeAnswer === 'string' || typeof body.challengeAnswer === 'number'
        ? String(body.challengeAnswer).trim()
        : '';

    const parts = token.split('.');
    if (parts.length !== 2 || !timingSafeHexEqual(hashValue(parts[0]), parts[1])) {
      recordServerEvent(
        'spam_blocked',
        'warning',
        action,
        'فشل التحقق من رمز الأمان المرفق مع النموذج',
        'Invalid anti-spam challenge signature'
      );
      return {
        status: 400,
        body: {
          ok: false,
          code: 'INVALID_CHALLENGE',
          messageAr: 'انتهت صلاحية رمز التحقق الأمني، يرجى إعادة التحقق.',
          messageEn: 'Security verification expired. Please try again.',
        },
      };
    }

    try {
      const decoded = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
        nonce: string;
        ansHash: string;
        exp: number;
      };

      if (Date.now() > decoded.exp) {
        return {
          status: 400,
          body: {
            ok: false,
            code: 'CHALLENGE_EXPIRED',
            messageAr: 'انتهت مهلة سؤال التحقق، تم تحديث سؤال جديد.',
            messageEn: 'Verification expired. Please answer the refreshed security check.',
          },
        };
      }

      if (usedNonces.has(decoded.nonce)) {
        recordServerEvent(
          'spam_blocked',
          'warning',
          action,
          'منع إعادة استخدام رمز التحقق (حماية من التكرار الآلي)',
          'Prevented replay of single-use anti-spam token'
        );
        return {
          status: 400,
          body: {
            ok: false,
            code: 'CHALLENGE_REUSED',
            messageAr: 'تم استخدام رمز التحقق مسبقاً، يرجى التحديث والمحاولة مجدداً.',
            messageEn: 'Security token already used. Please refresh and retry.',
          },
        };
      }

      if (!answerRaw || !timingSafeHexEqual(hashValue(`${decoded.nonce}:${answerRaw}`), decoded.ansHash)) {
        return {
          status: 400,
          body: {
            ok: false,
            code: 'WRONG_CHALLENGE_ANSWER',
            messageAr: 'إجابة التحقق الحسابي غير صحيحة، يرجى التأكد.',
            messageEn: 'Incorrect security math verification answer.',
          },
        };
      }

      usedNonces.set(decoded.nonce, decoded.exp);
    } catch {
      return { status: 400, body: { ok: false, code: 'MALFORMED_CHALLENGE' } };
    }
  }

  return { status: 200, body: { ok: true, verifiedAt: new Date().toISOString() } };
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('CERT_FETCH_FAILED');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 300_000;
  certCache = {
    certs,
    expiresAt: Date.now() + Math.min(maxAgeMs, 3_600_000),
  };
  return certs;
}

interface FirebaseJwtPayload {
  aud?: string;
  iss?: string;
  sub?: string;
  exp?: number;
  iat?: number;
  auth_time?: number;
  email?: string;
  email_verified?: boolean;
}

export async function verifyAdminBearerToken(
  authHeader: string
): Promise<{ ok: true; uid: string; email: string } | { ok: false; status: number; code: string }> {
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, code: 'AUTH_REQUIRED' };
  }
  const idToken = authHeader.slice(7).trim();
  const segments = idToken.split('.');
  if (segments.length !== 3 || !FIREBASE_IDS.projectId) {
    return { ok: false, status: 401, code: 'INVALID_TOKEN' };
  }

  try {
    const header = JSON.parse(Buffer.from(segments[0], 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf8')) as FirebaseJwtPayload;

    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
      return { ok: false, status: 401, code: 'INVALID_TOKEN_HEADER' };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIssuer = `https://securetoken.google.com/${FIREBASE_IDS.projectId}`;
    if (
      payload.aud !== FIREBASE_IDS.projectId ||
      payload.iss !== expectedIssuer ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      payload.sub.length > 128 ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300 ||
      payload.email_verified !== true
    ) {
      return { ok: false, status: 401, code: 'TOKEN_CLAIMS_REJECTED' };
    }

    const certs = await fetchGooglePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) {
      return { ok: false, status: 401, code: 'UNKNOWN_SIGNING_KEY' };
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${segments[0]}.${segments[1]}`);
    const signatureBuf = Buffer.from(segments[2], 'base64url');
    const isSigValid = verifier.verify(certPem, signatureBuf);
    if (!isSigValid) {
      return { ok: false, status: 401, code: 'INVALID_SIGNATURE' };
    }

    const email = (payload.email || '').toLowerCase();
    if (email === BOOTSTRAP_OWNER_EMAIL) {
      return { ok: true, uid: payload.sub, email };
    }

    // Verify secondary admin membership in Firestore using the verified user's own Bearer token
    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_IDS.projectId
    )}/databases/${encodeURIComponent(FIREBASE_IDS.databaseId)}/documents/admins/${encodeURIComponent(
      payload.sub
    )}`;
    const adminCheckResp = await fetch(adminDocUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!adminCheckResp.ok) {
      return { ok: false, status: 403, code: 'ADMIN_ACCESS_REQUIRED' };
    }

    return { ok: true, uid: payload.sub, email };
  } catch {
    return { ok: false, status: 401, code: 'TOKEN_VERIFICATION_FAILED' };
  }
}

export function buildSecurityStatusPayload(isProd: boolean) {
  return {
    ok: true,
    controls: {
      securityHeadersEnabled: true,
      cspEnabled: true,
      rateLimitingEnabled: true,
      antiSpamChallengeEnabled: true,
      csrfOriginGuardEnabled: true,
      httpsRedirectNote: isProd ? 'Managed by hosting reverse proxy (TLS)' : 'Development HTTP localhost',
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
  };
}
