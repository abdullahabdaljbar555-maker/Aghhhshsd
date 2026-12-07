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
  messageAr?: string;
  messageEn?: string;
}

export interface AiTranscribeResponse {
  ok: boolean;
  transcript?: string;
  code?: string;
  messageAr?: string;
  messageEn?: string;
}

export interface AiSpeakResponse {
  ok: boolean;
  mimeType?: string;
  audioBase64?: string;
  code?: string;
  messageAr?: string;
  messageEn?: string;
}

export async function sendAiChatMessage(payload: {
  message: string;
  lang: Language;
  history: ClientChatTurn[];
  bookingDraft?: AiBookingDraft;
}): Promise<AiChatResponse> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      code: 'OFFLINE',
      messageAr: 'يبدو أن اتصالك بالإنترنت غير متصل حالياً. يرجى التحقق من الشبكة والمحاولة مجدداً.',
      messageEn: 'You appear to be offline. Please check your internet connection and retry.',
    };
  }

  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-AlMasar-Request': '1',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as AiChatResponse;
    return data;
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      messageAr: 'تعذر الاتصال بخادم المساعد الذكي حالياً. يمكنك إعادة المحاولة أو التواصل عبر الواتساب.',
      messageEn: 'Unable to reach AI Assistant server right now. Please retry or contact us on WhatsApp.',
    };
  }
}

export async function transcribeVoiceMessage(payload: {
  audioBase64: string;
  mimeType: string;
}): Promise<AiTranscribeResponse> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      code: 'OFFLINE',
      messageAr: 'الاتصال بالإنترنت مقطوع، يرجى المحاولة عند عودة الشبكة.',
      messageEn: 'Internet connection is offline.',
    };
  }

  try {
    const res = await fetch('/api/ai/transcribe', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-AlMasar-Request': '1',
      },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as AiTranscribeResponse;
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      messageAr: 'تعذر إرسال التسجيل الصوتي للتحليل. يمكنك كتابة رسالتك نصياً.',
      messageEn: 'Could not upload voice recording. Please type your inquiry.',
    };
  }
}

export async function fetchAiSpeechAudio(payload: {
  text: string;
  voice?: TtsVoiceName;
}): Promise<AiSpeakResponse> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      code: 'OFFLINE',
      messageAr: 'الاتصال بالإنترنت غير متاح لتشغيل الصوت.',
      messageEn: 'Internet connection is required for voice playback.',
    };
  }

  try {
    const res = await fetch('/api/ai/speak', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-AlMasar-Request': '1',
      },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as AiSpeakResponse;
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      messageAr: 'تعذر توليد الصوت حالياً.',
      messageEn: 'Could not synthesize voice playback right now.',
    };
  }
}
