import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DualWhatsAppButtons } from '../components/DualWhatsAppButtons';
import {
  BlurFadeText,
  FadeUpSection,
  LUXURY_EASE,
  MagneticButton,
  SplitWordReveal,
  StaggerGrid,
  StaggerItem,
} from '../components/MotionPrimitives';
import { OFFICIAL_CONTACTS } from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { createContactMessage, normalizeDigits } from '../services/firestoreService';
import {
  fetchSecurityChallenge,
  verifyServerSubmission,
  type SecurityChallenge,
} from '../services/securityClient';
import { sanitizeHttpUrl } from '../utils/urlSafety';
import type { Language, SiteSettings } from '../types';

interface ContactPageProps {
  lang: Language;
  settings: SiteSettings;
  onSuccessToast: (msg: string) => void;
  onErrorToast: (msg: string) => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  lang,
  settings,
  onSuccessToast,
  onErrorToast,
}) => {
  const t = TRANSLATIONS[lang];
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [challenge, setChallenge] = useState<SecurityChallenge | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [sending, setSending] = useState(false);
  const submitLockRef = useRef(false);
  const [sent, setSent] = useState(false);

  const loadChallenge = useCallback(async () => {
    try {
      const ch = await fetchSecurityChallenge();
      setChallenge(ch);
      setChallengeAnswer('');
    } catch {
      setChallenge(null);
    }
  }, []);

  useEffect(() => {
    loadChallenge();
  }, [loadChallenge]);

  const address = lang === 'ar' ? settings.addressAr : settings.addressEn;
  const workingHours = lang === 'ar' ? settings.workingHoursAr : settings.workingHoursEn;

  const saudiPhone = settings.phoneSaudi?.trim() || OFFICIAL_CONTACTS.saudiPhone;
  const yemenPhone = settings.phoneYemen?.trim() || OFFICIAL_CONTACTS.yemenPhone;

  const socialItems = [
    { label: 'Instagram', url: sanitizeHttpUrl(settings.socialInstagram) },
    { label: 'X (Twitter)', url: sanitizeHttpUrl(settings.socialX) },
    { label: 'Facebook', url: sanitizeHttpUrl(settings.socialFacebook) },
    { label: 'Snapchat', url: sanitizeHttpUrl(settings.socialSnapchat) },
  ].filter((s): s is { label: string; url: string } => Boolean(s.url));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || sending) return;

    if (
      fullName.trim().length < 2 ||
      normalizeDigits(phone).replace(/\D/g, '').length < 5 ||
      subject.trim().length < 2 ||
      message.trim().length < 5
    ) {
      onErrorToast(
        lang === 'ar'
          ? 'يرجى تعبئة الاسم ورقم الهاتف والموضوع والرسالة بشكل صحيح.'
          : 'Please complete your name, phone, subject, and message.'
      );
      return;
    }

    const cleanAnswer = normalizeDigits(challengeAnswer).trim();
    if (challenge && !cleanAnswer) {
      onErrorToast(
        lang === 'ar' ? 'يرجى إدخال ناتج التحقق الأمني.' : 'Please answer the security challenge.'
      );
      return;
    }

    submitLockRef.current = true;
    setSending(true);
    try {
      const check = await verifyServerSubmission({
        action: 'contact',
        honeypot,
        challengeToken: challenge?.token,
        challengeAnswer: cleanAnswer,
        fullName: fullName.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });

      if (!check.ok) {
        onErrorToast(
          lang === 'ar'
            ? check.messageAr || 'فشل التحقق الأمني.'
            : check.messageEn || 'Verification failed.'
        );
        await loadChallenge();
        return;
      }

      await createContactMessage({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(true);
      setFullName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
      await loadChallenge();
      onSuccessToast(t.contact.successToast);
    } catch {
      onErrorToast(t.common.errorGeneric);
    } finally {
      setSending(false);
      submitLockRef.current = false;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="max-w-3xl space-y-4 mb-12">
        <div className="inline-flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#C9982D]" />
          <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
            {lang === 'ar' ? 'فروع السعودية واليمن' : 'SAUDI ARABIA & YEMEN BRANCHES'}
          </span>
        </div>

        <SplitWordReveal
          as="h1"
          text={t.contact.pageTitle}
          immediate
          className="font-display text-3xl sm:text-5xl font-bold text-[#050505] leading-tight"
        />

        <BlurFadeText immediate delay={0.12}>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
            {t.contact.pageSubtitle}
          </p>
        </BlurFadeText>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <StaggerGrid className="lg:col-span-5 space-y-5">
          <StaggerItem>
            <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-7 space-y-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#050505] border border-[#C9982D]/40 text-[#E0B85A] flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div className="space-y-2.5 flex-1">
                  <p className="text-xs text-neutral-500">{t.contact.phoneLabel}</p>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-neutral-700">{t.contact.saudiBranch}</span>
                      <a
                        href={`tel:${saudiPhone}`}
                        className="font-mono font-bold text-[#050505] hover:text-[#A37C28] tabular-nums"
                        dir="ltr"
                      >
                        {saudiPhone}
                      </a>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-neutral-700">{t.contact.yemenBranch}</span>
                      <a
                        href={`tel:${yemenPhone}`}
                        className="font-mono font-bold text-[#050505] hover:text-[#A37C28] tabular-nums"
                        dir="ltr"
                      >
                        {yemenPhone}
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-4 pt-4 border-t border-neutral-100">
                <div className="w-11 h-11 rounded-xl bg-[#050505] border border-[#C9982D]/40 text-[#E0B85A] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div className="space-y-2.5 flex-1">
                  <p className="text-xs text-neutral-500">{t.contact.whatsappLabel}</p>
                  <DualWhatsAppButtons lang={lang} settings={settings} />
                </div>
              </div>

              {settings.email && (
                <div className="flex items-start gap-4 pt-4 border-t border-neutral-100">
                  <div className="w-11 h-11 rounded-xl bg-[#050505] border border-[#C9982D]/40 text-[#E0B85A] flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500 mb-0.5">{t.contact.emailLabel}</p>
                    <a
                      href={`mailto:${settings.email}`}
                      className="text-sm font-semibold text-[#050505] hover:text-[#A37C28] transition-colors"
                    >
                      {settings.email}
                    </a>
                  </div>
                </div>
              )}

              {address && (
                <div className="flex items-start gap-4 pt-4 border-t border-neutral-100">
                  <div className="w-11 h-11 rounded-xl bg-[#050505] border border-[#C9982D]/40 text-[#E0B85A] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500 mb-0.5">{t.contact.addressLabel}</p>
                    <p className="text-sm font-medium text-[#050505]">{address}</p>
                  </div>
                </div>
              )}

              {workingHours && (
                <div className="flex items-start gap-4 pt-4 border-t border-neutral-100">
                  <div className="w-11 h-11 rounded-xl bg-[#050505] border border-[#C9982D]/40 text-[#E0B85A] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500 mb-0.5">{t.contact.hoursLabel}</p>
                    <p className="text-sm font-medium text-[#050505]">{workingHours}</p>
                  </div>
                </div>
              )}
            </div>
          </StaggerItem>

          {socialItems.length > 0 && (
            <StaggerItem>
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
                <h2 className="font-display text-sm font-bold text-[#050505] mb-3.5">
                  {t.contact.socialTitle}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {socialItems.map((item) => (
                    <a
                      key={item.label}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl border border-neutral-200 hover:border-[#C9982D] text-xs font-semibold text-[#050505] transition-colors"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
            </StaggerItem>
          )}
        </StaggerGrid>

        <FadeUpSection delay={0.1} className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm relative"
            noValidate
          >
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="almasar-contact-hp">Website</label>
              <input
                id="almasar-contact-hp"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#050505]">
              {t.contact.formTitle}
            </h2>

            <AnimatePresence>
              {sent && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: LUXURY_EASE }}
                  className="p-4 rounded-xl bg-[#FAF5E8] border border-[#C9982D]/40 text-sm text-[#050505]"
                >
                  {t.contact.successToast}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D] transition-shadow"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.booking.phone} <span className="text-red-600">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D] transition-shadow"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.contact.emailLabel}
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D] transition-shadow"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                  {t.contact.subjectLabel} <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D] transition-shadow"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">
                {t.contact.messageLabel} <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={4}
                required
                maxLength={2500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D] transition-shadow"
              />
            </div>

            {challenge && (
              <div className="p-4 rounded-xl bg-[#FAF5E8] border border-[#C9982D]/35 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#050505]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#A37C28]" />
                    <span>{t.booking.antiSpamLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={loadChallenge}
                    className="inline-flex items-center gap-1 text-[#8B691E] hover:text-[#050505]"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{t.booking.refreshChallenge}</span>
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <span className="text-sm font-bold text-[#050505]">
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
                    className="w-full sm:w-40 px-3 py-1.5 rounded-lg border border-[#C9982D]/50 bg-white text-sm font-mono font-bold text-[#050505]"
                    dir="ltr"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <MagneticButton
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] hover:border-[#E0B85A] disabled:opacity-60 text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl shadow-[0_8px_22px_-8px_rgba(201,152,45,0.4)] transition-all"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 text-[#C9982D] animate-spin" />
                ) : (
                  <Send className="w-4 h-4 text-[#C9982D]" />
                )}
                <span>{sending ? t.contact.sending : t.contact.sendBtn}</span>
              </MagneticButton>
            </div>
          </form>
        </FadeUpSection>
      </div>
    </div>
  );
};
