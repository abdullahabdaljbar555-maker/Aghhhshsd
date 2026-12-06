import React from 'react';
import { Award, Compass, Eye, Target } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { BrandLogo } from '../components/BrandLogo';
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
import type { Language, SiteSettings } from '../types';

interface AboutPageProps {
  lang: Language;
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ lang, settings, onNavigate }) => {
  const t = TRANSLATIONS[lang];
  const companyName = lang === 'ar' ? settings.companyNameAr : settings.companyNameEn;
  const aboutText = lang === 'ar' ? settings.aboutTextAr : settings.aboutTextEn;
  const vision = lang === 'ar' ? settings.visionAr : settings.visionEn;
  const mission = lang === 'ar' ? settings.missionAr : settings.missionEn;
  const values = lang === 'ar' ? settings.valuesAr : settings.valuesEn;

  return (
    <div>
      {/* Atmospheric Obsidian Header Banner */}
      <section className="relative bg-[#050505] text-white pt-32 pb-20 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/3 w-96 h-96 rounded-full bg-[#C9982D]/12 blur-3xl"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <BrandLogo size="md" surface="dark" reveal shimmer alt={t.brandFull} />
            <p className="text-xs font-semibold text-[#E0B85A]">{t.sections.aboutTitle}</p>
            <MaskRevealHeading
              as="h1"
              immediate
              className="font-display text-3xl sm:text-5xl font-bold [text-wrap:balance]"
            >
              {companyName}
            </MaskRevealHeading>
            <BlurFadeText immediate delay={0.16} className="text-base sm:text-lg text-neutral-200 leading-relaxed">
              <p>{aboutText}</p>
            </BlurFadeText>
          </div>
        </div>
      </section>

      {/* Main Editorial Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <ParallaxImage className="lg:col-span-6 rounded-2xl border border-neutral-200 min-h-[340px]">
            <SmartImage
              src={GENERATED_IMAGES.luxuryAviation}
              alt={companyName}
              className="w-full h-full object-cover"
            />
          </ParallaxImage>

          <StaggerGrid className="lg:col-span-6 grid grid-cols-1 gap-5">
            <StaggerItem>
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-2 h-full">
                <div className="flex items-center gap-2.5 text-[#A37C28]">
                  <Eye className="w-5 h-5" />
                  <h2 className="font-display text-xl font-bold text-[#050505]">
                    {t.sections.visionTitle}
                  </h2>
                </div>
                <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">{vision}</p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-2 h-full">
                <div className="flex items-center gap-2.5 text-[#A37C28]">
                  <Target className="w-5 h-5" />
                  <h2 className="font-display text-xl font-bold text-[#050505]">
                    {t.sections.missionTitle}
                  </h2>
                </div>
                <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">{mission}</p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-2 h-full">
                <div className="flex items-center gap-2.5 text-[#A37C28]">
                  <Award className="w-5 h-5" />
                  <h2 className="font-display text-xl font-bold text-[#050505]">
                    {t.sections.valuesTitle}
                  </h2>
                </div>
                <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">{values}</p>
              </div>
            </StaggerItem>
          </StaggerGrid>
        </div>

        <FadeUpSection className="bg-white border border-neutral-200 rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-[#A37C28] text-xs font-semibold">
              <Compass className="w-4 h-4" />
              <span>{lang === 'ar' ? 'منهجية العمل' : 'OUR APPROACH'}</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#050505]">
              {lang === 'ar'
                ? 'رحلة منظمة تبدأ بالتخطيط الدقيق وتنتهي بالعودة الآمنة'
                : 'Structured Care From Planning Through Safe Return'}
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              {lang === 'ar'
                ? 'نحرص في المسار للسفريات وخدمات الحج والعمرة على وضوح الإجراءات وموثوقية المواعيد وتوفير قناة تواصل مباشرة مع المسافر قبل وأثناء الرحلة.'
                : 'At Al Masar Travel & Hajj Services, we prioritize procedural clarity, reliable scheduling, and responsive communication before and throughout every journey.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <MagneticButton
              onClick={() => onNavigate('/booking')}
              className="px-6 py-3 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl transition-all"
            >
              {t.nav.bookNow}
            </MagneticButton>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="px-6 py-3 border border-neutral-300 hover:border-[#C9982D] hover:bg-neutral-50 text-[#050505] text-sm font-semibold rounded-xl transition-colors"
            >
              {t.nav.contact}
            </button>
          </div>
        </FadeUpSection>
      </section>
    </div>
  );
};
