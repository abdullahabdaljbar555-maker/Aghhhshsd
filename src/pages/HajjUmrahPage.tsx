import React, { useState } from 'react';
import { Building2, Bus, CheckCircle2 } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { BookingForm } from '../components/BookingForm';
import {
  BlurFadeText,
  FadeUpSection,
  MagneticButton,
  MaskRevealHeading,
  ParallaxImage,
  StaggerGrid,
  StaggerItem,
} from '../components/MotionPrimitives';
import { SmartImage } from '../components/SmartImage';
import type { BookingPrefill, HajjUmrahProgram, Language } from '../types';

interface HajjUmrahPageProps {
  lang: Language;
  programs: HajjUmrahProgram[];
  onBookWithPrefill: (prefill: BookingPrefill) => void;
  onSuccessToast: (msg: string) => void;
  onErrorToast: (msg: string) => void;
}

export const HajjUmrahPage: React.FC<HajjUmrahPageProps> = ({
  lang,
  programs,
  onSuccessToast,
  onErrorToast,
}) => {
  const t = TRANSLATIONS[lang];
  const [categoryTab, setCategoryTab] = useState<'all' | 'umrah' | 'hajj'>('all');
  const [selectedProgramPrefill, setSelectedProgramPrefill] = useState<BookingPrefill>({
    serviceType: 'umrah',
    destination: lang === 'ar' ? 'مكة المكرمة والمدينة المنورة' : 'Makkah & Madinah',
  });

  const filteredPrograms = programs.filter((p) =>
    categoryTab === 'all' ? true : p.category === categoryTab
  );

  const scrollToForm = (prog: HajjUmrahProgram) => {
    setSelectedProgramPrefill({
      serviceType: prog.category,
      destination: lang === 'ar' ? 'مكة المكرمة والمدينة المنورة' : 'Makkah & Madinah',
      relatedItemTitle: lang === 'ar' ? prog.titleAr : prog.titleEn,
    });
    const el = document.getElementById('hajj-umrah-booking-form');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Serene Obsidian Sanctuary Hero Header */}
      <section className="relative bg-[#050505] text-white pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0">
          <div className="w-full h-full animate-ken-burns">
            <SmartImage
              src={GENERATED_IMAGES.heroMakkah}
              alt={t.sections.hajjUmrahTitle}
              className="w-full h-full object-cover opacity-50"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/85 via-[#050505]/70 to-[#050505]" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-semibold text-[#E0B85A]">
              {lang === 'ar' ? 'مكة المكرمة · المدينة المنورة' : 'Makkah Al-Mukarramah · Al-Madinah'}
            </p>
            <MaskRevealHeading
              as="h1"
              immediate
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold [text-wrap:balance]"
            >
              {t.sections.hajjUmrahTitle}
            </MaskRevealHeading>
            <BlurFadeText immediate delay={0.18} className="text-base sm:text-lg text-neutral-200 leading-relaxed">
              <p>{t.sections.hajjUmrahSubtitle}</p>
            </BlurFadeText>
          </div>
        </div>
      </section>

      {/* Haramain Visual & Logistics Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-16">
          <FadeUpSection className="rounded-2xl overflow-hidden border border-neutral-200 bg-white">
            <ParallaxImage className="aspect-[16/9]" offset={20}>
              <SmartImage
                src={GENERATED_IMAGES.luxuryHotelSuite}
                alt={t.hajjUmrah.accommodation}
                className="w-full h-full object-cover"
              />
            </ParallaxImage>
            <div className="p-6 sm:p-7">
              <div className="flex items-center gap-2 text-[#A37C28] mb-2">
                <Building2 className="w-5 h-5" />
                <h2 className="font-display text-lg font-bold text-[#050505]">
                  {t.hajjUmrah.accommodation}
                </h2>
              </div>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {lang === 'ar'
                  ? 'نوفر باقة متنوعة من الفنادق القريبة من المسجد الحرام والمسجد النبوي الشريف، مع إمكانية ترتيب الأجنحة العائلية والغرف المطلة وفق رغبة المسافر وموسم الرحلة.'
                  : 'We arrange diverse hotel categories near Masjid al-Haram and Masjid an-Nabawi, including family suites and panoramic view rooms matched to your itinerary.'}
              </p>
            </div>
          </FadeUpSection>

          <FadeUpSection delay={0.1} className="rounded-2xl overflow-hidden border border-neutral-200 bg-white">
            <ParallaxImage className="aspect-[16/9]" offset={20}>
              <SmartImage
                src={GENERATED_IMAGES.madinahNabawi}
                alt={t.hajjUmrah.transport}
                className="w-full h-full object-cover"
              />
            </ParallaxImage>
            <div className="p-6 sm:p-7">
              <div className="flex items-center gap-2 text-[#A37C28] mb-2">
                <Bus className="w-5 h-5" />
                <h2 className="font-display text-lg font-bold text-[#050505]">
                  {t.hajjUmrah.transport}
                </h2>
              </div>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {lang === 'ar'
                  ? 'تنظيم الاستقبال في مطار الملك عبدالعزيز ومطار الأمير محمد بن عبدالعزيز وتوفير مركبات حديثة ومكيّفة للتنقل المريح بين مكة المكرمة والمدينة المنورة والمشاعر المقدسة.'
                  : 'Coordinated arrivals at Jeddah and Madinah airports with modern, air-conditioned vehicles for smooth transfers between Makkah, Madinah, and the sacred sites.'}
              </p>
            </div>
          </FadeUpSection>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
          <MaskRevealHeading as="h2" className="font-display text-2xl sm:text-3xl font-bold text-[#050505]">
            {lang === 'ar' ? 'البرامج المتاحة' : 'Available Programs'}
          </MaskRevealHeading>
          <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl self-start border border-neutral-200/70">
            {(
              [
                { key: 'all', label: t.hajjUmrah.allTab },
                { key: 'umrah', label: t.hajjUmrah.umrahTab },
                { key: 'hajj', label: t.hajjUmrah.hajjTab },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategoryTab(tab.key)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  categoryTab === tab.key
                    ? 'bg-[#050505] text-[#EDD5A4] shadow-sm'
                    : 'text-neutral-600 hover:text-[#050505]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Programs List */}
        {filteredPrograms.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-2xl p-10 sm:p-14 text-center max-w-2xl mx-auto mb-20 space-y-4">
            <p className="font-display text-lg font-bold text-[#050505]">
              {lang === 'ar'
                ? 'ستُعلن برامج الحج والعمرة المعتمدة قريباً'
                : 'Approved Hajj & Umrah Programs Coming Soon'}
            </p>
            <p className="text-sm text-neutral-600 leading-relaxed">
              {lang === 'ar'
                ? 'يمكنك إرسال طلبك أو استفسارك الآن عبر النموذج أدناه وسيتواصل معك فريق المسار بالتفاصيل والخيارات المتاحة.'
                : 'Submit your inquiry via the form below and our team will share available seasonal arrangements directly.'}
            </p>
          </div>
        ) : (
          <StaggerGrid className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-20">
            {filteredPrograms.map((prog) => {
              const features = (lang === 'ar' ? prog.featuresAr : prog.featuresEn) || [];
              const priceLabel = lang === 'ar' ? prog.priceLabelAr : prog.priceLabelEn;
              return (
                <StaggerItem key={prog.id}>
                  <article className="group h-full bg-white border border-neutral-200 hover:border-[#C9982D] rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-lg">
                    <div className="aspect-[16/10] bg-neutral-100 overflow-hidden">
                      <SmartImage
                        src={prog.imageUrl}
                        alt={lang === 'ar' ? prog.titleAr : prog.titleEn}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 text-xs text-[#A37C28] font-semibold mb-1.5">
                        <span>
                          {prog.category === 'hajj'
                            ? lang === 'ar'
                              ? 'برنامج حج'
                              : 'Hajj Program'
                            : lang === 'ar'
                              ? 'برنامج عمرة'
                              : 'Umrah Program'}
                        </span>
                        {prog.durationAr && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{lang === 'ar' ? prog.durationAr : prog.durationEn}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#050505] mb-2">
                        {lang === 'ar' ? prog.titleAr : prog.titleEn}
                      </h3>
                      <p className="text-sm text-neutral-600 leading-relaxed mb-4">
                        {lang === 'ar' ? prog.descriptionAr : prog.descriptionEn}
                      </p>

                      <div className="space-y-2 text-xs text-neutral-600 bg-neutral-50 border border-neutral-200/70 rounded-xl p-3.5 mb-4">
                        {(prog.accommodationAr || prog.accommodationEn) && (
                          <p>
                            <strong className="text-[#050505]">{t.hajjUmrah.accommodation}: </strong>
                            {lang === 'ar' ? prog.accommodationAr : prog.accommodationEn}
                          </p>
                        )}
                        {(prog.transportAr || prog.transportEn) && (
                          <p>
                            <strong className="text-[#050505]">{t.hajjUmrah.transport}: </strong>
                            {lang === 'ar' ? prog.transportAr : prog.transportEn}
                          </p>
                        )}
                      </div>

                      {features.length > 0 && (
                        <ul className="space-y-2 mb-6 flex-1">
                          {features.map((f, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-neutral-700">
                              <CheckCircle2 className="w-4 h-4 text-[#C9982D] shrink-0 mt-0.5" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="pt-4 border-t border-neutral-200 space-y-3">
                        <div>
                          <p className="text-sm font-bold text-[#050505]">
                            {priceLabel ? priceLabel : t.offers.priceUponRequest}
                          </p>
                          {!priceLabel && (
                            <p className="text-xs text-neutral-500">{t.hajjUmrah.priceConfigurableNote}</p>
                          )}
                        </div>
                        <MagneticButton
                          onClick={() => scrollToForm(prog)}
                          className="w-full py-3 bg-[#050505] border border-[#C9982D]/85 hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl transition-all"
                        >
                          {t.hajjUmrah.requestProgram}
                        </MagneticButton>
                      </div>
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )}

        {/* Direct Hajj/Umrah Request Form */}
        <FadeUpSection id="hajj-umrah-booking-form" className="scroll-mt-24">
          <div className="max-w-3xl mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#050505] mb-2">
              {lang === 'ar' ? 'نموذج طلب برنامج حج أو عمرة' : 'Hajj & Umrah Inquiry Form'}
            </h2>
            <p className="text-sm text-neutral-600">{t.booking.pageSubtitle}</p>
          </div>
          <BookingForm
            lang={lang}
            prefill={selectedProgramPrefill}
            onSuccessToast={onSuccessToast}
            onErrorToast={onErrorToast}
          />
        </FadeUpSection>
      </section>
    </div>
  );
};
