import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Info,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { COUNTRY_DIAL_CODES, SERVICE_TYPE_LABELS } from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { createBookingRequest, normalizeDigits } from '../services/firestoreService';
import {
  fetchSecurityChallenge,
  verifyServerSubmission,
  type SecurityChallenge,
} from '../services/securityClient';
import { DualWhatsAppButtons } from './DualWhatsAppButtons';
import type { BookingPrefill, Language, ServiceBookingType, SiteSettings } from '../types';

interface BookingFormProps {
  lang: Language;
  prefill?: BookingPrefill | null;
  settings?: SiteSettings;
  lockedServiceType?: boolean;
  onSuccessToast: (msg: string) => void;
  onErrorToast: (msg: string) => void;
  onBackHome?: () => void;
  onTrackOrder?: () => void;
}

const BOOKING_FORM_TYPES: ServiceBookingType[] = [
  'flight',
  'umrah',
  'hajj',
  'visa',
  'transport',
  'security_approval',
];

export const BookingForm: React.FC<BookingFormProps> = ({
  lang,
  prefill,
  settings,
  lockedServiceType = false,
  onSuccessToast,
  onErrorToast,
  onBackHome,
  onTrackOrder,
}) => {
  const t = TRANSLATIONS[lang];
  const todayStr = new Date().toISOString().split('T')[0];
  const ForwardArrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  const [step, setStep] = useState<1 | 2 | 3>(() =>
    lockedServiceType || prefill?.serviceType ? 2 : 1
  );

  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('+966');
  const [phone, setPhone] = useState('');
  const [serviceType, setServiceType] = useState<ServiceBookingType>(prefill?.serviceType || 'flight');
  const [originCountry, setOriginCountry] = useState(prefill?.originCountry || '');
  const [destination, setDestination] = useState(prefill?.destination || '');
  const [travelDate, setTravelDate] = useState(prefill?.travelDate || '');
  const [adultsCount, setAdultsCount] = useState(prefill?.adultsCount || 1);
  const [childrenCount, setChildrenCount] = useState(0);
  const [details, setDetails] = useState('');
  const [relatedItemTitle, setRelatedItemTitle] = useState(prefill?.relatedItemTitle || '');

  // Smart sub-fields
  const [visaCategory, setVisaCategory] = useState<'umrah_visa' | 'work_visa' | 'family_visit'>('work_visa');
  const [pilgrimageTier, setPilgrimageTier] = useState<'umrah' | 'hajj'>(
    prefill?.serviceType === 'hajj' ? 'hajj' : 'umrah'
  );
  const [clearanceCountry, setClearanceCountry] = useState<'egypt' | 'jordan'>('egypt');
  const [clearanceType, setClearanceType] = useState<'visit' | 'medical' | 'study' | 'work' | 'other'>('visit');

  // Security anti-spam challenge & honeypot
  const [challenge, setChallenge] = useState<SecurityChallenge | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [challengeLoading, setChallengeLoading] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const loadChallenge = useCallback(async () => {
    setChallengeLoading(true);
    try {
      const ch = await fetchSecurityChallenge();
      setChallenge(ch);
      setChallengeAnswer('');
    } catch {
      setChallenge(null);
    } finally {
      setChallengeLoading(false);
    }
  }, []);

  useEffect(() => {
    if (step === 3 && !challenge && !challengeLoading) {
      loadChallenge();
    }
  }, [step, challenge, challengeLoading, loadChallenge]);

  useEffect(() => {
    if (prefill) {
      if (prefill.serviceType) {
        setServiceType(prefill.serviceType);
        if (prefill.serviceType === 'hajj' || prefill.serviceType === 'umrah') {
          setPilgrimageTier(prefill.serviceType);
        }
        setStep(2);
      }
      if (prefill.destination !== undefined) setDestination(prefill.destination);
      if (prefill.originCountry !== undefined) setOriginCountry(prefill.originCountry);
      if (prefill.travelDate !== undefined) setTravelDate(prefill.travelDate);
      if (prefill.adultsCount !== undefined) setAdultsCount(prefill.adultsCount);
      if (prefill.relatedItemTitle !== undefined) {
        setRelatedItemTitle(prefill.relatedItemTitle);
        if (prefill.relatedItemTitle.includes('العمل') || prefill.relatedItemTitle.toLowerCase().includes('work')) {
          setVisaCategory('work_visa');
        } else if (
          prefill.relatedItemTitle.includes('الزيارات') ||
          prefill.relatedItemTitle.toLowerCase().includes('family')
        ) {
          setVisaCategory('family_visit');
        }
      }
    }
  }, [prefill]);

  const effectiveMode = useMemo(() => {
    if (serviceType === 'hajj' || serviceType === 'umrah') return 'pilgrimage';
    if (serviceType === 'visa') return 'visa';
    if (serviceType === 'transport') return 'transport';
    if (serviceType === 'security_approval') return 'security_approval';
    return 'flight';
  }, [serviceType]);

  const selectOptions = useMemo(() => {
    if (BOOKING_FORM_TYPES.includes(serviceType)) return BOOKING_FORM_TYPES;
    return [serviceType, ...BOOKING_FORM_TYPES];
  }, [serviceType]);

  const validateStepTwo = useCallback((): boolean => {
    setFieldError(null);
    const cleanName = fullName.trim();
    const digitsOnly = normalizeDigits(phone).replace(/\D/g, '');
    const cleanOrigin = originCountry.trim();
    const cleanDest = destination.trim();

    if (cleanName.length < 2) {
      setFieldError(
        lang === 'ar'
          ? 'يرجى إدخال الاسم الكامل (حرفان على الأقل).'
          : 'Please enter a valid full name (at least 2 characters).'
      );
      return false;
    }
    if (digitsOnly.length < 6 || digitsOnly.length > 15) {
      setFieldError(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف صحيح (من 6 إلى 15 رقماً بدون المفتاح).'
          : 'Please enter a valid phone number (6 to 15 digits).'
      );
      return false;
    }

    if (effectiveMode === 'flight' || effectiveMode === 'transport') {
      if (cleanOrigin.length < 2) {
        setFieldError(
          lang === 'ar' ? 'يرجى تحديد مدينة أو نقطة الانطلاق.' : 'Please specify departure city or point.'
        );
        return false;
      }
      if (cleanDest.length < 2) {
        setFieldError(lang === 'ar' ? 'يرجى تحديد الوجهة المطلوبة.' : 'Please specify your destination.');
        return false;
      }
      if (!travelDate) {
        setFieldError(lang === 'ar' ? 'يرجى اختيار تاريخ أو موعد الرحلة.' : 'Please choose a travel date.');
        return false;
      }
      if (travelDate < todayStr) {
        setFieldError(
          lang === 'ar' ? 'يرجى اختيار تاريخ سفر حالي أو مستقبلي.' : 'Please select today or a future travel date.'
        );
        return false;
      }
    } else if (effectiveMode === 'pilgrimage') {
      if (!travelDate) {
        setFieldError(
          lang === 'ar' ? 'يرجى تحديد موعد الرحلة المتوقع.' : 'Please choose an expected travel date.'
        );
        return false;
      }
      if (travelDate < todayStr) {
        setFieldError(
          lang === 'ar' ? 'يرجى اختيار موعد سفر حالي أو مستقبلي.' : 'Please select today or a future travel date.'
        );
        return false;
      }
    } else if (effectiveMode === 'visa') {
      if (cleanDest.length < 2) {
        setFieldError(
          lang === 'ar' ? 'يرجى تحديد الدولة المطلوبة للتأشيرة.' : 'Please specify the target country.'
        );
        return false;
      }
    }
    return true;
  }, [fullName, phone, originCountry, destination, travelDate, effectiveMode, todayStr, lang]);

  const computedSummary = useMemo(() => {
    let cleanOrigin = originCountry.trim();
    let cleanDest = destination.trim();
    let finalDate = travelDate;
    let computedDetails = details.trim();
    let computedRelated = relatedItemTitle.trim();
    let finalServiceType: ServiceBookingType = serviceType;

    if (effectiveMode === 'pilgrimage') {
      finalServiceType = pilgrimageTier;
      if (!cleanOrigin) cleanOrigin = lang === 'ar' ? 'حسب تواصل العميل' : 'Per client coordination';
      if (!cleanDest) {
        cleanDest =
          pilgrimageTier === 'hajj'
            ? lang === 'ar'
              ? 'مكة المكرمة والمشاعر المقدسة'
              : 'Makkah & Holy Sites'
            : lang === 'ar'
              ? 'مكة المكرمة والمدينة المنورة'
              : 'Makkah & Madinah';
      }
    } else if (effectiveMode === 'visa') {
      const visaLabels = {
        umrah_visa: lang === 'ar' ? 'تأشيرة عمرة' : 'Umrah Visa',
        work_visa: lang === 'ar' ? 'تأشيرة عمل' : 'Work Visa',
        family_visit: lang === 'ar' ? 'تأشيرة زيارة عائلية' : 'Family Visit Visa',
      };
      if (!cleanOrigin) cleanOrigin = countryCode;
      if (!finalDate) finalDate = todayStr;
      computedRelated = computedRelated
        ? `${computedRelated} — ${visaLabels[visaCategory]}`
        : visaLabels[visaCategory];
      computedDetails = `[${visaLabels[visaCategory]}]${computedDetails ? ` ${computedDetails}` : ''}`;
    } else if (effectiveMode === 'security_approval') {
      const countryLabel =
        clearanceCountry === 'egypt'
          ? lang === 'ar'
            ? 'جمهورية مصر العربية'
            : 'Arab Republic of Egypt'
          : lang === 'ar'
            ? 'المملكة الأردنية الهاشمية'
            : 'Hashemite Kingdom of Jordan';
      const typeLabels: Record<typeof clearanceType, string> = {
        visit: lang === 'ar' ? 'زيارة / سياحة' : 'Visit / Tourism',
        medical: lang === 'ar' ? 'علاج' : 'Medical',
        study: lang === 'ar' ? 'دراسة' : 'Study',
        work: lang === 'ar' ? 'عمل / إقامة' : 'Work / Residency',
        other: lang === 'ar' ? 'معاملة أخرى' : 'Other Clearance',
      };
      cleanDest = countryLabel;
      if (!cleanOrigin) cleanOrigin = countryCode;
      if (!finalDate) finalDate = todayStr;
      computedRelated = computedRelated || `${lang === 'ar' ? 'موافقة أمنية' : 'Security Clearance'}: ${countryLabel}`;
      computedDetails = `[${lang === 'ar' ? 'نوع المعاملة' : 'Type'}: ${typeLabels[clearanceType]}]${
        computedDetails ? ` ${computedDetails}` : ''
      }`;
    }

    return {
      finalServiceType,
      cleanOrigin,
      cleanDest,
      finalDate,
      computedDetails,
      computedRelated,
    };
  }, [
    originCountry,
    destination,
    travelDate,
    details,
    relatedItemTitle,
    serviceType,
    effectiveMode,
    pilgrimageTier,
    lang,
    countryCode,
    todayStr,
    visaCategory,
    clearanceCountry,
    clearanceType,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    if (step !== 3) {
      if (step === 1) {
        setStep(2);
      } else if (step === 2 && validateStepTwo()) {
        setStep(3);
      }
      return;
    }

    if (!validateStepTwo()) {
      setStep(2);
      return;
    }

    const answerTrimmed = normalizeDigits(challengeAnswer).trim();
    if (challenge && !answerTrimmed) {
      setFieldError(
        lang === 'ar' ? 'يرجى إدخال إجابة التحقق الأمني للمتابعة.' : 'Please answer the security verification question.'
      );
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setFieldError(null);

    const cleanName = fullName.trim();
    const cleanPhone = normalizeDigits(phone).replace(/[^0-9\s\-]/g, '').trim();

    try {
      const serverCheck = await verifyServerSubmission({
        action: 'booking',
        honeypot,
        challengeToken: challenge?.token,
        challengeAnswer: answerTrimmed,
        fullName: cleanName,
        originCountry: computedSummary.cleanOrigin,
        destination: computedSummary.cleanDest,
        details: computedSummary.computedDetails,
      });

      if (!serverCheck.ok) {
        setFieldError(
          lang === 'ar'
            ? serverCheck.messageAr || 'فشل التحقق الأمني، يرجى إعادة المحاولة.'
            : serverCheck.messageEn || 'Verification failed. Please try again.'
        );
        await loadChallenge();
        return;
      }

      const refCode = await createBookingRequest({
        fullName: cleanName,
        countryCode,
        phone: cleanPhone,
        serviceType: computedSummary.finalServiceType,
        originCountry: computedSummary.cleanOrigin,
        destination: computedSummary.cleanDest,
        travelDate: computedSummary.finalDate,
        adultsCount,
        childrenCount,
        details: computedSummary.computedDetails,
        relatedItemTitle: computedSummary.computedRelated,
      });

      setSubmittedRef(refCode);
      onSuccessToast(t.booking.successTitle);
    } catch {
      onErrorToast(t.common.errorGeneric);
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  if (submittedRef) {
    return (
      <div className="bg-white border border-neutral-200 rounded-2xl p-8 sm:p-10 text-center max-w-2xl mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-[#050505] border border-[#C9982D]/70 text-[#E0B85A] flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h3 className="font-display text-2xl font-bold text-[#050505] mb-3">{t.booking.successTitle}</h3>
        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed mb-6">{t.booking.successSubtitle}</p>

        <div className="bg-neutral-50 border border-neutral-200 rounded-xl px-6 py-4 inline-block mb-6">
          <p className="text-xs text-neutral-500 mb-1">{t.booking.refLabel}</p>
          <p className="font-mono text-xl font-bold text-[#050505] tabular-nums" dir="ltr">
            {submittedRef}
          </p>
        </div>

        <p className="text-xs text-neutral-500 max-w-lg mx-auto mb-6 leading-relaxed">{t.booking.disclaimer}</p>

        <div className="mb-8 flex flex-col items-center gap-2">
          <p className="text-xs font-semibold text-neutral-600">{t.booking.whatsappDirectHeading}</p>
          <DualWhatsAppButtons
            lang={lang}
            settings={settings}
            contextTitle={`${submittedRef}${relatedItemTitle ? ` - ${relatedItemTitle}` : ''}`}
            compact
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {onTrackOrder && (
            <button
              type="button"
              onClick={onTrackOrder}
              className="px-6 py-2.5 bg-[#C9982D] hover:bg-[#E0B85A] text-[#050505] text-sm font-bold rounded-lg transition-colors"
            >
              {t.booking.trackThisOrderBtn}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSubmittedRef(null);
              setDetails('');
              setChallenge(null);
              setStep(lockedServiceType ? 2 : 1);
            }}
            className="px-6 py-2.5 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] text-[#EDD5A4] text-sm font-semibold rounded-lg transition-colors"
          >
            {t.booking.newRequestBtn}
          </button>
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="px-6 py-2.5 border border-neutral-300 hover:border-[#C9982D] hover:bg-neutral-50 text-[#050505] text-sm font-medium rounded-lg transition-colors"
            >
              {t.booking.backHomeBtn}
            </button>
          )}
        </div>
      </div>
    );
  }

  const wizardSteps: { num: 1 | 2 | 3; label: string }[] = [
    { num: 1, label: t.booking.step1Title },
    { num: 2, label: t.booking.step2Title },
    { num: 3, label: t.booking.step3Title },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 lg:p-10 space-y-6 shadow-sm relative"
      noValidate
    >
      {/* Hidden Honeypot Anti-Bot Field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="almasar-website-hp">Website</label>
        <input
          id="almasar-website-hp"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {/* Multi-Step Wizard Indicator Bar */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 pb-5 border-b border-neutral-100">
        {wizardSteps.map((s) => {
          const isCurrent = step === s.num;
          const isCompleted = step > s.num;
          const canClick =
            s.num === 1
              ? !lockedServiceType
              : s.num === 2
                ? true
                : isCompleted;
          return (
            <button
              key={s.num}
              type="button"
              disabled={!canClick}
              onClick={() => {
                if (s.num === 1 && !lockedServiceType) {
                  setFieldError(null);
                  setStep(1);
                } else if (s.num === 2) {
                  setFieldError(null);
                  setStep(2);
                }
              }}
              className={`p-3 rounded-xl border text-start transition-all flex items-center gap-2.5 ${
                isCurrent
                  ? 'bg-[#050505] border-[#C9982D] text-white'
                  : isCompleted
                    ? 'bg-[#FAF5E8] border-[#C9982D]/45 text-[#050505]'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-400'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 ${
                  isCurrent
                    ? 'bg-[#C9982D] text-[#050505]'
                    : isCompleted
                      ? 'bg-[#050505] text-[#EDD5A4]'
                      : 'bg-neutral-200 text-neutral-500'
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.num}
              </span>
              <span className="text-xs sm:text-sm font-bold truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      {relatedItemTitle && (
        <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#FAF5E8] border border-[#C9982D]/35 text-sm">
          <div>
            <span className="text-xs text-[#A37C28] block">{t.booking.relatedItem}</span>
            <span className="font-semibold text-[#050505]">{relatedItemTitle}</span>
          </div>
          {!lockedServiceType && (
            <button
              type="button"
              onClick={() => setRelatedItemTitle('')}
              className="text-xs text-neutral-600 hover:text-[#050505] underline"
            >
              {t.common.close}
            </button>
          )}
        </div>
      )}

      {fieldError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
        >
          {fieldError}
        </div>
      )}

      {/* STEP 1: SERVICE SELECTION */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-neutral-800 mb-3">
              {t.booking.serviceType} <span className="text-red-600">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {selectOptions.map((key) => {
                const active = serviceType === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setServiceType(key);
                      if (key === 'hajj' || key === 'umrah') setPilgrimageTier(key);
                      setFieldError(null);
                    }}
                    className={`p-4 rounded-xl border text-start transition-all flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-[#050505] border-[#C9982D] text-[#EDD5A4] shadow-sm'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-800 hover:border-[#C9982D]/60'
                    }`}
                  >
                    <span className="font-display text-sm font-bold">
                      {lang === 'ar' ? SERVICE_TYPE_LABELS[key].ar : SERVICE_TYPE_LABELS[key].en}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                        active ? 'border-[#C9982D] bg-[#C9982D] text-[#050505]' : 'border-neutral-300'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => {
                setFieldError(null);
                setStep(2);
              }}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl transition-all"
            >
              <span>{t.booking.nextStepBtn}</span>
              <ForwardArrow className="w-4 h-4 text-[#C9982D]" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: TRAVELER IDENTITY & DYNAMIC SERVICE FIELDS */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                {t.booking.fullName} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.booking.fullNamePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                {t.booking.phone} <span className="text-red-600">*</span>
              </label>
              <div className="flex gap-2" dir="ltr">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  aria-label={t.booking.countryCode}
                  className="w-36 shrink-0 px-2.5 py-2.5 rounded-lg border border-neutral-300 text-xs sm:text-sm text-[#050505] bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                >
                  {COUNTRY_DIAL_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {lang === 'ar' ? c.labelAr : c.labelEn}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  required
                  maxLength={24}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.booking.phonePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>
            </div>
          </div>

          {(effectiveMode === 'flight' || effectiveMode === 'transport') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {effectiveMode === 'transport' ? t.booking.pickupPoint : t.booking.originCity}{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={originCountry}
                  onChange={(e) => setOriginCountry(e.target.value)}
                  placeholder={t.booking.originPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.destination} <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder={t.booking.destinationPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {effectiveMode === 'transport' ? t.booking.tripDate : t.booking.travelDate}{' '}
                  <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    min={todayStr}
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                  />
                  <Calendar className="w-4 h-4 text-neutral-400 pointer-events-none hidden" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                    {t.booking.adultsCount} <span className="text-red-600">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <Users
                      className={`w-4 h-4 text-neutral-400 absolute ${lang === 'ar' ? 'right-3' : 'left-3'}`}
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      required
                      value={adultsCount}
                      onChange={(e) => setAdultsCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                      className={`w-full py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D] ${
                        lang === 'ar' ? 'pr-9 pl-3' : 'pl-9 pr-3'
                      }`}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                    {t.booking.childrenCount}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={childrenCount}
                    onChange={(e) => setChildrenCount(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                  />
                </div>
              </div>
            </div>
          )}

          {effectiveMode === 'pilgrimage' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.programType} <span className="text-red-600">*</span>
                </label>
                <select
                  value={pilgrimageTier}
                  onChange={(e) => {
                    const v = e.target.value as 'umrah' | 'hajj';
                    setPilgrimageTier(v);
                    setServiceType(v);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] bg-white focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                >
                  <option value="umrah">
                    {lang === 'ar' ? 'برامج وتأشيرات العمرة' : 'Umrah Programs & Visas'}
                  </option>
                  <option value="hajj">
                    {lang === 'ar' ? 'برامج وتأشيرات الحج' : 'Hajj Programs & Visas'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.expectedTravelDate} <span className="text-red-600">*</span>
                </label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.travelersCount} <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={adultsCount}
                  onChange={(e) => setAdultsCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.originCity}
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={originCountry}
                  onChange={(e) => setOriginCountry(e.target.value)}
                  placeholder={t.booking.originPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>
            </div>
          )}

          {effectiveMode === 'visa' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.visaType} <span className="text-red-600">*</span>
                </label>
                <select
                  value={visaCategory}
                  onChange={(e) =>
                    setVisaCategory(e.target.value as 'umrah_visa' | 'work_visa' | 'family_visit')
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] bg-white focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                >
                  <option value="umrah_visa">{lang === 'ar' ? 'تأشيرة عمرة' : 'Umrah Visa'}</option>
                  <option value="work_visa">{lang === 'ar' ? 'تأشيرة عمل' : 'Work Visa'}</option>
                  <option value="family_visit">
                    {lang === 'ar' ? 'تأشيرة زيارة عائلية' : 'Family Visit Visa'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.targetCountry} <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder={
                    lang === 'ar' ? 'مثال: المملكة العربية السعودية' : 'e.g. Saudi Arabia'
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>
            </div>
          )}

          {effectiveMode === 'security_approval' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.clearanceCountry} <span className="text-red-600">*</span>
                </label>
                <select
                  value={clearanceCountry}
                  onChange={(e) => setClearanceCountry(e.target.value as 'egypt' | 'jordan')}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] bg-white focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                >
                  <option value="egypt">
                    {lang === 'ar' ? 'جمهورية مصر العربية' : 'Arab Republic of Egypt'}
                  </option>
                  <option value="jordan">
                    {lang === 'ar' ? 'المملكة الأردنية الهاشمية' : 'Hashemite Kingdom of Jordan'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.transactionType} <span className="text-red-600">*</span>
                </label>
                <select
                  value={clearanceType}
                  onChange={(e) =>
                    setClearanceType(e.target.value as 'visit' | 'medical' | 'study' | 'work' | 'other')
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] bg-white focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                >
                  <option value="visit">{lang === 'ar' ? 'زيارة / سياحة' : 'Visit / Tourism'}</option>
                  <option value="medical">{lang === 'ar' ? 'رحلة علاج' : 'Medical Travel'}</option>
                  <option value="study">{lang === 'ar' ? 'دراسة' : 'Study'}</option>
                  <option value="work">{lang === 'ar' ? 'عمل / إقامة' : 'Work / Residency'}</option>
                  <option value="other">{lang === 'ar' ? 'استفسار معاملة أخرى' : 'Other Clearance'}</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">
              {effectiveMode === 'visa' || effectiveMode === 'security_approval'
                ? lang === 'ar'
                  ? 'تفاصيل إضافية / تفاصيل الاستفسار'
                  : 'Inquiry Details'
                : t.booking.details}
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                effectiveMode === 'visa' || effectiveMode === 'security_approval'
                  ? t.booking.inquiryDetailsPlaceholder
                  : t.booking.detailsPlaceholder
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-100">
            {!lockedServiceType ? (
              <button
                type="button"
                onClick={() => {
                  setFieldError(null);
                  setStep(1);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-neutral-300 hover:border-[#C9982D] text-neutral-700 hover:text-[#050505] text-sm font-semibold rounded-xl transition-colors"
              >
                <BackArrow className="w-4 h-4" />
                <span>{t.booking.prevStepBtn}</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={() => {
                if (validateStepTwo()) {
                  setStep(3);
                }
              }}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl transition-all"
            >
              <span>{t.booking.nextStepBtn}</span>
              <ForwardArrow className="w-4 h-4 text-[#C9982D]" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: REVIEW SUMMARY + SERVER ANTI-SPAM CHALLENGE + SUBMIT */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#050505]">
              {t.booking.reviewHeading}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-neutral-500">{t.booking.serviceType}</p>
                <p className="font-semibold text-[#050505]">
                  {lang === 'ar'
                    ? SERVICE_TYPE_LABELS[computedSummary.finalServiceType]?.ar
                    : SERVICE_TYPE_LABELS[computedSummary.finalServiceType]?.en}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">{t.booking.fullName}</p>
                <p className="font-semibold text-[#050505]">{fullName.trim()}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">{t.booking.phone}</p>
                <p className="font-mono font-semibold text-[#050505] tabular-nums" dir="ltr">
                  {countryCode} {normalizeDigits(phone).trim()}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">{t.booking.originCountry}</p>
                <p className="font-semibold text-[#050505]">{computedSummary.cleanOrigin}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">{t.booking.destination}</p>
                <p className="font-semibold text-[#050505]">{computedSummary.cleanDest}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">{t.booking.travelDate}</p>
                <p className="font-mono font-semibold text-[#050505] tabular-nums" dir="ltr">
                  {computedSummary.finalDate}
                </p>
              </div>
            </div>

            {computedSummary.computedDetails && (
              <div className="pt-3 border-t border-neutral-200 text-xs sm:text-sm text-neutral-700">
                <span className="text-neutral-500 font-semibold">{t.booking.details}: </span>
                <span>{computedSummary.computedDetails}</span>
              </div>
            )}
          </div>

          {/* Anti-Spam Server Verification Box */}
          <div className="p-5 rounded-2xl bg-[#FAF5E8] border border-[#C9982D]/40 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#050505]">
                <ShieldCheck className="w-4 h-4 text-[#A37C28]" />
                <span>{t.booking.antiSpamLabel}</span>
              </div>
              <button
                type="button"
                onClick={loadChallenge}
                disabled={challengeLoading}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B691E] hover:text-[#050505]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${challengeLoading ? 'animate-spin' : ''}`} />
                <span>{t.booking.refreshChallenge}</span>
              </button>
            </div>

            {challenge ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <span className="text-sm font-bold text-[#050505] shrink-0">
                  {lang === 'ar' ? challenge.questionAr : challenge.questionEn}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={8}
                  value={challengeAnswer}
                  onChange={(e) => setChallengeAnswer(e.target.value)}
                  placeholder={t.booking.antiSpamPlaceholder}
                  className="w-full sm:w-44 px-3.5 py-2 rounded-lg border border-[#C9982D]/50 bg-white text-sm font-mono font-bold text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                  dir="ltr"
                />
              </div>
            ) : (
              <p className="text-xs text-neutral-600">
                {lang === 'ar'
                  ? 'جاري تجهيز رمز التحقق الأمني...'
                  : 'Preparing security challenge...'}
              </p>
            )}
          </div>

          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-600 leading-relaxed">
            {effectiveMode === 'visa' || effectiveMode === 'security_approval' ? (
              <ShieldAlert className="w-4 h-4 text-[#A37C28] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#A37C28] shrink-0 mt-0.5" />
            )}
            <p>
              {effectiveMode === 'visa' || effectiveMode === 'security_approval'
                ? t.booking.officialDecisionDisclaimer
                : t.booking.disclaimer}
            </p>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-3 border-t border-neutral-100">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setFieldError(null);
                  setStep(2);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 border border-neutral-300 hover:border-[#C9982D] text-neutral-700 hover:text-[#050505] text-sm font-semibold rounded-xl transition-colors"
              >
                <BackArrow className="w-4 h-4" />
                <span>{t.booking.prevStepBtn}</span>
              </button>

              <DualWhatsAppButtons
                lang={lang}
                settings={settings}
                contextTitle={relatedItemTitle || SERVICE_TYPE_LABELS[serviceType]?.ar}
                compact
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] hover:border-[#E0B85A] disabled:opacity-70 text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl transition-all active:scale-[0.98] shadow-[0_8px_22px_-8px_rgba(201,152,45,0.4)] shrink-0"
            >
              {submitting ? (
                <span className="w-4 h-4 rounded-full border-2 border-[#C9982D] border-t-transparent animate-spin" />
              ) : (
                <Send className="w-4 h-4 text-[#C9982D]" />
              )}
              <span>{submitting ? t.booking.submitting : t.booking.submitBtn}</span>
            </button>
          </div>
        </div>
      )}
    </form>
  );
};
