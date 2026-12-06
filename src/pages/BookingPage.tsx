import React from 'react';
import { BookingForm } from '../components/BookingForm';
import { BlurFadeText, FadeUpSection, SplitWordReveal } from '../components/MotionPrimitives';
import { TRANSLATIONS } from '../i18n/translations';
import type { BookingPrefill, Language, SiteSettings } from '../types';

interface BookingPageProps {
  lang: Language;
  prefill: BookingPrefill | null;
  settings?: SiteSettings;
  onSuccessToast: (msg: string) => void;
  onErrorToast: (msg: string) => void;
  onBackHome: () => void;
  onTrackOrder?: () => void;
}

export const BookingPage: React.FC<BookingPageProps> = ({
  lang,
  prefill,
  settings,
  onSuccessToast,
  onErrorToast,
  onBackHome,
  onTrackOrder,
}) => {
  const t = TRANSLATIONS[lang];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="max-w-3xl space-y-4 mb-12">
        <div className="inline-flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#C9982D]" />
          <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
            {lang === 'ar' ? 'خدمة الطلبات والحجوزات الذكية' : 'SMART SERVICE REQUEST PORTAL'}
          </span>
        </div>

        <SplitWordReveal
          as="h1"
          text={t.booking.pageTitle}
          immediate
          className="font-display text-3xl sm:text-5xl font-bold text-[#050505] leading-tight"
        />

        <BlurFadeText immediate delay={0.12}>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
            {t.booking.pageSubtitle}
          </p>
        </BlurFadeText>
      </div>

      <FadeUpSection delay={0.15}>
        <BookingForm
          lang={lang}
          prefill={prefill}
          settings={settings}
          onSuccessToast={onSuccessToast}
          onErrorToast={onErrorToast}
          onBackHome={onBackHome}
          onTrackOrder={onTrackOrder}
        />
      </FadeUpSection>
    </div>
  );
};
