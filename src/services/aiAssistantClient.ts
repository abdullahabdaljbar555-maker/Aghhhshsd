import type {
  AiBookingDraft,
  AiVerifiedCard,
  Language,
  TtsVoiceName,
} from '../types';

export interface ClientChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AiChatResponse {
  ok: boolean;
  reply?: string;
  outOfScope?: boolean;
  blockedReason?: 'xss' | 'injection' | 'off_topic';
  cards?: AiVerifiedCard[];
  recommendedAction?: 'none' | 'open_booking' | 'open_contact' | 'open_track' | 'collect_booking_info';
  bookingDraft?: AiBookingDraft;
  quickReplies?: string[];
  code?: string;
  upstreamStatus?: number;
  messageAr?: string;
  messageEn?: string;
}

export interface AiTranscribeResponse {
  ok: boolean;
  transcript?: string;
  code?: string;
  upstreamStatus?: number;
  messageAr?: string;
  messageEn?: string;
}

export interface AiSpeakResponse {
  ok: boolean;
  mimeType?: string;
  audioBase64?: string;
  code?: string;
  upstreamStatus?: number;
  messageAr?: string;
  messageEn?: string;
}

interface BaseAiErrorShape {
  ok: boolean;
  code?: string;
  upstreamStatus?: number;
  messageAr?: string;
  messageEn?: string;
}

async function postAiJson<T extends BaseAiErrorShape>(
  endpoint: string,
  payload: unknown,
  networkFallbackAr: string,
  networkFallbackEn: string
): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      code: 'OFFLINE',
      messageAr: 'يبدو أن اتصالك بالإنترنت غير متصل حالياً. يرجى التحقق من الشبكة والمحاولة مجدداً.',
      messageEn: 'You appear to be offline. Please check your internet connection and retry.',
    } as T;
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-AlMasar-Request': '1',
      },
      body: JSON.stringify(payload),
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const rawBody = await res.text();

    let parsed: T | null = null;
    if (rawBody.trim().startsWith('{') || contentType.includes('application/json')) {
      try {
        parsed = JSON.parse(rawBody) as T;
      } catch {
        parsed = null;
      }
    }

    if (parsed && typeof parsed === 'object' && 'ok' in parsed) {
      if (!parsed.ok) {
        console.error('[AlMasar AI Client]', endpoint, {
          httpStatus: res.status,
          code: parsed.code,
          upstreamStatus: parsed.upstreamStatus,
        });
      }
      return parsed;
    }

    // Non-JSON server/proxy response (e.g. Vercel 500 FUNCTION_INVOCATION_FAILED, 404, or auth redirect HTML)
    const snippet = rawBody.slice(0, 180).replace(/\s+/g, ' ').trim();
    console.error('[AlMasar AI Client Non-JSON Response]', endpoint, {
      httpStatus: res.status,
      contentType,
      redirected: res.redirected,
      snippet,
    });

    const isHtmlRedirect =
      contentType.includes('text/html') &&
      (rawBody.includes('__cookie_check') || rawBody.includes('Starting Server') || res.redirected);

    if (isHtmlRedirect) {
      return {
        ok: false,
        code: `PROXY_HTML_HTTP_${res.status}`,
        messageAr:
          'انتهت جلسة المعاينة أو الخادم قيد الإقلاع حالياً (استجابة HTML من الوسيط). يرجى تحديث الصفحة ثم إعادة المحاولة.',
        messageEn:
          'Preview session check or server warmup intercepted the API request. Please refresh the page and retry.',
      } as T;
    }

    return {
      ok: false,
      code: `HTTP_${res.status}`,
      messageAr: `أعاد خادم المساعد استجابة غير متوقعة (HTTP ${res.status}). يرجى المحاولة لاحقاً أو التواصل عبر الواتساب.`,
      messageEn: `Assistant endpoint returned an unexpected non-JSON response (HTTP ${res.status}). Please retry or contact us via WhatsApp.`,
    } as T;
  } catch (err) {
    console.error('[AlMasar AI Client Network Error]', endpoint, err);
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      messageAr: networkFallbackAr,
      messageEn: networkFallbackEn,
    } as T;
  }
}

export async function sendAiChatMessage(payload: {
  message: string;
  lang: Language;
  history: ClientChatTurn[];
  bookingDraft?: AiBookingDraft;
}): Promise<AiChatResponse> {
  return postAiJson<AiChatResponse>(
    '/api/ai/chat',
    payload,
    'تعذر الوصول إلى خادم المساعد الذكي عبر الشبكة حالياً. يمكنك إعادة المحاولة أو التواصل عبر الواتساب.',
    'Unable to reach AI Assistant server over the network right now. Please retry or contact us on WhatsApp.'
  );
}

export async function transcribeVoiceMessage(payload: {
  audioBase64: string;
  mimeType: string;
}): Promise<AiTranscribeResponse> {
  return postAiJson<AiTranscribeResponse>(
    '/api/ai/transcribe',
    payload,
    'تعذر إرسال التسجيل الصوتي للتحليل. يمكنك كتابة رسالتك نصياً.',
    'Could not upload voice recording. Please type your inquiry.'
  );
}

export async function fetchAiSpeechAudio(payload: {
  text: string;
  voice?: TtsVoiceName;
}): Promise<AiSpeakResponse> {
  return postAiJson<AiSpeakResponse>(
    '/api/ai/speak',
    payload,
    'تعذر توليد الصوت حالياً.',
    'Could not synthesize voice playback right now.'
  );
}
