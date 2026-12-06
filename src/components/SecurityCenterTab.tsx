import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { adminFetchSecurityLogs } from '../services/firestoreService';
import { fetchServerSecurityStatus, type ServerSecurityStatus } from '../services/securityClient';
import type { BookingRequest, Language, SecurityEventType, SecurityLogEntry } from '../types';

function formatLogTimestamp(value: unknown, lang: Language): string {
  try {
    let date: Date | null = null;
    if (value instanceof Date) {
      date = value;
    } else if (typeof value === 'string') {
      date = new Date(value);
    } else if (value && typeof value === 'object') {
      const maybeTs = value as { toDate?: () => Date; seconds?: number };
      if (typeof maybeTs.toDate === 'function') {
        date = maybeTs.toDate();
      } else if (typeof maybeTs.seconds === 'number') {
        date = new Date(maybeTs.seconds * 1000);
      }
    }
    if (!date || Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-GB', {
      dateStyle: 'short',
      timeStyle: 'medium',
    }).format(date);
  } catch {
    return '—';
  }
}

export const SecurityCenterTab: React.FC<{
  lang: Language;
  adminEmail?: string;
  bookings: BookingRequest[];
  onToast: (type: 'success' | 'error', text: string) => void;
}> = ({ lang, adminEmail, bookings, onToast }) => {
  const [logs, setLogs] = useState<SecurityLogEntry[]>([]);
  const [serverStatus, setServerStatus] = useState<ServerSecurityStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [eventFilter, setEventFilter] = useState<'all' | SecurityEventType>('all');

  const refreshTelemetry = useCallback(async () => {
    setLoading(true);
    try {
      const [auditLogs, srv] = await Promise.all([
        adminFetchSecurityLogs(),
        fetchServerSecurityStatus(),
      ]);
      setLogs(auditLogs);
      setServerStatus(srv);
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر تحميل سجل الأمان.' : 'Failed to load security audit data.');
    } finally {
      setLoading(false);
    }
  }, [lang, onToast]);

  useEffect(() => {
    refreshTelemetry();
  }, [refreshTelemetry]);

  const deniedLoginsCount = logs.filter((l) => l.eventType === 'admin_login_denied').length;
  const blockedServerCount = serverStatus?.metrics.totalBlockedCount ?? 0;
  const hasSuspiciousAlert = deniedLoginsCount >= 2 || blockedServerCount >= 3;

  const filteredLogs = logs.filter((l) =>
    eventFilter === 'all' ? true : l.eventType === eventFilter
  );

  const eventTypeMeta: Record<SecurityEventType, { ar: string; en: string }> = {
    admin_login_success: { ar: 'دخول إداري موثق', en: 'Admin Sign-In' },
    admin_login_denied: { ar: 'محاولة دخول مرفوضة', en: 'Access Denied' },
    admin_session_expired: { ar: 'انتهاء مهلة الجلسة', en: 'Session Expired' },
    admin_action: { ar: 'عملية إدارة', en: 'Admin Action' },
  };

  const severityBadgeCls: Record<SecurityLogEntry['severity'], string> = {
    info: 'bg-neutral-100 text-neutral-700 border-neutral-200',
    warning: 'bg-amber-50 text-amber-900 border-amber-300',
    critical: 'bg-red-50 text-red-800 border-red-200',
  };

  const activeControls = [
    {
      titleAr: 'بوابة Google OAuth + تحقق البريد المعتمد + RBAC',
      titleEn: 'Google OAuth + Verified Email + Firestore RBAC',
      active: Boolean(adminEmail),
      detailAr: 'الوصول مقتصر على الحساب المعتمد ومدراء قاعدة البيانات الموثقين فقط.',
      detailEn: 'Restricted strictly to authorized verified administrator accounts.',
    },
    {
      titleAr: 'قواعد أمان Firestore وتشفير فهرس تتبع الطلبات (SHA-256)',
      titleEn: 'Zero-Trust Firestore Rules & SHA-256 Order Lookup Isolation',
      active: true,
      detailAr: `حماية ${bookings.length} طلب حجز ومنع استعراض القوائم العامة، مع عزل التتبع في فهرس غير شخصي.`,
      detailEn: `Protects ${bookings.length} booking records with denied public listing and PII-free hash lookup.`,
    },
    {
      titleAr: 'قفل الجلسة التلقائي عند الخمول (30 دقيقة / حد أقصى 4 ساعات)',
      titleEn: 'Automatic Idle (30m) & Max-TTL (4h) Admin Session Lock',
      active: true,
      detailAr: 'يُغلق الجلسة تلقائياً ويسجل الخروج الأمني عند انقطاع التفاعل.',
      detailEn: 'Automatically expires session and signs out on inactivity or max TTL.',
    },
    {
      titleAr: 'ترويسات الأمان وسياستي CSP و X-Frame-Options في الخادم',
      titleEn: 'Express Security Headers & Content Security Policy (CSP)',
      active: serverStatus?.controls.securityHeadersEnabled ?? true,
      detailAr: 'تفعيل nosniff و Referrer-Policy و Permissions-Policy وعزل الإطارات.',
      detailEn: 'Enforces nosniff, Referrer-Policy, Permissions-Policy, and frame protection.',
    },
    {
      titleAr: 'تقييد معدل الطلبات (IP Sliding-Window Rate Limiting)',
      titleEn: 'IP Sliding-Window Rate Limiting',
      active: serverStatus?.controls.rateLimitingEnabled ?? true,
      detailAr: 'يحد من الطلبات المتكررة على الحجوزات والتواصل وتتبع الطلبات لمنع الإغراق.',
      detailEn: 'Throttles high-frequency form and tracking bursts by client IP.',
    },
    {
      titleAr: 'تحقق أمني موقع بالـ HMAC + مصيدة البوتات (Honeypot) + حارس CSRF',
      titleEn: 'HMAC Anti-Spam Math Challenge, Honeypot & CSRF Origin Guard',
      active:
        (serverStatus?.controls.antiSpamChallengeEnabled ?? true) &&
        (serverStatus?.controls.csrfOriginGuardEnabled ?? true),
      detailAr: 'تحدي رياضي أحادي الاستخدام وتحقق من سلامة المدخلات قبل الحفظ.',
      detailEn: 'Single-use HMAC token validation, honeypot field, and payload sanitization.',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-6 h-6 text-[#C9982D]" />
          <div>
            <h2 className="font-display text-xl font-bold text-[#050505]">
              {lang === 'ar' ? 'مركز الأمان وسجل المراقبة' : 'Security Center & Audit Trail'}
            </h2>
            <p className="text-xs text-neutral-500">
              {lang === 'ar'
                ? 'مراقبة طبقات الحماية الفعلية، محاولات الدخول، وحالة الخادم وقواعد البيانات.'
                : 'Monitor active protection layers, admin login events, server throttles, and audit history.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={refreshTelemetry}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#050505] text-[#EDD5A4] border border-[#C9982D]/60 text-xs font-bold rounded-lg hover:bg-[#141414] disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{lang === 'ar' ? 'تحديث البيانات الأمنية' : 'Refresh Telemetry'}</span>
        </button>
      </div>

      {/* Suspicious Activity Alert */}
      {hasSuspiciousAlert && (
        <div className="p-4 rounded-2xl border border-red-300 bg-red-50/90 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-red-950 space-y-1">
            <p className="font-bold">
              {lang === 'ar'
                ? 'تنبيه أمني: تم رصد محاولات وصول أو إرسال مرفوضة'
                : 'Security Notice: Rejected Access or Automated Requests Detected'}
            </p>
            <p className="text-red-800">
              {lang === 'ar'
                ? `سُجلت ${deniedLoginsCount} محاولة دخول غير مخولة في سجل قاعدة البيانات و ${blockedServerCount} عملية محظورة في الخادم. يرجى مراجعة الجدول أدناه.`
                : `Detected ${deniedLoginsCount} unauthorized admin sign-in attempts and ${blockedServerCount} server-blocked submissions. Review the audit trail below.`}
            </p>
          </div>
        </div>
      )}

      {/* Summary Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-2xl p-5">
          <p className="text-xs text-neutral-500 mb-1">
            {lang === 'ar' ? 'الحساب الإداري النشط' : 'Active Admin Account'}
          </p>
          <p className="text-sm font-bold text-[#050505] truncate" dir="ltr">
            {adminEmail || '—'}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-5">
          <p className="text-xs text-neutral-500 mb-1">
            {lang === 'ar' ? 'الطلبات المحجوبة بالخادم' : 'Server-Blocked Attempts'}
          </p>
          <p className="font-mono text-2xl font-bold text-[#A37C28] tabular-nums">
            {serverStatus ? serverStatus.metrics.totalBlockedCount : '—'}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-5">
          <p className="text-xs text-neutral-500 mb-1">
            {lang === 'ar' ? 'محاولات دخول غير مخولة' : 'Denied Login Events'}
          </p>
          <p className="font-mono text-2xl font-bold text-[#050505] tabular-nums">
            {deniedLoginsCount}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-5">
          <p className="text-xs text-neutral-500 mb-1">
            {lang === 'ar' ? 'إجمالي سجلات التدقيق' : 'Audit Log Entries'}
          </p>
          <p className="font-mono text-2xl font-bold text-[#050505] tabular-nums">{logs.length}</p>
        </div>
      </div>

      {/* Active Security Controls Matrix */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#C9982D]" />
          <h3 className="font-display text-lg font-bold text-[#050505]">
            {lang === 'ar' ? 'مصفوفة الحماية النشطة' : 'Active Security Controls'}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activeControls.map((ctrl, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/70 flex items-start gap-3"
            >
              <CheckCircle2
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  ctrl.active ? 'text-[#C9982D]' : 'text-neutral-400'
                }`}
              />
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-bold text-[#050505]">
                  {lang === 'ar' ? ctrl.titleAr : ctrl.titleEn}
                </p>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {lang === 'ar' ? ctrl.detailAr : ctrl.detailEn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Server Blocked Requests Preview */}
      {serverStatus && serverStatus.recentEvents.length > 0 && (
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-[#C9982D]" />
            <h3 className="font-display text-base font-bold text-[#050505]">
              {lang === 'ar'
                ? 'أحدث تنبيهات الحماية من الخادم (Rate Limit / Anti-Spam)'
                : 'Recent Server Protection Events (Rate Limit / Anti-Spam)'}
            </h3>
          </div>
          <div className="divide-y divide-neutral-100">
            {serverStatus.recentEvents.slice(0, 10).map((ev) => (
              <div key={ev.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <span className="font-semibold text-[#050505]">
                    {lang === 'ar' ? ev.summaryAr : ev.summaryEn}
                  </span>
                  <span className="text-neutral-400 mx-2 font-mono">{ev.eventType}</span>
                </div>
                <span className="font-mono text-[11px] text-neutral-500 tabular-nums" dir="ltr">
                  {formatLogTimestamp(ev.createdAtIso, lang)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Firestore Security Logs Table */}
      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#C9982D]" />
            <h3 className="font-display text-base font-bold text-[#050505]">
              {lang === 'ar' ? 'سجل التدقيق الأمني المحفوظ (Firestore)' : 'Immutable Security Audit Log'}
            </h3>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                'all',
                'admin_login_success',
                'admin_login_denied',
                'admin_session_expired',
                'admin_action',
              ] as const
            ).map((evKey) => (
              <button
                key={evKey}
                type="button"
                onClick={() => setEventFilter(evKey)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  eventFilter === evKey
                    ? 'bg-[#050505] text-[#EDD5A4]'
                    : 'bg-neutral-100 text-neutral-600 hover:text-[#050505]'
                }`}
              >
                {evKey === 'all'
                  ? lang === 'ar'
                    ? 'الكل'
                    : 'All'
                  : lang === 'ar'
                    ? eventTypeMeta[evKey].ar
                    : eventTypeMeta[evKey].en}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-neutral-500">
              {lang === 'ar' ? 'لا توجد أحداث مسجلة ضمن هذا التصنيف.' : 'No audit events match this filter.'}
            </div>
          ) : (
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-600">
                <tr>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الوقت' : 'Timestamp'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'النوع' : 'Event'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'المستوى' : 'Severity'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'المنفذ' : 'Actor'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'التفاصيل' : 'Summary'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'المسار' : 'Target'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-neutral-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-neutral-500 whitespace-nowrap tabular-nums" dir="ltr">
                      {formatLogTimestamp(entry.createdAt, lang)}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#050505] whitespace-nowrap">
                      {lang === 'ar'
                        ? eventTypeMeta[entry.eventType]?.ar || entry.eventType
                        : eventTypeMeta[entry.eventType]?.en || entry.eventType}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded border text-[11px] font-medium ${
                          severityBadgeCls[entry.severity] || severityBadgeCls.info
                        }`}
                      >
                        {entry.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-neutral-600" dir="ltr">
                      {entry.actorEmail || '—'}
                    </td>
                    <td className="py-3 px-4 text-neutral-700">
                      {lang === 'ar' ? entry.summaryAr : entry.summaryEn}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-neutral-500" dir="ltr">
                      {entry.targetPath || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Honest External Hardening Recommendations */}
      <div className="bg-[#050505] text-white rounded-2xl border border-[#C9982D]/35 p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-[#EDD5A4]">
          {lang === 'ar'
            ? 'إجراءات تقوية إضافية تتطلب تفعيلاً من لوحة Firebase والاستضافة'
            : 'External Hardening Steps (Firebase Console & Hosting)'}
        </h3>
        <p className="text-xs text-neutral-300 leading-relaxed">
          {lang === 'ar'
            ? 'لتحقيق أقصى حماية في بيئة الإنتاج الفعلية، لا يمكن للتطبيق وحده تفعيل الخيارات المرتبطة بالبنية التحتية السحابية، لذا يُوصى باستكمال الخطوات التالية خارج الكود:'
            : 'For maximum production security, the following infrastructure-level protections require enabling outside application code:'}
        </p>
        <ul className="space-y-2 text-xs text-neutral-200 list-disc list-inside leading-relaxed">
          <li>
            <strong>{lang === 'ar' ? 'المصادقة الثنائية (MFA / 2SV):' : 'Multi-Factor Authentication (MFA):'}</strong>{' '}
            {serverStatus?.controls.mfaEnforcementNote ||
              'Enable Google 2-Step Verification on the super-admin account and Firebase Auth MFA policy in Firebase Console.'}
          </li>
          <li>
            <strong>{lang === 'ar' ? 'تفعيل Firebase App Check (reCAPTCHA Enterprise):' : 'Firebase App Check (reCAPTCHA Enterprise):'}</strong>{' '}
            {serverStatus?.controls.appCheckNote ||
              'Register site key in Firebase Console -> App Check to enforce hardware/browser attestation on Firestore calls.'}
          </li>
          <li>
            <strong>{lang === 'ar' ? 'النطاق الرسمي وشهادة TLS/HTTPS:' : 'Production HTTPS / TLS Custom Domain:'}</strong>{' '}
            {serverStatus?.controls.httpsRedirectNote ||
              'Terminate HTTPS/TLS cleanly on Cloud Run or custom hosting reverse proxy in production.'}
          </li>
        </ul>
      </div>
    </div>
  );
};
