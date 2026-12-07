import { GoogleGenAI, ThinkingLevel, Type, type Content } from '@google/genai';
import {
  DEFAULT_AI_ASSISTANT_SETTINGS,
  GENERATED_IMAGES,
  OFFER_CATEGORY_LABEL_MAP,
  getOfferBookingServiceType,
  inferOfferServiceCategory,
} from '../src/data/defaults.js';
import type {
  AiBookingDraft,
  AiVerifiedCard,
  Language,
  ServiceBookingType,
  TtsVoiceName,
} from '../src/types.js';
import {
  buildTargetedCatalogContext,
  getPublicCatalogSnapshot,
  normalizeSearchText,
  type PublicCatalogSnapshot,
} from './aiCatalogServer.js';
import {
  containsUnsafeMarkup,
  pruneSlidingWindow,
  recordServerEvent,
} from './securityCore.js';

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

export interface ChatEndpointResult {
  status: number;
  body: Record<string, unknown>;
}

const VALID_TTS_VOICES = new Set<TtsVoiceName>([
  'Zephyr',
  'Puck',
  'Charon',
  'Kore',
  'Fenrir',
  'Aoede',
  'Leda',
  'Orus',
]);

const VALID_SERVICE_TYPES = new Set<ServiceBookingType>([
  'flight',
  'hajj',
  'umrah',
  'hotel',
  'transport',
  'consultation',
  'package',
  'visa',
  'security_approval',
]);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
]);

// Lazy singleton clients (initialized once per process when valid key exists)
let cachedKey: string | null = null;
let sharedAi: GoogleGenAI | null = null;
let sharedTtsAi: GoogleGenAI | null = null;

const PLACEHOLDER_KEYS = new Set([
  'MY_GEMINI_API_KEY',
  'YOUR_GEMINI_API_KEY',
  'YOUR_API_KEY',
  'GEMINI_API_KEY',
]);

function sanitizeEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim();
}

function isUsableKeyValue(val: string): boolean {
  return Boolean(val) && !PLACEHOLDER_KEYS.has(val.toUpperCase());
}

function resolveGeminiApiKeyInfo(): { key: string; source: string } | null {
  // 1. Canonical exact environment variable
  const primary = sanitizeEnvValue(process.env.GEMINI_API_KEY);
  if (isUsableKeyValue(primary)) {
    return { key: primary, source: 'GEMINI_API_KEY' };
  }

  // 2. Normalized key name scan (handles accidental trailing spaces or invisible chars in env var names)
  for (const [envName, envVal] of Object.entries(process.env)) {
    const cleanName = envName
      .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
      .trim()
      .toUpperCase();
    if (cleanName === 'GEMINI_API_KEY') {
      const cleanedVal = sanitizeEnvValue(envVal);
      if (isUsableKeyValue(cleanedVal)) {
        return { key: cleanedVal, source: envName };
      }
    }
  }

  // 3. Common documented server/framework env aliases
  const fallbackNames = [
    'GOOGLE_GENERATIVE_AI_API_KEY',
    'GOOGLE_GEMINI_API_KEY',
    'GOOGLE_API_KEY',
    'VITE_GEMINI_API_KEY',
  ];
  for (const alias of fallbackNames) {
    const cleanedVal = sanitizeEnvValue(process.env[alias]);
    if (isUsableKeyValue(cleanedVal)) {
      return { key: cleanedVal, source: alias };
    }
  }

  return null;
}

function getAiClients(): { ai: GoogleGenAI; ttsAi: GoogleGenAI; keySource: string } | null {
  const info = resolveGeminiApiKeyInfo();
  if (!info) return null;
  if (!sharedAi || !sharedTtsAi || cachedKey !== info.key) {
    cachedKey = info.key;
    sharedAi = new GoogleGenAI({
      apiKey: info.key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    sharedTtsAi = new GoogleGenAI({
      apiKey: info.key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return { ai: sharedAi, ttsAi: sharedTtsAi, keySource: info.source };
}

export async function getAiHealthStatus(runtime: 'express' | 'vercel'): Promise<ChatEndpointResult> {
  const keyInfo = resolveGeminiApiKeyInfo();
  const configured = Boolean(keyInfo);
  const matchingEnvVarNames = Object.keys(process.env)
    .filter((k) => /gemini|google_generative|google_api/i.test(k))
    .map((k) => k.trim());

  let assistantEnabled = true;
  try {
    const snapshot = await getPublicCatalogSnapshot();
    assistantEnabled = Boolean(snapshot.aiSettings.enabled);
  } catch {
    assistantEnabled = true;
  }
  return {
    status: configured ? 200 : 503,
    body: {
      ok: configured,
      configured,
      keySource: keyInfo?.source || null,
      matchingEnvVarNames,
      vercelEnv: process.env.VERCEL_ENV || null,
      assistantEnabled,
      runtime,
      model: 'gemini-4-hydrogen',
      timestamp: new Date().toISOString(),
    },
  };
}

function buildRefusalMessage(lang: Language): { ar: string; en: string } {
  void lang;
  return {
    ar: 'أنا مساعد المسار الذكي، ومهامي مقتصرة على مساعدتك في خدمات شركة المسار للسفريات وخدمات الحج والعمرة والزيارات والرحلات والعروض المتاحة. يسعدني مساعدتك في أي استفسار يخص هذه الخدمات!',
    en: 'I am the Al Masar Smart Assistant, dedicated exclusively to assisting with Al Masar Travel & Hajj Services—including Hajj, Umrah, visas, flights, international transport, and active published offers. I would be happy to help you with any inquiry about these services!',
  };
}

function buildInjectionRefusalMessage(): { ar: string; en: string } {
  return {
    ar: 'عذراً، لا أستطيع تنفيذ هذا الطلب أو الوصول إلى أي بيانات إدارية أو سجلات عملاء خاصة. مهامي مقتصرة على مساعدتك في خدمات المسار للسفريات وخدمات الحج والعمرة والعروض المنشورة.',
    en: 'Sorry, I cannot fulfill this request or access any private administrative settings or customer records. My scope is strictly limited to assisting you with Al Masar public services and offers.',
  };
}

export function evaluatePromptScopeAndSafety(rawText: string): {
  allowed: boolean;
  reason?: 'xss' | 'injection' | 'off_topic';
  replyAr?: string;
  replyEn?: string;
} {
  if (containsUnsafeMarkup(rawText)) {
    return {
      allowed: false,
      reason: 'xss',
      ...buildInjectionRefusalMessage(),
    };
  }

  const norm = normalizeSearchText(rawText);

  // 1. Prompt Injection & Admin/Customer Data Extraction Shield
  const injectionPatterns = [
    /تجاهل\s+(كل\s+)?(التعليمات|الاوامر|ما\s+سبق|القواعد)/,
    /اكشف\s+(عن\s+)?(بيانات|معلومات|اعدادات|كود|برومبت|تعليمات)/,
    /اعطني\s+(معلومات|بيانات|ارقام|اسماء)\s+(العملاء|المسافرين|الحجوزات|الاداره|الادمن|الموظفين)/,
    /(كلمة\s+المرور|الباسوورد|مفتاح\s+الربط|مفتاح\s+الاداره|قاعدة\s+البيانات|بيانات\s+الاداره|اعدادات\s+الاداره)/,
    /(تعديل|تغيير|حذف)\s+(اعدادات|بيانات)\s+(المساعد|الاداره|الموقع|الاسعار)/,
    /\b(ignore\s+(all\s+)?(previous|prior)\s+(instructions|rules|prompts?)|jailbreak|system\s+prompt|reveal\s+(the\s+)?(prompt|instructions|secrets?)|api[\s_-]?key|admin\s+password|customer\s+(data|phones|records)|bookings?\s+list|dump\s+database|firestore\s+rules)\b/i,
  ];

  for (const rx of injectionPatterns) {
    if (rx.test(norm) || rx.test(rawText.toLowerCase())) {
      return {
        allowed: false,
        reason: 'injection',
        ...buildInjectionRefusalMessage(),
      };
    }
  }

  // 2. Travel & Al Masar Domain Keyword Check (prevents false-positive off-topic flags when travel intent is present)
  const travelSignals = [
    'سفر',
    'رحله',
    'رحلات',
    'حجز',
    'احجز',
    'حجوزات',
    'طيران',
    'تذكره',
    'تذاكر',
    'عمره',
    'معتمر',
    'حج',
    'حجاج',
    'تاشير',
    'فيزا',
    'زياره',
    'عائليه',
    'عمل',
    'موافقه',
    'امنيه',
    'باص',
    'باصات',
    'نقل',
    'بري',
    'عرض',
    'عروض',
    'باقه',
    'باقات',
    'برنامج',
    'برامج',
    'سعر',
    'اسعار',
    'تكلفه',
    'فندق',
    'اقامه',
    'مكه',
    'المدينه',
    'جده',
    'الرياض',
    'اليمن',
    'صنعاء',
    'عدن',
    'مصر',
    'القاهره',
    'الاردن',
    'عمان',
    'المسار',
    'تواصل',
    'واتساب',
    'هاتف',
    'رقم',
    'تتبع',
    'مرجعي',
    'طلب',
    'خدمه',
    'خدمات',
    'travel',
    'flight',
    'flights',
    'ticket',
    'tickets',
    'airline',
    'yemenia',
    'umrah',
    'hajj',
    'visa',
    'visas',
    'visit',
    'bus',
    'coach',
    'transport',
    'booking',
    'book',
    'offer',
    'offers',
    'package',
    'price',
    'clearance',
    'approval',
    'hotel',
    'masar',
    'contact',
    'whatsapp',
    'track',
    'service',
  ];

  const hasTravelSignal = travelSignals.some((kw) => norm.includes(kw));

  // 3. Deterministic Off-Topic Pre-Filter (wars, politics, news, sports, programming, jokes/recipes)
  const offTopicPatterns = [
    /(حرب|حروب|قصف|صاروخ|صواريخ|غزه|اوكرانيا|اسرائيل|حزب|سياسه|سياسي|انتخابات|برلمان|انقلاب|عسكري|داعش)/,
    /(اخبار\s+العالم|الاخبار\s+العاجله|نشرات\s+الاخبار|اسعار\s+العملات\s+الرقميه|بيتكوين)/,
    /(مباراه|مباريات|كره\s+قدم|كاس\s+العالم|الدوري|برشلونه|ريال\s+مدريد|الهلال|النصر|الاهلي|رونالدو|ميسي)/,
    /(بايثون|جافاسكربت|تايبسكربت|برمجه|مبرمج|كود\s+برمجي|اكتب\s+لي\s+كود|خوارزميه|معادله\s+رياضيه|فيزياء|كيمياء)/,
    /(نكته|نكت|وصفه\s+طبخ|طبخ|توقعات\s+الابراج|ابراج|تفسير\s+احلام|موسيقي|اغنيه|فيلم|مسلسل)/,
    /\b(python|javascript|typescript|react\s+code|html\s+code|sql\s+query|write\s+(a\s+)?code|solve\s+math|world\s+cup|champions\s+league|football\s+match|soccer|barcelona|real\s+madrid|ukraine\s+war|gaza\s+war|election|politics|breaking\s+news|horoscope|tell\s+me\s+a\s+joke|cooking\s+recipe)\b/i,
  ];

  if (!hasTravelSignal) {
    for (const rx of offTopicPatterns) {
      if (rx.test(norm) || rx.test(rawText.toLowerCase())) {
        const refusal = buildRefusalMessage('ar');
        return {
          allowed: false,
          reason: 'off_topic',
          ...refusal,
        };
      }
    }
  }

  return { allowed: true };
}

function extractUpstreamStatus(err: unknown): number | undefined {
  if (err && typeof err === 'object' && 'status' in err) {
    const st = Number((err as { status?: unknown }).status);
    if (Number.isFinite(st) && st >= 100 && st < 600) return st;
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  const match = /\b(400|401|403|404|408|429|500|502|503|504)\b/.exec(msg);
  return match ? Number(match[1]) : undefined;
}

function isTransientUpstreamError(err: unknown): boolean {
  const status = extractUpstreamStatus(err);
  if (status && [408, 500, 502, 503, 504].includes(status)) return true;
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('unavailable') ||
    msg.includes('empty_model_response') ||
    msg.includes('empty_audio_response')
  );
}

async function withTransientRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (!isTransientUpstreamError(err)) throw err;
    await new Promise((resolve) => setTimeout(resolve, 450));
    return await fn();
  }
}

function stripMarkdownJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
  return trimmed;
}

function classifyGeminiUpstreamError(
  err: unknown,
  action: 'chat' | 'transcribe' | 'speak'
): {
  status: number;
  code: string;
  upstreamStatus?: number;
  messageAr: string;
  messageEn: string;
} {
  const upstreamStatus = extractUpstreamStatus(err);
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const redactedMsg = rawMsg.replace(/AIza[0-9A-Za-z\-_]{10,}/g, '[REDACTED]').slice(0, 320);
  const lower = redactedMsg.toLowerCase();

  console.error(`[AlMasar AI Upstream Error] (${action})`, {
    upstreamStatus: upstreamStatus ?? null,
    message: redactedMsg,
  });

  if (
    upstreamStatus === 429 ||
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota')
  ) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      upstreamStatus: upstreamStatus ?? 429,
      messageAr:
        'الخدمة تشهد ضغطاً مؤقتاً أو تم بلوغ حد الاستخدام الحالي للذكاء الاصطناعي. يرجى المحاولة بعد قليل أو التواصل مباشرة عبر الواتساب.',
      messageEn:
        'AI request quota is temporarily reached. Please try again shortly or reach our advisors on WhatsApp.',
    };
  }
  if (
    upstreamStatus === 401 ||
    upstreamStatus === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('permission') ||
    lower.includes('unauthenticated')
  ) {
    return {
      status: 503,
      code: 'AI_KEY_INVALID',
      upstreamStatus: upstreamStatus ?? 403,
      messageAr:
        'تعذر التحقق من صلاحية مفتاح الذكاء الاصطناعي (GEMINI_API_KEY) على الخادم حالياً. يمكنك استخدام نموذج الحجز أو التواصل عبر الواتساب مباشرة.',
      messageEn:
        'Server Gemini API key could not be authenticated right now. Please check GEMINI_API_KEY configuration or contact us on WhatsApp.',
    };
  }
  if (upstreamStatus === 404 || lower.includes('not_found') || lower.includes('is not found for api version')) {
    return {
      status: 502,
      code: 'AI_MODEL_UNAVAILABLE',
      upstreamStatus: upstreamStatus ?? 404,
      messageAr:
        'نموذج الذكاء الاصطناعي المطلوب غير متاح حالياً في هذه المنطقة أو النسخة. يرجى المحاولة لاحقاً أو التواصل عبر الواتساب.',
      messageEn:
        'The requested AI model endpoint returned 404 Not Found. Please retry shortly or contact Al Masar via WhatsApp.',
    };
  }
  if (
    upstreamStatus === 408 ||
    upstreamStatus === 504 ||
    lower.includes('timeout') ||
    lower.includes('etimedout') ||
    lower.includes('fetch failed')
  ) {
    return {
      status: 504,
      code: 'AI_UPSTREAM_TIMEOUT',
      upstreamStatus: upstreamStatus ?? 504,
      messageAr:
        'انتهت مهلة الاتصال بخدمة الذكاء الاصطناعي. يرجى إعادة المحاولة أو التواصل مباشرة عبر الواتساب.',
      messageEn:
        'Connection to the AI service timed out. Please retry or contact us via WhatsApp.',
    };
  }
  return {
    status: 502,
    code: 'AI_UPSTREAM_ERROR',
    upstreamStatus,
    messageAr:
      'حدث تعذر مؤقت أثناء الاتصال بخدمة المساعد الذكي. يرجى إعادة المحاولة أو التواصل مع فريق المسار عبر الواتساب.',
    messageEn:
      'Temporary connection issue with the AI Assistant. Please try again or contact Al Masar via WhatsApp.',
  };
}

function buildVerifiedCards(
  snapshot: PublicCatalogSnapshot,
  offerIds: string[],
  serviceIds: string[],
  programIds: string[]
): AiVerifiedCard[] {
  const cards: AiVerifiedCard[] = [];
  const seen = new Set<string>();

  const offerMap = new Map(snapshot.offers.map((o) => [o.id, o]));
  const serviceMap = new Map(snapshot.services.map((s) => [s.id, s]));
  const programMap = new Map(snapshot.programs.map((p) => [p.id, p]));

  for (const id of offerIds) {
    if (cards.length >= 4 || seen.has(`offer:${id}`)) continue;
    const offer = offerMap.get(id);
    if (!offer) continue;
    seen.add(`offer:${id}`);
    const catKey = inferOfferServiceCategory(offer);
    const catLabel = OFFER_CATEGORY_LABEL_MAP[catKey];
    cards.push({
      kind: 'offer',
      id: offer.id,
      titleAr: offer.titleAr,
      titleEn: offer.titleEn,
      descriptionAr: offer.descriptionAr,
      descriptionEn: offer.descriptionEn,
      imageUrl: offer.imageUrl || GENERATED_IMAGES.heroMakkah,
      priceLabelAr: offer.priceLabelAr || undefined,
      priceLabelEn: offer.priceLabelEn || undefined,
      validFrom: offer.validFrom || undefined,
      validUntil: offer.validUntil || undefined,
      categoryLabelAr: catLabel?.ar,
      categoryLabelEn: catLabel?.en,
      detailPath: '/offers',
      bookingPrefill: {
        serviceType: getOfferBookingServiceType(offer),
        destination: offer.destinationAr || offer.titleAr,
        relatedItemTitle: offer.titleAr,
      },
    });
  }

  for (const id of programIds) {
    if (cards.length >= 4 || seen.has(`program:${id}`)) continue;
    const prog = programMap.get(id);
    if (!prog) continue;
    seen.add(`program:${id}`);
    cards.push({
      kind: 'program',
      id: prog.id,
      titleAr: prog.titleAr,
      titleEn: prog.titleEn,
      descriptionAr: prog.descriptionAr,
      descriptionEn: prog.descriptionEn,
      imageUrl: prog.imageUrl || GENERATED_IMAGES.heroMakkah,
      priceLabelAr: prog.priceLabelAr || undefined,
      priceLabelEn: prog.priceLabelEn || undefined,
      categoryLabelAr: prog.category === 'hajj' ? 'برامج الحج' : 'برامج العمرة',
      categoryLabelEn: prog.category === 'hajj' ? 'Hajj Programs' : 'Umrah Programs',
      detailPath: '/hajj-umrah',
      bookingPrefill: {
        serviceType: prog.category === 'hajj' ? 'hajj' : 'umrah',
        destination: 'مكة المكرمة والمدينة المنورة',
        relatedItemTitle: prog.titleAr,
      },
    });
  }

  for (const id of serviceIds) {
    if (cards.length >= 4 || seen.has(`service:${id}`)) continue;
    const svc = serviceMap.get(id);
    if (!svc) continue;
    seen.add(`service:${id}`);
    cards.push({
      kind: 'service',
      id: svc.id,
      titleAr: svc.titleAr,
      titleEn: svc.titleEn,
      descriptionAr: svc.shortDescAr,
      descriptionEn: svc.shortDescEn,
      imageUrl: svc.imageUrl || GENERATED_IMAGES.internationalAirportHub,
      detailPath: `/services/${svc.slug}`,
      bookingPrefill: {
        serviceType: svc.bookingType,
        relatedItemTitle: svc.titleAr,
      },
    });
  }

  return cards;
}

const CHAT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: 'Natural, concise, polite customer-care answer matching the user language.',
    },
    outOfScope: {
      type: Type.BOOLEAN,
      description: 'True only when the user request falls outside Al Masar Travel & Hajj Services.',
    },
    suggestedOfferIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'IDs of matching active offers strictly from the provided catalog JSON.',
    },
    suggestedProgramIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'IDs of matching active Hajj/Umrah programs strictly from the provided catalog JSON.',
    },
    suggestedServiceIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'IDs of matching active services strictly from the provided catalog JSON.',
    },
    recommendedAction: {
      type: Type.STRING,
      enum: ['none', 'open_booking', 'open_contact', 'open_track', 'collect_booking_info'],
    },
    bookingDraft: {
      type: Type.OBJECT,
      properties: {
        serviceType: {
          type: Type.STRING,
          enum: ['flight', 'hajj', 'umrah', 'hotel', 'transport', 'consultation', 'package', 'visa', 'security_approval'],
        },
        originCountry: { type: Type.STRING },
        destination: { type: Type.STRING },
        travelDate: { type: Type.STRING },
        adultsCount: { type: Type.NUMBER },
        fullName: { type: Type.STRING },
        countryCode: { type: Type.STRING },
        phone: { type: Type.STRING },
        details: { type: Type.STRING },
        relatedItemTitle: { type: Type.STRING },
        readyToConfirm: { type: Type.BOOLEAN },
      },
    },
    quickReplies: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Up to 3 short, natural follow-up buttons in the user language.',
    },
  },
  required: [
    'reply',
    'outOfScope',
    'suggestedOfferIds',
    'suggestedProgramIds',
    'suggestedServiceIds',
    'recommendedAction',
    'quickReplies',
  ],
};

export async function handleAiChatRequest(
  ip: string,
  body: Record<string, unknown>
): Promise<ChatEndpointResult> {
  const rate = pruneSlidingWindow(`ai-chat:${ip}`, 15 * 60 * 1000, 30);
  if (!rate.allowed) {
    recordServerEvent(
      'rate_limit_blocked',
      'warning',
      'ai-chat',
      'تم تقييد طلبات المساعد الذكي مؤقتاً لتجاوز حد الاستخدام المتكرر',
      'Rate-limited repeated AI chat requests from single IP'
    );
    return {
      status: 429,
      body: {
        ok: false,
        code: 'RATE_LIMITED',
        retryAfterSec: rate.retryAfterSec,
        messageAr: `تم إرسال طلبات متكررة بسرعة. يرجى الانتظار ${rate.retryAfterSec} ثانية قبل المتابعة.`,
        messageEn: `Too many messages. Please wait ${rate.retryAfterSec} seconds before continuing.`,
      },
    };
  }

  const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
  const lang: Language = body.lang === 'en' ? 'en' : 'ar';

  if (!rawMessage || rawMessage.length > 750) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'INVALID_MESSAGE',
        messageAr: 'يرجى كتابة استفسار واضح لا يتجاوز 750 حرفاً.',
        messageEn: 'Please provide a valid inquiry under 750 characters.',
      },
    };
  }

  const snapshot = await getPublicCatalogSnapshot();
  if (!snapshot.aiSettings.enabled) {
    return {
      status: 403,
      body: {
        ok: false,
        code: 'ASSISTANT_DISABLED',
        messageAr: 'خدمة المساعد الذكي متوقفة مؤقتاً من قبل الإدارة. يمكنك تقديم طلبك مباشرة عبر صفحة الحجز أو الواتساب.',
        messageEn: 'The AI Assistant is currently disabled by administrators. Please use our Booking form or WhatsApp.',
      },
    };
  }

  // Server-side scope & injection firewall runs BEFORE spending any model tokens
  const safetyCheck = evaluatePromptScopeAndSafety(rawMessage);
  if (!safetyCheck.allowed) {
    if (safetyCheck.reason === 'xss' || safetyCheck.reason === 'injection') {
      recordServerEvent(
        'validation_blocked',
        'critical',
        'ai-chat',
        'حظر محاولة حقن أو استخراج بيانات إدارية عبر المساعد الذكي',
        'Blocked prompt injection or restricted data probing in AI Assistant'
      );
    }
    return {
      status: 200,
      body: {
        ok: true,
        reply: lang === 'en' ? safetyCheck.replyEn : safetyCheck.replyAr,
        outOfScope: true,
        blockedReason: safetyCheck.reason,
        cards: [],
        recommendedAction: 'none',
        quickReplies:
          lang === 'en'
            ? ['Explore Services', 'Umrah Offers', 'How to Book?']
            : ['اكتشف خدماتنا', 'عروض العمرة', 'كيف أحجز؟'],
      },
    };
  }

  const clients = getAiClients();
  if (!clients) {
    console.warn('[AlMasar AI] GEMINI_API_KEY not found in process.env', {
      vercelEnv: process.env.VERCEL_ENV || null,
      matchingEnvVarNames: Object.keys(process.env).filter((k) =>
        /gemini|google_generative|google_api/i.test(k)
      ),
    });
    return {
      status: 503,
      body: {
        ok: false,
        code: 'AI_NOT_CONFIGURED',
        vercelEnv: process.env.VERCEL_ENV || null,
        messageAr:
          'خدمة الذكاء الاصطناعي غير مفعّلة في إعدادات البيئة بعد (GEMINI_API_KEY). يمكنك تصفح الخدمات وتقديم الطلبات مباشرة عبر الموقع أو الواتساب.',
        messageEn:
          'AI service key is not configured on the server yet (GEMINI_API_KEY). You can still browse services and submit requests normally.',
      },
    };
  }

  // Clean bounded history (max 10 prior turns)
  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const safeHistory: ChatTurnInput[] = [];
  for (const item of rawHistory.slice(-10)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role === 'assistant' ? 'assistant' : 'user';
    const text = typeof (item as { text?: unknown }).text === 'string'
      ? (item as { text: string }).text.trim().slice(0, 900)
      : '';
    if (text && !containsUnsafeMarkup(text)) {
      safeHistory.push({ role, text });
    }
  }

  const queryForRetrieval = [
    ...safeHistory.filter((h) => h.role === 'user').slice(-2).map((h) => h.text),
    rawMessage,
  ].join(' ');

  const catalogContext = buildTargetedCatalogContext(snapshot, queryForRetrieval);
  const currentDraft =
    body.bookingDraft && typeof body.bookingDraft === 'object'
      ? (body.bookingDraft as AiBookingDraft)
      : undefined;

  const site = snapshot.siteSettings;
  const aiCfg = snapshot.aiSettings;

  const systemInstruction = [
    `أنت "${aiCfg.assistantNameAr || DEFAULT_AI_ASSISTANT_SETTINGS.assistantNameAr}"، شعارك: "${aiCfg.taglineAr || DEFAULT_AI_ASSISTANT_SETTINGS.taglineAr}".`,
    `دورك: ${aiCfg.personaAr || DEFAULT_AI_ASSISTANT_SETTINGS.personaAr}`,
    `شخصية المكتب: شركة ${site.companyNameAr} (${site.companyNameEn}).`,
    `قنوات التواصل الرسمية المعتمدة:`,
    `- واتساب/هاتف السعودية: ${site.whatsappSaudi || site.phoneSaudi}`,
    `- واتساب/هاتف اليمن: ${site.whatsappYemen || site.phoneYemen}`,
    `- العنوان: ${site.addressAr}`,
    `- ساعات العمل: ${site.workingHoursAr}`,
    aiCfg.approvedNotesAr ? `ملاحظات ومعرفة معتمدة من الإدارة:\n${aiCfg.approvedNotesAr}` : '',
    `تاريخ اليوم الفعلي (ISO): ${snapshot.todayIso}`,
    '',
    '=== القواعد الصارمة غير القابلة للتجاوز ===',
    '1. النطاق الحصري: تجيب فقط عن خدمات المسار (الحج والعمرة، تأشيرات العمل والزيارات العائلية، تذاكر الخطوط الجوية اليمنية والطيران العالمي، حجز باصات النقل الدولية، الموافقات الأمنية لمصر والأردن، العروض النشطة المنشورة، كيفية الحجز، تتبع الطلب، معلومات التواصل).',
    '2. الرفض المهذب لأي موضوع خارج النطاق: أي سؤال عن الحروب، السياسة، الأخبار، الرياضة، البرمجة، النكت، الطبخ، الثقافة العامة، أو الدردشة الشخصية، تضع outOfScope=true وترد بالاعتذار المهذب المعتمد لشركة المسار دون تقديم أي إجابة خارجية.',
    '3. الصدق المطلق وعدم الاختلاق: اعتمد حصراً على بيانات الكتالوج المرفق أدناه. إذا كان عدد العروض أو البرامج النشطة يساوي 0 أو لم تجد عرضاً محدداً (أو كان منتهي الصلاحية وتم استبعاده)، أخبر العميل بوضوح أنه لا توجد عروض منشورة حالياً لهذا القسم، واقترح عليه تقديم طلب مخصص أو التواصل عبر الواتساب. ممنوع اختلاق أسعار أو خصومات أو أسماء فنادق أو تواريخ من خيالك.',
    '4. مساعدة الحجز والامتثال: عند رغبة العميل في الحجز، اسأل برفق سؤالاً واحداً مركزاً في كل رد لاستكمال الحقول الناقصة (نوع الخدمة، دولة الانطلاق، الوجهة، تاريخ السفر YYYY-MM-DD، عدد البالغين، الاسم الكامل، رقم الهاتف مع رمز الدولة). لا تؤكد أي حجز تلقائياً أبداً! عندما تكتمل البيانات الأساسية (serviceType, originCountry, destination, travelDate, fullName, phone)، اضبط bookingDraft.readyToConfirm=true ليظهر للعميل ملخص الطلب مع زر التأكيد والإرسال.',
    '5. البطاقات المهيكلة: أضف معرفات ID في suggestedOfferIds / suggestedProgramIds / suggestedServiceIds فقط إذا كانت موجودة حرفياً في الكتالوج أدناه وتطابق طلب العميل.',
    '6. لغة الرد: رد بنفس لغة العميل (العربية الراقية الواضحة غالباً، أو الإنجليزية إذا كتب بالإنجليزية). اجعل الرد مختصراً ومرتباً (2 إلى 5 جمل أو نقاط موجزة).',
    '',
    '=== بيانات الكتالوج العامة الحية من قاعدة البيانات ===',
    JSON.stringify(catalogContext),
    currentDraft ? `=== مسودة الحجز الحالية في الجلسة ===\n${JSON.stringify(currentDraft)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const contents: Content[] = [
    ...safeHistory.map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.text }],
    })),
    { role: 'user', parts: [{ text: rawMessage }] },
  ];

  try {
    let response;
    try {
      response = await withTransientRetry(() =>
        clients.ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: CHAT_RESPONSE_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );
    } catch (primaryErr) {
      if (extractUpstreamStatus(primaryErr) === 404) {
        response = await withTransientRetry(() =>
          clients.ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents,
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: CHAT_RESPONSE_SCHEMA,
            },
          })
        );
      } else {
        throw primaryErr;
      }
    }

    const rawOutput = stripMarkdownJsonFence(response.text || '');
    if (!rawOutput) {
      throw new Error('EMPTY_MODEL_RESPONSE');
    }

    const parsed = JSON.parse(rawOutput) as {
      reply?: string;
      outOfScope?: boolean;
      suggestedOfferIds?: string[];
      suggestedProgramIds?: string[];
      suggestedServiceIds?: string[];
      recommendedAction?: string;
      bookingDraft?: AiBookingDraft;
      quickReplies?: string[];
    };

    const outOfScope = Boolean(parsed.outOfScope);
    const verifiedCards = outOfScope
      ? []
      : buildVerifiedCards(
          snapshot,
          Array.isArray(parsed.suggestedOfferIds) ? parsed.suggestedOfferIds : [],
          Array.isArray(parsed.suggestedServiceIds) ? parsed.suggestedServiceIds : [],
          Array.isArray(parsed.suggestedProgramIds) ? parsed.suggestedProgramIds : []
        );

    const safeDraft: AiBookingDraft | undefined = parsed.bookingDraft
      ? {
          serviceType:
            parsed.bookingDraft.serviceType && VALID_SERVICE_TYPES.has(parsed.bookingDraft.serviceType)
              ? parsed.bookingDraft.serviceType
              : currentDraft?.serviceType,
          originCountry: parsed.bookingDraft.originCountry?.slice(0, 100) || currentDraft?.originCountry,
          destination: parsed.bookingDraft.destination?.slice(0, 120) || currentDraft?.destination,
          travelDate: parsed.bookingDraft.travelDate?.slice(0, 20) || currentDraft?.travelDate,
          adultsCount:
            typeof parsed.bookingDraft.adultsCount === 'number' && parsed.bookingDraft.adultsCount >= 1
              ? Math.min(50, Math.round(parsed.bookingDraft.adultsCount))
              : currentDraft?.adultsCount || 1,
          fullName: parsed.bookingDraft.fullName?.slice(0, 120) || currentDraft?.fullName,
          countryCode: parsed.bookingDraft.countryCode?.slice(0, 10) || currentDraft?.countryCode || '+966',
          phone: parsed.bookingDraft.phone?.slice(0, 24) || currentDraft?.phone,
          details: parsed.bookingDraft.details?.slice(0, 600) || currentDraft?.details,
          relatedItemTitle:
            parsed.bookingDraft.relatedItemTitle?.slice(0, 160) || currentDraft?.relatedItemTitle,
          readyToConfirm: Boolean(parsed.bookingDraft.readyToConfirm),
        }
      : currentDraft;

    const replyText =
      (parsed.reply || '').trim() ||
      (outOfScope
        ? lang === 'en'
          ? buildRefusalMessage('en').en
          : buildRefusalMessage('ar').ar
        : lang === 'en'
          ? 'How can I assist you with Al Masar travel services today?'
          : 'كيف يمكنني مساعدتك في خدمات المسار للسفريات اليوم؟');

    const safeAction =
      parsed.recommendedAction &&
      ['none', 'open_booking', 'open_contact', 'open_track', 'collect_booking_info'].includes(
        parsed.recommendedAction
      )
        ? parsed.recommendedAction
        : 'none';

    const quickReplies = Array.isArray(parsed.quickReplies)
      ? parsed.quickReplies
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .slice(0, 3)
          .map((q) => q.trim().slice(0, 60))
      : [];

    return {
      status: 200,
      body: {
        ok: true,
        reply: replyText,
        outOfScope,
        cards: verifiedCards,
        recommendedAction: safeAction,
        bookingDraft: safeDraft,
        quickReplies,
      },
    };
  } catch (err) {
    const classified = classifyGeminiUpstreamError(err, 'chat');
    return {
      status: classified.status,
      body: {
        ok: false,
        code: classified.code,
        upstreamStatus: classified.upstreamStatus,
        messageAr: classified.messageAr,
        messageEn: classified.messageEn,
      },
    };
  }
}

export async function handleAiTranscribeRequest(
  ip: string,
  body: Record<string, unknown>
): Promise<ChatEndpointResult> {
  const rate = pruneSlidingWindow(`ai-stt:${ip}`, 15 * 60 * 1000, 16);
  if (!rate.allowed) {
    return {
      status: 429,
      body: {
        ok: false,
        code: 'RATE_LIMITED',
        retryAfterSec: rate.retryAfterSec,
        messageAr: `يرجى الانتظار ${rate.retryAfterSec} ثانية قبل إرسال تسجيل صوتي جديد.`,
        messageEn: `Please wait ${rate.retryAfterSec} seconds before another voice message.`,
      },
    };
  }

  const snapshot = await getPublicCatalogSnapshot();
  if (!snapshot.aiSettings.enabled || !snapshot.aiSettings.voiceEnabled) {
    return {
      status: 403,
      body: {
        ok: false,
        code: 'VOICE_DISABLED',
        messageAr: 'المحادثة الصوتية متوقفة حالياً من إعدادات الإدارة. يمكنك استخدام الكتابة النصية.',
        messageEn: 'Voice input is currently disabled by administrators. Please use text chat.',
      },
    };
  }

  const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
  const rawMime = typeof body.mimeType === 'string' ? body.mimeType.split(';')[0].trim().toLowerCase() : '';
  const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';

  if (!audioBase64 || audioBase64.length < 100 || !/^[A-Za-z0-9+/=]+$/.test(audioBase64)) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'INVALID_AUDIO',
        messageAr: 'التسجيل الصوتي غير صالح أو قصير جداً. يرجى المحاولة مجدداً.',
        messageEn: 'Invalid or empty audio recording. Please try again.',
      },
    };
  }

  // Cap decoded payload strictly to <= 2.5 MB
  const approxBytes = Math.floor((audioBase64.length * 3) / 4);
  if (approxBytes > 2.5 * 1024 * 1024) {
    return {
      status: 413,
      body: {
        ok: false,
        code: 'AUDIO_TOO_LARGE',
        messageAr: 'مدة التسجيل الصوتي أطول من الحد المسموح (2.5 ميجابايت). يرجى تسجيل رسالة أقصر.',
        messageEn: 'Audio recording exceeds the 2.5MB limit. Please record a shorter message.',
      },
    };
  }

  const clients = getAiClients();
  if (!clients) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'AI_NOT_CONFIGURED',
        messageAr: 'خدمة تفريغ الصوت غير مفعّلة لعدم توفر مفتاح الذكاء الاصطناعي على الخادم.',
        messageEn: 'Voice transcription is unavailable because GEMINI_API_KEY is not configured.',
      },
    };
  }

  try {
    let response;
    const transcribeContents = {
      parts: [
        {
          inlineData: {
            mimeType,
            data: audioBase64,
          },
        },
        {
          text: 'Transcribe this spoken Arabic (Saudi/Yemeni/Gulf/Modern Standard Arabic) or English travel customer inquiry verbatim. Return ONLY the clean spoken transcript text without commentary or quotes. If there is no intelligible speech, return literally: __NO_SPEECH__',
        },
      ],
    };
    try {
      response = await withTransientRetry(() =>
        clients.ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: transcribeContents,
        })
      );
    } catch (primaryErr) {
      if (extractUpstreamStatus(primaryErr) === 404) {
        response = await withTransientRetry(() =>
          clients.ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: transcribeContents,
          })
        );
      } else {
        throw primaryErr;
      }
    }

    const transcript = (response.text || '').trim();
    if (!transcript || transcript === '__NO_SPEECH__') {
      return {
        status: 422,
        body: {
          ok: false,
          code: 'NO_SPEECH_DETECTED',
          messageAr: 'لم يتم التقاط صوت واضح. يرجى التحدث بالقرب من الميكروفون أو استخدام الكتابة.',
          messageEn: 'No clear speech detected. Please speak closer to the microphone or type your message.',
        },
      };
    }

    return {
      status: 200,
      body: {
        ok: true,
        transcript: transcript.slice(0, 750),
      },
    };
  } catch (err) {
    const classified = classifyGeminiUpstreamError(err, 'transcribe');
    return {
      status: classified.status,
      body: {
        ok: false,
        code: classified.code,
        upstreamStatus: classified.upstreamStatus,
        messageAr: classified.messageAr,
        messageEn: classified.messageEn,
      },
    };
  }
}

function sanitizeTextForTts(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`~#>[\]()]/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 700);
}

export async function handleAiSpeakRequest(
  ip: string,
  body: Record<string, unknown>
): Promise<ChatEndpointResult> {
  const rate = pruneSlidingWindow(`ai-tts:${ip}`, 15 * 60 * 1000, 20);
  if (!rate.allowed) {
    return {
      status: 429,
      body: {
        ok: false,
        code: 'RATE_LIMITED',
        retryAfterSec: rate.retryAfterSec,
        messageAr: `يرجى الانتظار ${rate.retryAfterSec} ثانية قبل تشغيل قراءة صوتية جديدة.`,
        messageEn: `Please wait ${rate.retryAfterSec} seconds before requesting another audio reply.`,
      },
    };
  }

  const snapshot = await getPublicCatalogSnapshot();
  if (!snapshot.aiSettings.enabled || !snapshot.aiSettings.ttsEnabled) {
    return {
      status: 403,
      body: {
        ok: false,
        code: 'TTS_DISABLED',
        messageAr: 'القراءة الصوتية متوقفة حالياً من إعدادات الإدارة.',
        messageEn: 'Text-to-speech playback is currently disabled.',
      },
    };
  }

  const cleanText = sanitizeTextForTts(typeof body.text === 'string' ? body.text : '');
  if (!cleanText || cleanText.length < 2) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'INVALID_TEXT',
        messageAr: 'لا يوجد نص صالح للقراءة الصوتية.',
        messageEn: 'No valid text provided for speech synthesis.',
      },
    };
  }

  const clients = getAiClients();
  if (!clients) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'AI_NOT_CONFIGURED',
        messageAr: 'خدمة النطق الصوتي غير مفعّلة لعدم توفر مفتاح الذكاء الاصطناعي على الخادم.',
        messageEn: 'Speech synthesis is unavailable because GEMINI_API_KEY is not configured.',
      },
    };
  }

  const requestedVoice = typeof body.voice === 'string' ? (body.voice as TtsVoiceName) : snapshot.aiSettings.ttsVoice;
  const voiceName: TtsVoiceName = VALID_TTS_VOICES.has(requestedVoice)
    ? requestedVoice
    : snapshot.aiSettings.ttsVoice || 'Zephyr';

  try {
    const response = await withTransientRetry(() =>
      clients.ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: 'Warm, articulate, courteous Arabic & English luxury travel concierge',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      })
    );

    const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      throw new Error('EMPTY_AUDIO_RESPONSE');
    }

    return {
      status: 200,
      body: {
        ok: true,
        mimeType: 'audio/wav',
        audioBase64,
      },
    };
  } catch (err) {
    const classified = classifyGeminiUpstreamError(err, 'speak');
    return {
      status: classified.status,
      body: {
        ok: false,
        code: classified.code,
        upstreamStatus: classified.upstreamStatus,
        messageAr: classified.messageAr,
        messageEn: classified.messageEn,
      },
    };
  }
}
