import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSearch,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { DualWhatsAppButtons } from '../components/DualWhatsAppButtons';
import {
  BlurFadeText,
  FadeUpSection,
  MagneticButton,
  SplitWordReveal,
} from '../components/MotionPrimitives';
import {
  BOOKING_STATUS_META,
  BOOKING_STATUS_ORDER,
  SERVICE_TYPE_LABELS,
} from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { lookupBookingStatus, normalizeDigits } from '../services/firestoreService';
import { verifyServerSubmission } from '../services/securityClient';
import type { BookingStatusLookup, Language, SiteSettings } from '../types';

interface TrackOrderPageProps {
  lang: Language;
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

function formatTs(ts: unknown, lang: Language): string {
  if (!ts) return '—';
  const asObj = ts as { toDate?: () => Date };
  if (typeof asObj?.toDate === 'function') {
    return asObj.toDate().toLocaleString(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  return '—';
}

export const TrackOrderPage: React.FC<TrackOrderPageProps> = ({
  lang,
  settings,
  onNavigate,
}) => {
  const t = TRANSLATIONS[lang];
  const [referenceCode, setReferenceCode] = useState('');
  const [phone, setPhone] = useState('');
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [result, setResult] = useState<BookingStatusLookup | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setHasSearched(false);

    const cleanRef = normalizeDigits(referenceCode).trim().toUpperCase();
    const cleanPhoneDigits = normalizeDigits(phone).replace(/\D/g, '');

    if (cleanRef.length < 4 || !/^[A-Z0-9\-]+$/.test(cleanRef)) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال الرقم المرجعي للطلب بشكل صحيح (مثال: MAS-2026-4812AB).'
          : 'Please enter a valid booking reference code (e.g. MAS-2026-4812AB).'
      );
      return;
    }

    if (cleanPhoneDigits.length < 5) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال رقم الهاتف المسجل مع الطلب للتحقق.'
          : 'Please enter the phone number linked to the request.'
      );
      return;
    }

    setSearching(true);
    try {
      const serverCheck = await verifyServerSubmission({ action: 'track' });
      if (!serverCheck.ok) {
        setErrorMsg(
          lang === 'ar'
            ? serverCheck.messageAr || 'تم تجاوز الحد المسموح للاستعلام. يرجى الانتظار قليلاً.'
            : serverCheck.messageEn || 'Rate limit reached. Please try again shortly.'
        );
        return;
      }

      const found = await lookupBookingStatus(cleanRef, cleanPhoneDigits);
      setResult(found);
      setHasSearched(true);
    } catch {
      setErrorMsg(t.common.errorGeneric);
    } finally {
      setSearching(false);
    }
  };

  const activeStatusMeta = result ? BOOKING_STATUS_META[result.status] || BOOKING_STATUS_META.new : null;

  const progressSteps = BOOKING_STATUS_ORDER.filter(
    (s) => s !== 'cancelled'
  ); // new -> reviewing -> contacted -> confirmed -> completed

  const currentLinearIdx = result
    ? result.status === 'new'
      ? 0
      : result.status === 'reviewing' || result.status === 'awaiting_info'
        ? 1
        : result.status === 'contacted' || result.status === 'in_progress'
          ? 2
          : result.status === 'confirmed'
            ? 3
            : result.status === 'completed'
              ? 4
              : -1
    : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
      <div className="space-y-4">
        <div className="inline-flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#C9982D]" />
          <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
            {lang === 'ar' ? 'بوابة الاستعلام الآمنة' : 'SECURE ORDER TRACKING'}
          </span>
        </div>

        <SplitWordReveal
          as="h1"
          text={t.trackOrder.pageTitle}
          immediate
          className="font-display text-3xl sm:text-5xl font-bold text-[#050505] leading-tight"
        />

        <BlurFadeText immediate delay={0.12}>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
            {t.trackOrder.pageSubtitle}
          </p>
        </BlurFadeText>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF5E8] border border-[#C9982D]/35 text-xs font-semibold text-[#8B691E]">
          <Lock className="w-3.5 h-3.5 text-[#C9982D] shrink-0" />
          <span>{t.trackOrder.privacyBadge}</span>
        </div>
      </div>

      {/* Verification Form */}
      <FadeUpSection delay={0.1}>
        <form
          onSubmit={handleTrack}
          className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5"
          noValidate
        >
          {errorMsg && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-neutral-800 mb-1.5">
                {t.trackOrder.refCodeLabel} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                dir="ltr"
                maxLength={32}
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value.toUpperCase())}
                placeholder={t.trackOrder.refCodePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 font-mono text-sm text-[#050505] uppercase focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-neutral-800 mb-1.5">
                {t.trackOrder.phoneLabel} <span className="text-red-600">*</span>
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                maxLength={24}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t.trackOrder.phonePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => onNavigate('/booking')}
              className="text-xs font-semibold text-neutral-600 hover:text-[#A37C28] underline underline-offset-4"
            >
              {t.booking.newRequestBtn}
            </button>

            <MagneticButton
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] disabled:opacity-60 text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl shadow-[0_8px_22px_-8px_rgba(201,152,45,0.4)] transition-all"
            >
              {searching ? (
                <Loader2 className="w-4 h-4 text-[#C9982D] animate-spin" />
              ) : (
                <Search className="w-4 h-4 text-[#C9982D]" />
              )}
              <span>{searching ? t.trackOrder.searching : t.trackOrder.searchBtn}</span>
            </MagneticButton>
          </div>
        </form>
      </FadeUpSection>

      {/* Search Results */}
      {hasSearched && !result && (
        <FadeUpSection className="bg-white border border-neutral-200 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-neutral-100 border border-neutral-200 text-neutral-600 flex items-center justify-center mx-auto">
            <FileSearch className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#050505]">
            {t.trackOrder.notFoundTitle}
          </h2>
          <p className="text-sm text-neutral-600 max-w-md mx-auto leading-relaxed">
            {t.trackOrder.notFoundDesc}
          </p>
          <div className="pt-2 flex justify-center">
            <DualWhatsAppButtons lang={lang} settings={settings} contextTitle={referenceCode} compact />
          </div>
        </FadeUpSection>
      )}

      {result && activeStatusMeta && (
        <FadeUpSection className="bg-white border border-[#C9982D]/45 rounded-3xl p-6 sm:p-8 shadow-sm space-y-7">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-100">
            <div>
              <p className="text-xs text-neutral-500 mb-1">{t.booking.refLabel}</p>
              <p className="font-mono text-2xl font-bold text-[#050505] tabular-nums" dir="ltr">
                {result.referenceCode}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold self-start ${activeStatusMeta.badgeCls}`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{lang === 'ar' ? activeStatusMeta.ar : activeStatusMeta.en}</span>
            </span>
          </div>

          {/* Visual 5-stage Stepper */}
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {progressSteps.map((stepKey, idx) => {
                const meta = BOOKING_STATUS_META[stepKey];
                const isDoneOrCurrent =
                  result.status !== 'rejected' &&
                  result.status !== 'cancelled' &&
                  idx <= currentLinearIdx;
                const isCurrent =
                  result.status === stepKey ||
                  (result.status === 'awaiting_info' && stepKey === 'reviewing') ||
                  (result.status === 'in_progress' && stepKey === 'contacted');
                return (
                  <div
                    key={stepKey}
                    className={`p-3.5 rounded-2xl border transition-colors ${
                      isCurrent
                        ? 'bg-[#050505] border-[#C9982D] text-white'
                        : isDoneOrCurrent
                          ? 'bg-[#FAF5E8] border-[#C9982D]/40 text-[#050505]'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-xs font-bold tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {isDoneOrCurrent ? (
                        <CheckCircle2
                          className={`w-4 h-4 ${isCurrent ? 'text-[#E0B85A]' : 'text-[#A37C28]'}`}
                        />
                      ) : (
                        <Clock className="w-4 h-4 opacity-50" />
                      )}
                    </div>
                    <p className="font-display text-xs sm:text-sm font-bold leading-snug">
                      {lang === 'ar' ? meta.ar : meta.en}
                    </p>
                  </div>
                );
              })}
            </div>

            <p className="text-sm text-neutral-700 leading-relaxed mt-4 bg-neutral-50 border border-neutral-200 rounded-xl p-4">
              {lang === 'ar' ? activeStatusMeta.descAr : activeStatusMeta.descEn}
            </p>
          </div>

          {/* Public Reason / Note when provided by Admin */}
          {result.statusReason && result.statusReason.trim() && (
            <div className="p-4 rounded-xl bg-[#FAF5E8] border border-[#C9982D]/45 space-y-1">
              <p className="text-xs font-bold text-[#8B691E]">
                {t.trackOrder.statusReasonLabel}
              </p>
              <p className="text-sm text-[#050505] leading-relaxed">{result.statusReason}</p>
            </div>
          )}

          {/* Metadata Summary (Strictly Non-PII) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-100">
              <p className="text-xs text-neutral-500 mb-1">{t.trackOrder.serviceLabel}</p>
              <p className="font-semibold text-[#050505]">
                {lang === 'ar'
                  ? SERVICE_TYPE_LABELS[result.serviceType]?.ar
                  : SERVICE_TYPE_LABELS[result.serviceType]?.en}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-100">
              <p className="text-xs text-neutral-500 mb-1">{t.trackOrder.destinationLabel}</p>
              <p className="font-semibold text-[#050505]">{result.destinationLabel}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-100">
              <p className="text-xs text-neutral-500 mb-1">{t.trackOrder.submittedAtLabel}</p>
              <p className="font-medium text-[#050505] text-xs tabular-nums">
                {formatTs(result.createdAt, lang)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-100">
              <p className="text-xs text-neutral-500 mb-1">{t.trackOrder.updatedAtLabel}</p>
              <p className="font-medium text-[#050505] text-xs tabular-nums">
                {formatTs(result.updatedAt, lang)}
              </p>
            </div>
          </div>

          {/* Direct WhatsApp Escalation */}
          <div className="pt-4 border-t border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs font-semibold text-neutral-600">
              {t.trackOrder.escalationHeading}
            </p>
            <DualWhatsAppButtons
              lang={lang}
              settings={settings}
              contextTitle={`${result.referenceCode} - ${result.destinationLabel}`}
              compact
            />
          </div>
        </FadeUpSection>
      )}
    </div>
  );
};
