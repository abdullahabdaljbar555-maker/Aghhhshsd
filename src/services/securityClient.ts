import { auth } from '../firebase';

export interface SecurityChallenge {
  token: string;
  questionAr: string;
  questionEn: string;
}

export interface ServerSecurityStatus {
  controls: {
    securityHeadersEnabled: boolean;
    cspEnabled: boolean;
    rateLimitingEnabled: boolean;
    antiSpamChallengeEnabled: boolean;
    csrfOriginGuardEnabled: boolean;
    httpsRedirectNote: string;
    mfaEnforcementNote: string;
    appCheckNote: string;
  };
  metrics: {
    totalBlockedCount: number;
    rateLimitBlockedCount: number;
    spamBlockedCount: number;
    activeRateBuckets: number;
  };
  recentEvents: {
    id: string;
    eventType: string;
    severity: 'warning' | 'critical';
    action: string;
    summaryAr: string;
    summaryEn: string;
    createdAtIso: string;
  }[];
}

export async function fetchSecurityChallenge(): Promise<SecurityChallenge | null> {
  try {
    const res = await fetch('/api/security/challenge', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok: boolean;
      token?: string;
      questionAr?: string;
      questionEn?: string;
    };
    if (!data.ok || !data.token) return null;
    return {
      token: data.token,
      questionAr: data.questionAr || '',
      questionEn: data.questionEn || '',
    };
  } catch {
    return null;
  }
}

export async function verifyServerSubmission(payload: {
  action: 'booking' | 'contact' | 'track';
  honeypot?: string;
  challengeToken?: string;
  challengeAnswer?: string;
  fullName?: string;
  details?: string;
  subject?: string;
  message?: string;
  originCountry?: string;
  destination?: string;
}): Promise<{ ok: boolean; code?: string; messageAr?: string; messageEn?: string }> {
  try {
    const res = await fetch('/api/security/verify-submission', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-AlMasar-Request': '1',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      ok: boolean;
      code?: string;
      messageAr?: string;
      messageEn?: string;
    };
    return data;
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      messageAr: 'تعذر التحقق الأمني عبر الخادم، يرجى المحاولة مرة أخرى.',
      messageEn: 'Security check could not reach server. Please retry.',
    };
  }
}

export async function fetchServerSecurityStatus(): Promise<ServerSecurityStatus | null> {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return null;
    const res = await fetch('/api/security/status', {
      method: 'GET',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok: boolean } & Partial<ServerSecurityStatus>;
    if (!data.ok || !data.controls || !data.metrics) return null;
    return {
      controls: data.controls,
      metrics: data.metrics,
      recentEvents: data.recentEvents || [],
    };
  } catch {
    return null;
  }
}
