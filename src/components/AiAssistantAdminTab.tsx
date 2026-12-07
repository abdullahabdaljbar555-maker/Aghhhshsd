import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Mic,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  Volume2,
} from 'lucide-react';
import { DEFAULT_AI_ASSISTANT_SETTINGS, SERVICE_CATEGORIES } from '../data/defaults';
import {
  adminDeleteAiAssistantLog,
  adminSaveAiAssistantSettings,
  logSecurityEvent,
} from '../services/firestoreService';
import type {
  AiAssistantLog,
  AiAssistantSettings,
  Language,
  ServiceCategoryKey,
  TtsVoiceName,
} from '../types';

const TTS_VOICE_OPTIONS: { value: TtsVoiceName; labelAr: string; labelEn: string }[] = [
  { value: 'Zephyr', labelAr: 'Zephyr — متوازن وواضح (موصى به)', labelEn: 'Zephyr — Balanced & Clear (Recommended)' },
  { value: 'Kore', labelAr: 'Kore — هادئ ومهني', labelEn: 'Kore — Calm & Professional' },
  { value: 'Aoede', labelAr: 'Aoede — دافئ وودود', labelEn: 'Aoede — Warm & Friendly' },
  { value: 'Charon', labelAr: 'Charon — رصين وعميق', labelEn: 'Charon — Deep & Composed' },
  { value: 'Puck', labelAr: 'Puck — نشط وسريع', labelEn: 'Puck — Energetic & Crisp' },
  { value: 'Orus', labelAr: 'Orus — رسمي ومباشر', labelEn: 'Orus — Formal & Direct' },
];

interface AiAssistantAdminTabProps {
  lang: Language;
  aiSettings: AiAssistantSettings;
  aiLogs: AiAssistantLog[];
  adminEmail?: string;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const AiAssistantAdminTab: React.FC<AiAssistantAdminTabProps> = ({
  lang,
  aiSettings,
  aiLogs,
  adminEmail,
  onRefresh,
  onToast,
}) => {
  const [form, setForm] = useState<AiAssistantSettings>({
    ...DEFAULT_AI_ASSISTANT_SETTINGS,
    ...aiSettings,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({ ...DEFAULT_AI_ASSISTANT_SETTINGS, ...aiSettings });
  }, [aiSettings]);

  const metrics = useMemo(() => {
    let conversations = 0;
    let inquiries = 0;
    let blocked = 0;
    let voice = 0;
    let bookings = 0;
    let errors = 0;

    for (const item of aiLogs) {
      if (item.eventType === 'conversation_started') conversations += 1;
      else if (item.eventType === 'inquiry_answered') inquiries += 1;
      else if (item.eventType === 'off_topic_blocked' || item.eventType === 'injection_blocked') blocked += 1;
      else if (item.eventType === 'voice_used') voice += 1;
      else if (item.eventType === 'booking_submitted') bookings += 1;
      else if (item.eventType === 'technical_error') errors += 1;
    }

    return { conversations, inquiries, blocked, voice, bookings, errors };
  }, [aiLogs]);

  const toggleCategory = (key: ServiceCategoryKey) => {
    const current = form.allowedCategories || [];
    const exists = current.includes(key);
    const next = exists ? current.filter((c) => c !== key) : [...current, key];
    setForm({ ...form, allowedCategories: next });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSaveAiAssistantSettings(form);
      void logSecurityEvent({
        eventType: 'admin_action',
        severity: 'info',
        actorEmail: adminEmail,
        summaryAr: `تحديث إعدادات مساعد المسار الذكي (${form.enabled ? 'مفعّل' : 'متوقف'})`,
        summaryEn: `Updated AI Assistant settings (${form.enabled ? 'Enabled' : 'Disabled'})`,
        targetPath: 'ai_assistant_settings/default',
      });
      await onRefresh();
      onToast('success', lang === 'ar' ? 'تم حفظ إعدادات المساعد الذكي بنجاح.' : 'AI Assistant settings saved.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حفظ إعدادات المساعد الذكي.' : 'Failed to save AI settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#050505] border border-[#C9982D] flex items-center justify-center text-[#EDD5A4]">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#050505]">
              {lang === 'ar' ? 'إدارة مساعد المسار الذكي (AL MASAR AI)' : 'Al Masar Smart Assistant Control'}
            </h2>
            <p className="text-xs text-neutral-500">
              {lang === 'ar'
                ? 'التحكم الكامل بتفعيل المساعد، الرسالة الترحيبية، التوجيهات المعتمدة، الصوت، ومؤشرات الأداء.'
                : 'Configure availability, welcome message, approved knowledge notes, voice controls, and privacy-safe analytics.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void onRefresh()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 hover:border-[#C9982D] text-xs font-semibold text-[#050505]"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#C9982D]" />
          <span>{lang === 'ar' ? 'تحديث الإحصائيات' : 'Refresh Metrics'}</span>
        </button>
      </div>

      {/* Analytics KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-neutral-200 rounded-2xl p-4">
          <p className="text-[11px] text-neutral-500">{lang === 'ar' ? 'المحادثات' : 'Conversations'}</p>
          <p className="font-mono text-2xl font-bold text-[#050505] tabular-nums mt-1">{metrics.conversations}</p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-4">
          <p className="text-[11px] text-neutral-500">{lang === 'ar' ? 'الاستفسارات المجابة' : 'Answered'}</p>
          <p className="font-mono text-2xl font-bold text-[#A37C28] tabular-nums mt-1">{metrics.inquiries}</p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-4">
          <p className="text-[11px] text-neutral-500">{lang === 'ar' ? 'محادثات صوتية' : 'Voice Inquiries'}</p>
          <p className="font-mono text-2xl font-bold text-[#050505] tabular-nums mt-1">{metrics.voice}</p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-4">
          <p className="text-[11px] text-neutral-500">{lang === 'ar' ? 'طلبات حجز مرسلة' : 'AI Bookings'}</p>
          <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">{metrics.bookings}</p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-4">
          <p className="text-[11px] text-neutral-500">{lang === 'ar' ? 'موضوعات محجوبة' : 'Out-of-Scope Blocked'}</p>
          <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-1">{metrics.blocked}</p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-4">
          <p className="text-[11px] text-neutral-500">{lang === 'ar' ? 'أخطاء تقنية' : 'Technical Errors'}</p>
          <p className="font-mono text-2xl font-bold text-red-700 tabular-nums mt-1">{metrics.errors}</p>
        </div>
      </div>

      {/* Configuration Form */}
      <form onSubmit={handleSave} className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-6">
        {/* Enable Toggle & Voice Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pb-5 border-b border-neutral-100">
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 cursor-pointer">
            <div>
              <span className="block text-xs font-bold text-[#050505]">
                {lang === 'ar' ? 'تفعيل المساعد الذكي' : 'Enable AI Assistant'}
              </span>
              <span className="text-[11px] text-neutral-500">
                {lang === 'ar' ? 'إظهار/إخفاء أيقونة المساعد في الموقع' : 'Show/hide assistant across site'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              className="w-4 h-4 accent-[#C9982D]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 cursor-pointer">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#C9982D]" />
              <div>
                <span className="block text-xs font-bold text-[#050505]">
                  {lang === 'ar' ? 'إدخال صوتي (ميكروفون)' : 'Voice Input (Mic)'}
                </span>
                <span className="text-[11px] text-neutral-500">
                  {lang === 'ar' ? 'تحويل صوت العميل لنص عربي' : 'Speech-to-text transcription'}
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.voiceEnabled}
              onChange={(e) => setForm({ ...form, voiceEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#C9982D]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 cursor-pointer">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[#C9982D]" />
              <div>
                <span className="block text-xs font-bold text-[#050505]">
                  {lang === 'ar' ? 'نطق الردود بالصوت' : 'Voice Playback (TTS)'}
                </span>
                <span className="text-[11px] text-neutral-500">
                  {lang === 'ar' ? 'زر استماع للرد عند الطلب' : 'On-demand audio reply button'}
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.ttsEnabled}
              onChange={(e) => setForm({ ...form, ttsEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#C9982D]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 cursor-pointer">
            <div>
              <span className="block text-xs font-bold text-[#050505]">
                {lang === 'ar' ? 'نطق تلقائي للردود' : 'Auto-Speak Replies'}
              </span>
              <span className="text-[11px] text-neutral-500">
                {lang === 'ar' ? 'ينصح بإيقافه لتوفير الاستهلاك' : 'Off recommended to save quota'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={form.autoSpeakResponses}
              onChange={(e) => setForm({ ...form, autoSpeakResponses: e.target.checked })}
              className="w-4 h-4 accent-[#C9982D]"
            />
          </label>
        </div>

        {/* Identity & Welcome Messages */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              {lang === 'ar' ? 'اسم المساعد (عربي)' : 'Assistant Name (AR)'}
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={form.assistantNameAr}
              onChange={(e) => setForm({ ...form, assistantNameAr: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              {lang === 'ar' ? 'اسم المساعد (إنجليزي)' : 'Assistant Name (EN)'}
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={form.assistantNameEn}
              onChange={(e) => setForm({ ...form, assistantNameEn: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              {lang === 'ar' ? 'الرسالة الترحيبية الافتتاحية (عربي)' : 'Welcome Message (AR)'}
            </label>
            <textarea
              rows={3}
              required
              maxLength={600}
              value={form.welcomeMessageAr}
              onChange={(e) => setForm({ ...form, welcomeMessageAr: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              {lang === 'ar' ? 'الرسالة الترحيبية الافتتاحية (إنجليزي)' : 'Welcome Message (EN)'}
            </label>
            <textarea
              rows={3}
              required
              maxLength={600}
              value={form.welcomeMessageEn}
              onChange={(e) => setForm({ ...form, welcomeMessageEn: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              dir="ltr"
            />
          </div>
        </div>

        {/* Persona & Approved Knowledge Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              {lang === 'ar' ? 'أسلوب ونبرة المساعد (عربي)' : 'Assistant Persona & Tone (AR)'}
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={form.personaAr}
              onChange={(e) => setForm({ ...form, personaAr: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              {lang === 'ar'
                ? 'معلومات وملاحظات إضافية معتمدة يلتزم بها المساعد (سياسات، مواسم، تنبيهات)'
                : 'Admin-Approved Knowledge Notes (Seasonal policies, instructions)'}
            </label>
            <textarea
              rows={3}
              maxLength={2500}
              value={form.approvedNotesAr}
              onChange={(e) => setForm({ ...form, approvedNotesAr: e.target.value })}
              placeholder={
                lang === 'ar'
                  ? 'مثال: تنويه للعملاء بأن مواعيد باصات النقل الدولية تتأكد يومياً قبل الرحلة عبر مكتبنا...'
                  : 'e.g., Clarify overland coach departure check-in times...'
              }
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
            />
          </div>
        </div>

        {/* Allowed Service Divisions & TTS Voice */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#050505]">
              {lang === 'ar' ? 'الأقسام المسموح للمساعد بالرد عنها:' : 'Enabled Service Divisions for AI:'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SERVICE_CATEGORIES.map((cat) => {
                const active = (form.allowedCategories || []).includes(cat.key);
                return (
                  <label
                    key={cat.key}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                      active ? 'bg-[#FAF5E8] border-[#C9982D] font-semibold text-[#050505]' : 'bg-white border-neutral-200 text-neutral-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleCategory(cat.key)}
                      className="accent-[#C9982D]"
                    />
                    <span>{lang === 'ar' ? cat.titleAr : cat.titleEn}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#050505] mb-1.5">
                {lang === 'ar' ? 'نبرة الصوت (TTS Voice)' : 'TTS Speaker Voice'}
              </label>
              <select
                value={form.ttsVoice}
                onChange={(e) => setForm({ ...form, ttsVoice: e.target.value as TtsVoiceName })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              >
                {TTS_VOICE_OPTIONS.map((v) => (
                  <option key={v.value} value={v.value}>
                    {lang === 'ar' ? v.labelAr : v.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#050505] mb-1.5">
                {lang === 'ar' ? 'أقصى عدد رسائل في الجلسة' : 'Max Messages / Session'}
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={form.maxTurnsPerSession}
                onChange={(e) =>
                  setForm({ ...form, maxTurnsPerSession: Math.max(5, Math.min(60, Number(e.target.value) || 24)) })
                }
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
          <div className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
            <CheckCircle2 className="w-4 h-4 text-[#C9982D]" />
            <span>
              {lang === 'ar'
                ? 'يرتبط المساعد تلقائياً بجدول الأسئلة الشائعة والعروض والخدمات النشطة.'
                : 'Grounded live in Firestore active FAQs, offers, programs & services.'}
            </span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] text-[#EDD5A4] text-xs sm:text-sm font-bold rounded-xl transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4 text-[#C9982D]" />
            <span>{saving ? (lang === 'ar' ? 'جاري الحفظ...' : 'Saving...') : (lang === 'ar' ? 'حفظ الإعدادات' : 'Save Settings')}</span>
          </button>
        </div>
      </form>

      {/* Telemetry & Guard Log */}
      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#C9982D]" />
            <h3 className="font-display text-sm sm:text-base font-bold text-[#050505]">
              {lang === 'ar' ? 'سجل نشاط المساعد ومحاولات الحماية (بدون بيانات شخصية للعملاء)' : 'AI Activity & Guard Logs (Zero PII)'}
            </h3>
          </div>
          <span className="text-[11px] font-mono text-neutral-500">{aiLogs.length}</span>
        </div>

        {aiLogs.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-neutral-500">
            {lang === 'ar' ? 'لا توجد أحداث مسجلة بعد.' : 'No AI assistant events logged yet.'}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 max-h-80 overflow-y-auto">
            {aiLogs.slice(0, 60).map((log) => (
              <div key={log.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  {log.severity === 'critical' ? (
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                  ) : log.severity === 'warning' ? (
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-[#050505] truncate">
                      {lang === 'en' ? log.summaryEn : log.summaryAr}
                    </p>
                    <p className="text-[10px] font-mono text-neutral-400">
                      {log.eventType}
                      {log.errorCode ? ` · ${log.errorCode}` : ''}
                    </p>
                  </div>
                </div>
                {log.id && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!log.id) return;
                      await adminDeleteAiAssistantLog(log.id);
                      await onRefresh();
                    }}
                    className="p-1.5 text-neutral-400 hover:text-red-600 rounded"
                    aria-label="Delete log"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
