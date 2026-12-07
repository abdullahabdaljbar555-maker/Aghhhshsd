import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Headphones,
  Loader2,
  Mic,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  AI_STARTER_PROMPTS,
  COUNTRY_DIAL_CODES,
  DEFAULT_AI_ASSISTANT_SETTINGS,
  SERVICE_TYPE_LABELS,
} from '../data/defaults';
import {
  fetchAiSpeechAudio,
  sendAiChatMessage,
  transcribeVoiceMessage,
} from '../services/aiAssistantClient';
import {
  createBookingRequest,
  logAiAssistantEvent,
  normalizeDigits,
} from '../services/firestoreService';
import type {
  AiAssistantSettings,
  AiBookingDraft,
  AiVerifiedCard,
  BookingPrefill,
  Language,
  ServiceBookingType,
  SiteSettings,
} from '../types';
import { BrandLogo } from '../components/BrandLogo';
import { SmartImage } from '../components/SmartImage';

interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  cards?: AiVerifiedCard[];
  quickReplies?: string[];
  recommendedAction?: 'none' | 'open_booking' | 'open_contact' | 'open_track' | 'collect_booking_info';
  isError?: boolean;
  isWelcome?: boolean;
}

interface AssistantPageProps {
  lang: Language;
  aiSettings: AiAssistantSettings;
  siteSettings: SiteSettings;
  onNavigate: (path: string) => void;
  onBookWithPrefill: (prefill: BookingPrefill) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('READ_BLOB_FAILED'));
    reader.readAsDataURL(blob);
  });
}

function formatRecordingTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AssistantPage: React.FC<AssistantPageProps> = ({
  lang,
  aiSettings,
  siteSettings,
  onNavigate,
  onBookWithPrefill,
  onToast,
}) => {
  const cfg = useMemo(
    () => ({ ...DEFAULT_AI_ASSISTANT_SETTINGS, ...aiSettings }),
    [aiSettings]
  );

  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  // Booking summary & explicit user confirmation state
  const [bookingDraft, setBookingDraft] = useState<AiBookingDraft | undefined>(undefined);
  const [showBookingEditor, setShowBookingEditor] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [submittedRefCode, setSubmittedRefCode] = useState<string | null>(null);

  // Voice input state
  const [micStatus, setMicStatus] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const cancelRecordingRef = useRef(false);

  // TTS output state & audio blob cache
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const [loadingTtsMsgId, setLoadingTtsMsgId] = useState<string | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlCacheRef = useRef<Map<string, string>>(new Map());

  const conversationStartedLoggedRef = useRef(false);
  const threadContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const buildWelcomeMessage = useCallback(
    (): ChatMessageItem => ({
      id: `welcome-${Date.now()}`,
      role: 'assistant',
      text: lang === 'en' ? cfg.welcomeMessageEn : cfg.welcomeMessageAr,
      isWelcome: true,
      quickReplies: AI_STARTER_PROMPTS.map((p) => (lang === 'en' ? p.en : p.ar)),
    }),
    [cfg.welcomeMessageAr, cfg.welcomeMessageEn, lang]
  );

  const [messages, setMessages] = useState<ChatMessageItem[]>(() => [buildWelcomeMessage()]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0]?.isWelcome) {
        return [buildWelcomeMessage()];
      }
      return prev;
    });
  }, [buildWelcomeMessage]);

  useEffect(() => {
    const container = threadContainerRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isSending, bookingDraft, submittedRefCode]);

  const stopActiveAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    setPlayingMsgId(null);
  }, []);

  const cleanupMediaTracks = useCallback(() => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      stopActiveAudio();
      cleanupMediaTracks();
      for (const url of audioUrlCacheRef.current.values()) {
        URL.revokeObjectURL(url);
      }
      audioUrlCacheRef.current.clear();
    };
  }, [cleanupMediaTracks, stopActiveAudio]);

  const playTtsForMessage = useCallback(
    async (msgId: string, text: string) => {
      if (!cfg.ttsEnabled) return;

      if (playingMsgId === msgId) {
        stopActiveAudio();
        return;
      }

      stopActiveAudio();
      let blobUrl = audioUrlCacheRef.current.get(msgId);

      if (!blobUrl) {
        setLoadingTtsMsgId(msgId);
        const res = await fetchAiSpeechAudio({ text, voice: cfg.ttsVoice });
        setLoadingTtsMsgId(null);

        if (!res.ok || !res.audioBase64) {
          const errMsg =
            (lang === 'en' ? res.messageEn : res.messageAr) ||
            (lang === 'en' ? 'Voice playback unavailable right now.' : 'تعذر تشغيل الرد الصوتي حالياً.');
          setBannerError(errMsg);
          return;
        }

        try {
          const byteChars = atob(res.audioBase64);
          const bytes = new Uint8Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i += 1) {
            bytes[i] = byteChars.charCodeAt(i);
          }
          const wavBlob = new Blob([bytes], { type: res.mimeType || 'audio/wav' });
          blobUrl = URL.createObjectURL(wavBlob);
          audioUrlCacheRef.current.set(msgId, blobUrl);
        } catch {
          setBannerError(lang === 'en' ? 'Audio decoding failed.' : 'تعذر تجهيز الملف الصوتي.');
          return;
        }
      }

      try {
        const audio = new Audio(blobUrl);
        audioElRef.current = audio;
        setPlayingMsgId(msgId);
        audio.onended = () => {
          if (audioElRef.current === audio) {
            setPlayingMsgId(null);
            audioElRef.current = null;
          }
        };
        audio.onerror = () => {
          setPlayingMsgId(null);
          audioElRef.current = null;
        };
        await audio.play();
      } catch {
        setPlayingMsgId(null);
        setBannerError(
          lang === 'en'
            ? 'Browser blocked automatic audio playback. Press Listen again.'
            : 'يرجى الضغط على زر الاستماع لتشغيل الرد الصوتي.'
        );
      }
    },
    [cfg.ttsEnabled, cfg.ttsVoice, lang, playingMsgId, stopActiveAudio]
  );

  const handleSendMessage = useCallback(
    async (textOverride?: string, viaVoice = false) => {
      const text = (textOverride ?? inputText).trim();
      if (!text || isSending || !cfg.enabled) return;

      const userTurnCount = messages.filter((m) => m.role === 'user').length;
      if (userTurnCount >= (cfg.maxTurnsPerSession || 24)) {
        setBannerError(
          lang === 'en'
            ? 'Session message limit reached. Please start a New Conversation.'
            : 'تم بلوغ الحد الأقصى للرسائل في هذه الجلسة. اضغط على «محادثة جديدة» للمتابعة.'
        );
        return;
      }

      if (!conversationStartedLoggedRef.current) {
        conversationStartedLoggedRef.current = true;
        void logAiAssistantEvent({
          eventType: 'conversation_started',
          severity: 'info',
          summaryAr: 'بدء محادثة عميل جديدة في صفحة مساعد المسار الذكي',
          summaryEn: 'Visitor started a new conversation in Al Masar AI page',
        });
      }

      setBannerError(null);
      if (!textOverride) setInputText('');

      const userMsg: ChatMessageItem = {
        id: `usr-${Date.now()}`,
        role: 'user',
        text,
      };

      const historySnapshot = messages
        .filter((m) => !m.isWelcome && !m.isError)
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);

      const res = await sendAiChatMessage({
        message: text,
        lang,
        history: historySnapshot,
        bookingDraft,
      });

      setIsSending(false);

      if (!res.ok || !res.reply) {
        const errText =
          (lang === 'en' ? res.messageEn : res.messageAr) ||
          (lang === 'en' ? 'Connection issue. Please try again.' : 'تعذر الاتصال حالياً، يرجى إعادة المحاولة.');
        setBannerError(errText);
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: errText,
            isError: true,
          },
        ]);
        void logAiAssistantEvent({
          eventType: 'technical_error',
          severity: 'warning',
          summaryAr: `تعذر إتمام رد المساعد الذكي (${res.code || 'ERROR'})`,
          summaryEn: `AI response failed (${res.code || 'ERROR'})`,
          errorCode: res.code,
        });
        return;
      }

      if (res.bookingDraft) {
        setBookingDraft(res.bookingDraft);
      }

      const assistantMsgId = `ai-${Date.now()}`;
      const assistantMsg: ChatMessageItem = {
        id: assistantMsgId,
        role: 'assistant',
        text: res.reply,
        cards: res.cards || [],
        quickReplies: res.quickReplies || [],
        recommendedAction: res.recommendedAction,
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (res.outOfScope) {
        void logAiAssistantEvent({
          eventType:
            res.blockedReason === 'injection' || res.blockedReason === 'xss'
              ? 'injection_blocked'
              : 'off_topic_blocked',
          severity:
            res.blockedReason === 'injection' || res.blockedReason === 'xss' ? 'critical' : 'warning',
          summaryAr:
            res.blockedReason === 'injection' || res.blockedReason === 'xss'
              ? 'حظر محاولة حقن أو استعلام إداري غير مصرح به'
              : 'رفض وتوجيه استفسار خارج نطاق خدمات المسار',
          summaryEn:
            res.blockedReason === 'injection' || res.blockedReason === 'xss'
              ? 'Blocked prompt injection or unauthorized probing'
              : 'Redirected out-of-scope visitor inquiry',
        });
      } else {
        void logAiAssistantEvent({
          eventType: viaVoice ? 'voice_used' : 'inquiry_answered',
          severity: 'info',
          summaryAr: viaVoice
            ? 'الرد على استفسار صوتي بنجاح'
            : 'الرد على استفسار عميل من بيانات المسار',
          summaryEn: viaVoice
            ? 'Answered spoken customer inquiry'
            : 'Answered grounded Al Masar customer inquiry',
        });
      }

      if ((cfg.autoSpeakResponses || viaVoice) && cfg.ttsEnabled && !res.outOfScope) {
        void playTtsForMessage(assistantMsgId, res.reply);
      }
    },
    [
      bookingDraft,
      cfg.autoSpeakResponses,
      cfg.enabled,
      cfg.maxTurnsPerSession,
      cfg.ttsEnabled,
      inputText,
      isSending,
      lang,
      messages,
      playTtsForMessage,
    ]
  );

  const handleStartRecording = async () => {
    if (!cfg.voiceEnabled || !cfg.enabled || micStatus !== 'idle') return;
    setBannerError(null);
    stopActiveAudio();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setBannerError(
        lang === 'en'
          ? 'Your browser does not support audio recording. Please type your message.'
          : 'متصفحك لا يدعم تسجيل الصوت مباشرة، يمكنك كتابة استفسارك نصياً.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      cancelRecordingRef.current = false;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || chosenMime || 'audio/webm';
        const chunks = recordedChunksRef.current;
        cleanupMediaTracks();

        if (cancelRecordingRef.current || chunks.length === 0) {
          setMicStatus('idle');
          setRecordingSeconds(0);
          return;
        }

        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size < 400) {
          setMicStatus('idle');
          setRecordingSeconds(0);
          setBannerError(
            lang === 'en'
              ? 'Recording was too short. Please try again.'
              : 'التسجيل قصير جداً، يرجى المحاولة مرة أخرى.'
          );
          return;
        }

        setMicStatus('transcribing');
        setRecordingSeconds(0);

        try {
          const base64 = await blobToBase64(blob);
          const tr = await transcribeVoiceMessage({ audioBase64: base64, mimeType });
          setMicStatus('idle');

          if (!tr.ok || !tr.transcript) {
            const msg =
              (lang === 'en' ? tr.messageEn : tr.messageAr) ||
              (lang === 'en' ? 'Could not transcribe audio.' : 'تعذر فهم الصوت، يرجى المحاولة أو الكتابة.');
            setBannerError(msg);
            void logAiAssistantEvent({
              eventType: 'technical_error',
              severity: 'warning',
              summaryAr: `تعذر تفريغ التسجيل الصوتي (${tr.code || 'STT'})`,
              summaryEn: `Audio transcription failed (${tr.code || 'STT'})`,
              errorCode: tr.code,
            });
            return;
          }

          await handleSendMessage(tr.transcript, true);
        } catch {
          setMicStatus('idle');
          setBannerError(
            lang === 'en'
              ? 'Error processing voice input. Please type instead.'
              : 'تعذر معالجة التسجيل الصوتي، يمكنك الكتابة بدلاً من ذلك.'
          );
        }
      };

      recorder.start();
      setMicStatus('recording');
      setRecordingSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          const next = prev + 1;
          if (next >= 35 && mediaRecorderRef.current?.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
          return next;
        });
      }, 1000);
    } catch {
      cleanupMediaTracks();
      setMicStatus('idle');
      setBannerError(
        lang === 'en'
          ? 'Microphone permission was denied or unavailable. You can still chat by typing.'
          : 'لم يتم السماح بالوصول إلى الميكروفون أو لا يوجد ميكروفون متصل. يمكنك المتابعة بالكتابة النصية بسهولة.'
      );
    }
  };

  const handleStopAndSendRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      cancelRecordingRef.current = false;
      mediaRecorderRef.current.stop();
    }
  };

  const handleCancelRecording = () => {
    cancelRecordingRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupMediaTracks();
      setMicStatus('idle');
      setRecordingSeconds(0);
    }
  };

  const handleNewConversation = () => {
    stopActiveAudio();
    handleCancelRecording();
    conversationStartedLoggedRef.current = false;
    setBookingDraft(undefined);
    setShowBookingEditor(false);
    setSubmittedRefCode(null);
    setBannerError(null);
    setExpandedCardId(null);
    setMessages([buildWelcomeMessage()]);
    inputRef.current?.focus();
  };

  const handleCopyText = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msgId);
      window.setTimeout(() => setCopiedId((cur) => (cur === msgId ? null : cur)), 1800);
    } catch {
      onToast('error', lang === 'en' ? 'Copy failed.' : 'تعذر النسخ.');
    }
  };

  const handleConfirmChatBooking = async () => {
    if (!bookingDraft || submittingBooking) return;
    const cleanName = (bookingDraft.fullName || '').trim();
    const cleanPhone = normalizeDigits(bookingDraft.phone || '').replace(/[^0-9\s\-]/g, '').trim();
    const cleanOrigin =
      (bookingDraft.originCountry || '').trim() || (lang === 'ar' ? 'السعودية' : 'Saudi Arabia');
    const cleanDest =
      (bookingDraft.destination || '').trim() || (lang === 'ar' ? 'مكة المكرمة' : 'Makkah');
    const cleanDate = normalizeDigits(bookingDraft.travelDate || '').trim();
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(cleanDate)
      ? cleanDate
      : new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);

    if (cleanName.length < 2 || cleanPhone.length < 5) {
      setShowBookingEditor(true);
      setBannerError(
        lang === 'en'
          ? 'Please enter your full name and a valid phone number before submitting.'
          : 'يرجى التأكد من كتابة الاسم الكامل ورقم الهاتف قبل تأكيد الإرسال.'
      );
      return;
    }

    setSubmittingBooking(true);
    setBannerError(null);

    try {
      const refCode = await createBookingRequest({
        fullName: cleanName,
        countryCode: bookingDraft.countryCode || '+966',
        phone: cleanPhone,
        serviceType: (bookingDraft.serviceType || 'umrah') as ServiceBookingType,
        originCountry: cleanOrigin,
        destination: cleanDest,
        travelDate: validDate,
        adultsCount: Math.max(1, Number(bookingDraft.adultsCount) || 1),
        childrenCount: Math.max(0, Number(bookingDraft.childrenCount) || 0),
        details: bookingDraft.details || 'طلب مُرسل عبر مساعد المسار الذكي',
        relatedItemTitle: bookingDraft.relatedItemTitle,
      });

      setSubmittedRefCode(refCode);
      setBookingDraft(undefined);
      setShowBookingEditor(false);
      void logAiAssistantEvent({
        eventType: 'booking_submitted',
        severity: 'info',
        summaryAr: `استلام طلب حجز عبر المساعد الذكي (${refCode})`,
        summaryEn: `Received booking inquiry via AI Assistant (${refCode})`,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `booked-${Date.now()}`,
          role: 'assistant',
          text:
            lang === 'en'
              ? `Your booking request has been received with Reference Code: ${refCode}.\n\nPlease note: this is a formal inquiry awaiting advisor verification of live availability—it is not an automatic ticket confirmation.`
              : `تم استلام طلبك بنجاح\nالرقم المرجعي لمتابعة الطلب: ${refCode}\n\nسيقوم فريق مستشاري المسار بمراجعة الطلب والتواصل معك لتأكيد التوافر الفعلي والأسعار المعتمدة (لا يُعد هذا تأكيداً نهائياً تلقائياً).`,
          recommendedAction: 'open_track',
        },
      ]);
      onToast(
        'success',
        lang === 'en' ? `Request received (${refCode})` : `تم استلام طلبك (${refCode})`
      );
    } catch {
      setBannerError(
        lang === 'en'
          ? 'Could not save booking right now. Please try the main Booking page.'
          : 'تعذر حفظ الطلب حالياً. يمكنك استخدام صفحة الحجز المباشرة.'
      );
    } finally {
      setSubmittingBooking(false);
    }
  };

  const ArrowDir = lang === 'ar' ? ArrowLeft : ArrowRight;
  const saudiWaDigits = (siteSettings.whatsappSaudi || '+966556053502').replace(/[^0-9]/g, '');

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="bg-[#FAFAFA] min-h-[calc(100vh-78px)] flex flex-col">
      {/* Top Luxury Obsidian Identity Header with Official Original Al Masar Logo */}
      <section className="bg-[#050505] text-white border-b border-[#C9982D]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            {/* Official transparent Al Masar logo — original colors & natural proportions, zero shadow/glow */}
            <BrandLogo
              size="lg"
              surface="dark"
              alt={
                lang === 'en'
                  ? siteSettings.companyNameEn || 'AL MASAR TRAVEL & HAJJ SERVICES'
                  : siteSettings.companyNameAr || 'المسار للسفريات وخدمات الحج والعمرة'
              }
            />

            <div className="hidden sm:block h-11 w-[1px] bg-white/15" aria-hidden="true" />

            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EDD5A4] tracking-tight">
                {lang === 'en'
                  ? cfg.assistantNameEn || 'Al Masar Smart Assistant'
                  : cfg.assistantNameAr || 'مساعد المسار الذكي'}
              </h1>
              <p className="text-sm sm:text-base text-neutral-200">
                {lang === 'en'
                  ? 'How can I help you today?'
                  : 'كيف يمكنني مساعدتك اليوم؟'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleNewConversation}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#111111] hover:bg-[#C9982D] text-[#EDD5A4] hover:text-[#050505] border border-[#C9982D]/60 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{lang === 'en' ? 'New Conversation' : 'محادثة جديدة'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/booking')}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/15 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D]"
            >
              <span>{lang === 'en' ? 'Booking Form' : 'نموذج الحجز'}</span>
              <ArrowDir className="w-4 h-4 text-[#C9982D]" />
            </button>
          </div>
        </div>
      </section>

      {/* Main Full-Width Conversation Workspace */}
      <section className="max-w-7xl mx-auto w-full flex-1 flex flex-col px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {!cfg.enabled ? (
          <div className="bg-white border border-neutral-200 rounded-2xl p-8 sm:p-12 text-center max-w-2xl mx-auto my-auto space-y-5 shadow-sm">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#050505]">
              {lang === 'en'
                ? 'Al Masar Smart Assistant is Currently Paused'
                : 'خدمة مساعد المسار الذكي متوقفة مؤقتاً'}
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              {lang === 'en'
                ? 'The automated assistant has been temporarily paused by administration. You can explore all services, request a booking directly, or message our team on WhatsApp.'
                : 'تم إيقاف المساعد الذكي مؤقتاً من إعدادات الإدارة. يمكنك استعراض جميع الخدمات وتقديم طلبك مباشرة أو التواصل عبر الواتساب.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/booking')}
                className="px-5 py-2.5 rounded-xl bg-[#050505] border border-[#C9982D] text-[#EDD5A4] text-sm font-bold"
              >
                {lang === 'en' ? 'Request Service' : 'اطلب خدمتك الآن'}
              </button>
              <a
                href={`https://wa.me/${saudiWaDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-xl border border-neutral-300 text-[#050505] text-sm font-semibold hover:border-[#C9982D]"
              >
                {lang === 'en' ? 'WhatsApp Support' : 'واتساب مباشر'}
              </a>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col bg-white border border-neutral-200 rounded-2xl shadow-[0_14px_40px_-18px_rgba(0,0,0,0.12)] overflow-hidden min-h-[520px] h-[calc(100dvh-250px)] sm:min-h-[580px] sm:h-[calc(100dvh-225px)]">
            {/* Sub-header Bar Inside Workspace */}
            <div className="px-4 sm:px-6 py-3 bg-[#FAF8F3] border-b border-neutral-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600 shrink-0">
              <div className="flex items-center gap-2 font-medium text-[#050505]">
                <span>
                  {lang === 'en'
                    ? cfg.taglineEn || 'With you every step toward your journey.'
                    : cfg.taglineAr || 'معك في كل خطوة نحو رحلتك.'}
                </span>
                <span aria-hidden="true" className="text-neutral-400">·</span>
                <span className="text-neutral-600">
                  {lang === 'en'
                    ? 'Grounded strictly in live Al Masar services & offers'
                    : 'معلومات حقيقية ومباشرة من خدمات وعروض المسار'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/offers')}
                  className="text-[#8B691E] hover:text-[#050505] font-semibold transition-colors"
                >
                  {lang === 'en' ? 'All Offers' : 'جميع العروض'}
                </button>
                <span aria-hidden="true" className="text-neutral-300">/</span>
                <button
                  type="button"
                  onClick={() => onNavigate('/services')}
                  className="text-[#8B691E] hover:text-[#050505] font-semibold transition-colors"
                >
                  {lang === 'en' ? 'Services' : 'الخدمات'}
                </button>
              </div>
            </div>

            {/* Diagnostic / Error Alert Banner */}
            {bannerError && (
              <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex items-start justify-between gap-3 text-xs sm:text-sm text-amber-950 shrink-0">
                <span className="leading-snug">{bannerError}</span>
                <button
                  type="button"
                  onClick={() => setBannerError(null)}
                  className="text-amber-700 hover:text-amber-950 shrink-0 p-0.5"
                  aria-label="Dismiss error"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Large Scrollable Conversation Area */}
            <div
              ref={threadContainerRef}
              className="flex-1 overflow-y-auto px-3.5 sm:px-8 py-5 sm:py-7 space-y-5 bg-[#F8F7F4]"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-2.5`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-2xl lg:max-w-3xl rounded-2xl px-4 sm:px-5 py-3.5 text-sm sm:text-[15px] leading-relaxed ${
                        isUser
                          ? 'bg-[#050505] text-white border border-[#C9982D]/45 rounded-be-sm'
                          : msg.isError
                            ? 'bg-red-50 text-red-900 border border-red-200 rounded-bs-sm'
                            : 'bg-white text-[#111111] border border-neutral-200 rounded-bs-sm'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>

                      {/* Assistant Tools Row: Copy + Listen/Replay + Contextual Navigation */}
                      {!isUser && !msg.isError && !msg.isWelcome && (
                        <div className="mt-3 pt-2.5 border-t border-neutral-100 flex flex-wrap items-center gap-3.5 text-xs text-neutral-500">
                          <button
                            type="button"
                            onClick={() => handleCopyText(msg.id, msg.text)}
                            className="inline-flex items-center gap-1.5 hover:text-[#050505] transition-colors"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                                <span className="text-emerald-700 font-semibold">
                                  {lang === 'en' ? 'Copied' : 'تم النسخ'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>{lang === 'en' ? 'Copy' : 'نسخ الرد'}</span>
                              </>
                            )}
                          </button>

                          {cfg.ttsEnabled && (
                            <button
                              type="button"
                              onClick={() => playTtsForMessage(msg.id, msg.text)}
                              disabled={loadingTtsMsgId === msg.id}
                              className="inline-flex items-center gap-1.5 hover:text-[#8B691E] transition-colors disabled:opacity-50"
                            >
                              {loadingTtsMsgId === msg.id ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C9982D]" />
                                  <span>{lang === 'en' ? 'Preparing...' : 'جاري التجهيز...'}</span>
                                </>
                              ) : playingMsgId === msg.id ? (
                                <>
                                  <Square className="w-3.5 h-3.5 fill-current text-[#8B691E]" />
                                  <span className="text-[#8B691E] font-semibold">
                                    {lang === 'en' ? 'Stop Audio' : 'إيقاف الصوت'}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5 text-[#C9982D]" />
                                  <span>
                                    {audioUrlCacheRef.current.has(msg.id)
                                      ? lang === 'en'
                                        ? 'Replay'
                                        : 'إعادة الاستماع'
                                      : lang === 'en'
                                        ? 'Listen'
                                        : 'استماع'}
                                  </span>
                                </>
                              )}
                            </button>
                          )}

                          {msg.recommendedAction === 'open_contact' && (
                            <button
                              type="button"
                              onClick={() => onNavigate('/contact')}
                              className="inline-flex items-center gap-1.5 text-[#8B691E] font-semibold hover:underline"
                            >
                              <PhoneCall className="w-3.5 h-3.5" />
                              <span>{lang === 'en' ? 'Contact Page' : 'صفحة التواصل'}</span>
                            </button>
                          )}

                          {msg.recommendedAction === 'open_track' && (
                            <button
                              type="button"
                              onClick={() => onNavigate('/track-order')}
                              className="inline-flex items-center gap-1.5 text-[#8B691E] font-semibold hover:underline"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>{lang === 'en' ? 'Track Order' : 'تتبع الطلب'}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Structured Verified Catalog Cards (Responsive 1–2 Column Grid) */}
                    {msg.cards && msg.cards.length > 0 && (
                      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-3">
                        {msg.cards.map((card) => {
                          const title = lang === 'en' ? card.titleEn : card.titleAr;
                          const desc = lang === 'en' ? card.descriptionEn : card.descriptionAr;
                          const price = lang === 'en' ? card.priceLabelEn : card.priceLabelAr;
                          const catLabel = lang === 'en' ? card.categoryLabelEn : card.categoryLabelAr;
                          const isExpanded = expandedCardId === `${msg.id}:${card.id}`;

                          return (
                            <div
                              key={`${msg.id}:${card.id}`}
                              className="bg-white border border-neutral-200 hover:border-[#C9982D]/70 rounded-xl overflow-hidden transition-colors flex flex-col justify-between"
                            >
                              <div className="flex items-stretch gap-3.5 p-3.5">
                                {card.imageUrl && (
                                  <div className="w-24 h-24 rounded-lg overflow-hidden bg-neutral-100 shrink-0">
                                    <SmartImage
                                      src={card.imageUrl}
                                      alt={title}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                )}

                                <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                                  <div>
                                    {(catLabel || price || card.validUntil) && (
                                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-500 mb-1">
                                        {catLabel && (
                                          <span className="font-semibold text-[#8B691E]">
                                            {catLabel}
                                          </span>
                                        )}
                                        {catLabel && price && <span aria-hidden="true">·</span>}
                                        {price && (
                                          <span className="font-bold text-[#050505]">{price}</span>
                                        )}
                                        {(catLabel || price) && card.validUntil && (
                                          <span aria-hidden="true">·</span>
                                        )}
                                        {card.validUntil && (
                                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                            <Calendar className="w-3 h-3 text-[#C9982D]" />
                                            {lang === 'en'
                                              ? `Until ${card.validUntil}`
                                              : `حتى ${card.validUntil}`}
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    <h3 className="font-display text-sm sm:text-base font-bold text-[#050505] line-clamp-1">
                                      {title}
                                    </h3>
                                    <p
                                      className={`text-xs text-neutral-600 leading-relaxed mt-1 ${
                                        isExpanded ? '' : 'line-clamp-2'
                                      }`}
                                    >
                                      {desc}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <div className="px-3.5 py-2.5 bg-[#FAFAFA] border-t border-neutral-100 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onBookWithPrefill(card.bookingPrefill)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#050505] hover:bg-[#1A1A1A] border border-[#C9982D] text-[#EDD5A4] text-xs font-bold transition-colors whitespace-nowrap"
                                >
                                  <span>{lang === 'en' ? 'Request Service' : 'طلب الخدمة'}</span>
                                  <ArrowDir className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onNavigate(card.detailPath)}
                                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-neutral-100 border border-neutral-200 text-[#050505] text-xs font-semibold transition-colors whitespace-nowrap"
                                >
                                  {lang === 'en' ? 'View Details' : 'عرض التفاصيل'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCardId(isExpanded ? null : `${msg.id}:${card.id}`)
                                  }
                                  className="px-2 py-1.5 text-xs text-neutral-500 hover:text-[#050505]"
                                >
                                  {isExpanded
                                    ? lang === 'en'
                                      ? 'Less'
                                      : 'أقل'
                                    : lang === 'en'
                                      ? 'More'
                                      : 'المزيد'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Quick Starter / Follow-up Suggestion Buttons */}
                    {msg.quickReplies && msg.quickReplies.length > 0 && !isSending && (
                      <div className="flex flex-wrap gap-2 pt-0.5 max-w-3xl">
                        {msg.quickReplies.map((qr) => (
                          <button
                            key={`${msg.id}:${qr}`}
                            type="button"
                            onClick={() => handleSendMessage(qr)}
                            className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF5E8] border border-neutral-200 hover:border-[#C9982D] text-xs sm:text-[13px] font-semibold text-[#050505] transition-colors text-start leading-snug"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Explicit Booking Confirmation Summary Card */}
              {bookingDraft && bookingDraft.readyToConfirm && !submittedRefCode && (
                <div className="bg-[#050505] text-white border border-[#C9982D] rounded-2xl p-5 max-w-2xl space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-[#C9982D]" />
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#EDD5A4]">
                        {lang === 'en'
                          ? 'Booking Summary (Confirm to Submit)'
                          : 'ملخص طلب الحجز (بانتظار تأكيدك)'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBookingEditor((v) => !v)}
                      className="text-xs text-[#EDD5A4] hover:underline font-medium"
                    >
                      {showBookingEditor
                        ? lang === 'en'
                          ? 'Done'
                          : 'تم'
                        : lang === 'en'
                          ? 'Edit'
                          : 'تعديل'}
                    </button>
                  </div>

                  {!showBookingEditor ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-white/[0.05] rounded-xl p-3.5 border border-white/10">
                      <div>
                        <span className="text-neutral-400 block mb-0.5">
                          {lang === 'en' ? 'Name' : 'الاسم'}
                        </span>
                        <span className="font-semibold">{bookingDraft.fullName || '—'}</span>
                      </div>
                      <div>
                        <span className="text-neutral-400 block mb-0.5">
                          {lang === 'en' ? 'Phone' : 'الهاتف'}
                        </span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {bookingDraft.countryCode || '+966'} {bookingDraft.phone || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-400 block mb-0.5">
                          {lang === 'en' ? 'Service' : 'الخدمة'}
                        </span>
                        <span className="font-semibold">
                          {SERVICE_TYPE_LABELS[bookingDraft.serviceType || 'umrah']?.[lang]}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-400 block mb-0.5">
                          {lang === 'en' ? 'Destination' : 'الوجهة'}
                        </span>
                        <span className="font-semibold">{bookingDraft.destination || '—'}</span>
                      </div>
                      <div>
                        <span className="text-neutral-400 block mb-0.5">
                          {lang === 'en' ? 'Travel Date' : 'التاريخ'}
                        </span>
                        <span className="font-mono tabular-nums">{bookingDraft.travelDate || '—'}</span>
                      </div>
                      <div>
                        <span className="text-neutral-400 block mb-0.5">
                          {lang === 'en' ? 'Travelers' : 'المسافرون'}
                        </span>
                        <span className="font-mono tabular-nums">{bookingDraft.adultsCount || 1}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-xs text-[#050505]">
                      <input
                        type="text"
                        value={bookingDraft.fullName || ''}
                        onChange={(e) => setBookingDraft({ ...bookingDraft, fullName: e.target.value })}
                        placeholder={lang === 'en' ? 'Full Name' : 'الاسم الكامل'}
                        className="w-full px-3 py-2 rounded-lg bg-white text-xs"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={bookingDraft.countryCode || '+966'}
                          onChange={(e) => setBookingDraft({ ...bookingDraft, countryCode: e.target.value })}
                          className="px-2.5 py-2 rounded-lg bg-white text-xs"
                        >
                          {COUNTRY_DIAL_CODES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code}
                            </option>
                          ))}
                        </select>
                        <input
                          type="tel"
                          value={bookingDraft.phone || ''}
                          onChange={(e) => setBookingDraft({ ...bookingDraft, phone: e.target.value })}
                          placeholder={lang === 'en' ? 'Phone number' : 'رقم الجوال'}
                          className="col-span-2 px-3 py-2 rounded-lg bg-white text-xs"
                          dir="ltr"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={bookingDraft.destination || ''}
                          onChange={(e) => setBookingDraft({ ...bookingDraft, destination: e.target.value })}
                          placeholder={lang === 'en' ? 'Destination' : 'الوجهة'}
                          className="px-3 py-2 rounded-lg bg-white text-xs"
                        />
                        <input
                          type="date"
                          value={bookingDraft.travelDate || ''}
                          onChange={(e) => setBookingDraft({ ...bookingDraft, travelDate: e.target.value })}
                          className="px-3 py-2 rounded-lg bg-white text-xs"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleConfirmChatBooking}
                      disabled={submittingBooking}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-[#C9982D] hover:bg-[#E0B85A] text-[#050505] text-xs sm:text-sm font-bold transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      {submittingBooking ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>{lang === 'en' ? 'Confirm & Send Request' : 'تأكيد وإرسال الطلب'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onBookWithPrefill({
                          serviceType: bookingDraft.serviceType || 'umrah',
                          destination: bookingDraft.destination,
                          originCountry: bookingDraft.originCountry,
                          travelDate: bookingDraft.travelDate,
                          adultsCount: bookingDraft.adultsCount,
                          relatedItemTitle: bookingDraft.relatedItemTitle,
                        })
                      }
                      className="px-4 py-2.5 rounded-xl border border-white/25 hover:border-[#C9982D] text-xs font-medium text-neutral-200 transition-colors"
                    >
                      {lang === 'en' ? 'Full Form' : 'النموذج الكامل'}
                    </button>
                  </div>
                </div>
              )}

              {/* Waiting Indicator While AI Prepares Answer */}
              {isSending && (
                <div className="flex items-start" role="status" aria-live="polite">
                  <div className="bg-white border border-neutral-200 rounded-2xl rounded-bs-sm px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-neutral-600">
                    <span className="flex gap-1" aria-hidden="true">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C9982D] animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C9982D] animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C9982D] animate-bounce" />
                    </span>
                    <span>
                      {lang === 'en'
                        ? 'Preparing answer from Al Masar catalog...'
                        : 'جاري تجهيز الإجابة والتحقق من بيانات المسار...'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Active Voice Recording / Transcription Bar */}
            {micStatus !== 'idle' && (
              <div className="bg-[#050505] text-white px-4 sm:px-6 py-3 border-t border-[#C9982D]/40 flex items-center justify-between gap-3 shrink-0">
                {micStatus === 'recording' ? (
                  <>
                    <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                      <span className="font-semibold text-[#EDD5A4]">
                        {lang === 'en' ? 'Listening...' : 'جاري الاستماع إلى رسالتك الصوتية...'}
                      </span>
                      <span className="font-mono text-neutral-300 tabular-nums">
                        {formatRecordingTimer(recordingSeconds)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCancelRecording}
                        className="px-3 py-1.5 rounded-lg text-xs text-neutral-300 hover:bg-white/10"
                      >
                        {lang === 'en' ? 'Cancel' : 'إلغاء'}
                      </button>
                      <button
                        type="button"
                        onClick={handleStopAndSendRecording}
                        className="px-3.5 py-1.5 rounded-lg bg-[#C9982D] text-[#050505] text-xs font-bold flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{lang === 'en' ? 'Send Voice' : 'إرسال الصوت'}</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#EDD5A4]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#C9982D]" />
                    <span>
                      {lang === 'en'
                        ? 'Transcribing your voice message...'
                        : 'جاري تحويل التسجيل الصوتي إلى نص...'}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Input Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendMessage();
              }}
              className="bg-white border-t border-neutral-200 px-3.5 sm:px-6 py-3.5 sm:py-4 space-y-2.5 shrink-0"
            >
              <div className="flex items-center gap-2.5">
                {cfg.voiceEnabled && (
                  <button
                    type="button"
                    onClick={micStatus === 'recording' ? handleStopAndSendRecording : handleStartRecording}
                    disabled={isSending || micStatus === 'transcribing'}
                    title={lang === 'en' ? 'Speak your inquiry' : 'التحدث بالميكروفون'}
                    aria-label={lang === 'en' ? 'Voice input' : 'التسجيل الصوتي'}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D] ${
                      micStatus === 'recording'
                        ? 'bg-red-600 border-red-600 text-white'
                        : 'bg-[#FAFAFA] hover:bg-[#FAF5E8] border-neutral-300 hover:border-[#C9982D] text-[#050505]'
                    } disabled:opacity-50`}
                  >
                    {micStatus === 'recording' ? (
                      <Square className="w-4 h-4 fill-current" />
                    ) : (
                      <Mic className="w-5 h-5" />
                    )}
                  </button>
                )}

                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  maxLength={700}
                  disabled={isSending || micStatus !== 'idle'}
                  placeholder={
                    lang === 'en'
                      ? 'Type your inquiry about Hajj, Umrah, visas, flights, or offers...'
                      : 'اكتب سؤالك هنا عن الحج، العمرة، التأشيرات، الطيران أو العروض...'
                  }
                  className="flex-1 min-w-0 min-h-[44px] px-4 py-2.5 rounded-xl bg-neutral-100 focus:bg-white border border-neutral-200 focus:border-[#C9982D] text-sm sm:text-[15px] text-[#050505] placeholder:text-neutral-500 focus:outline-none transition-colors"
                />

                <button
                  type="submit"
                  disabled={!inputText.trim() || isSending || micStatus !== 'idle'}
                  aria-label={lang === 'en' ? 'Send message' : 'إرسال'}
                  className="h-11 px-4 sm:px-5 rounded-xl bg-[#050505] hover:bg-[#1A1A1A] border border-[#C9982D] text-[#EDD5A4] flex items-center justify-center gap-2 shrink-0 text-sm font-bold transition-colors disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D]"
                >
                  {isSending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">{lang === 'en' ? 'Send' : 'إرسال'}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 px-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy')}
                  className="inline-flex items-center gap-1.5 hover:text-[#050505] underline-offset-2 hover:underline"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C9982D]" />
                  <span>
                    {lang === 'en'
                      ? 'Privacy Notice · Audio is never stored'
                      : 'سياسة الخصوصية · لا يتم حفظ الصوت'}
                  </span>
                </button>

                <a
                  href={`https://wa.me/${saudiWaDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#8B691E] font-semibold hover:underline"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Direct WhatsApp' : 'واتساب مباشر'}</span>
                </a>
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
};
