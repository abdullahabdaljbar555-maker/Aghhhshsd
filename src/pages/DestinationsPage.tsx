import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  BlurFadeText,
  FadeUpSection,
  MagneticButton,
  SplitWordReveal,
} from '../components/MotionPrimitives';
import { SmartImage } from '../components/SmartImage';
import type { BookingPrefill, Destination, Language } from '../types';

interface DestinationsPageProps {
  lang: Language;
  destinations: Destination[];
  onBookWithPrefill: (prefill: BookingPrefill) => void;
}

export const DestinationsPage: React.FC<DestinationsPageProps> = ({
  lang,
  destinations,
  onBookWithPrefill,
}) => {
  const t = TRANSLATIONS[lang];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="max-w-3xl space-y-3 mb-12">
        <div className="inline-flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#C9982D]" />
          <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
            {lang === 'ar' ? 'وجهات مختارة بعناية' : 'SELECTED GLOBAL DESTINATIONS'}
          </span>
        </div>
        <SplitWordReveal
          text={t.sections.destinationsTitle}
          as="h1"
          immediate
          className="font-display text-3xl sm:text-5xl font-bold text-[#050505]"
        />
        <BlurFadeText immediate delay={0.14} className="text-base text-neutral-600 leading-relaxed">
          <p>{t.sections.destinationsSubtitle}</p>
        </BlurFadeText>
      </div>

      {destinations.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-5">
          <p className="font-display text-lg font-bold text-[#050505]">
            {lang === 'ar'
              ? 'ستُضاف الوجهات والمحطات المعتمدة قريباً'
              : 'Approved Destinations & Routes Coming Soon'}
          </p>
          <p className="text-sm text-neutral-600 leading-relaxed">
            {lang === 'ar'
              ? 'يمكنك طلب ترتيب رحلتك لأي وجهة مطلوبة عبر نموذج الحجز وسيتواصل معك فريق المسار مباشرة.'
              : 'Request travel arrangements to any preferred destination and our team will respond directly.'}
          </p>
          <MagneticButton
            onClick={() => onBookWithPrefill({ serviceType: 'flight' })}
            className="inline-flex items-center justify-center px-6 py-3 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:text-white text-xs sm:text-sm font-bold rounded-xl transition-colors"
          >
            {t.common.planTrip}
          </MagneticButton>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {destinations.map((dest, idx) => {
            const name = lang === 'ar' ? dest.nameAr : dest.nameEn;
            const country = lang === 'ar' ? dest.countryAr : dest.countryEn;
            const desc = lang === 'ar' ? dest.descriptionAr : dest.descriptionEn;
            const season = lang === 'ar' ? dest.bestSeasonAr : dest.bestSeasonEn;
            const spanClass = idx % 3 === 0 ? 'md:col-span-12' : 'md:col-span-6';

            return (
              <FadeUpSection key={dest.id} delay={idx * 0.06} className={spanClass}>
                <article className="group h-full bg-white border border-neutral-200 hover:border-[#C9982D] rounded-2xl overflow-hidden flex flex-col sm:flex-row transition-all duration-300 hover:shadow-[0_20px_42px_-18px_rgba(0,0,0,0.18)]">
                  <div
                    className={`${
                      idx % 3 === 0 ? 'sm:w-1/2' : 'sm:w-2/5'
                    } aspect-[4/3] sm:aspect-auto bg-neutral-100 overflow-hidden`}
                  >
                    <SmartImage
                      src={dest.imageUrl}
                      alt={name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#A37C28] mb-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{country}</span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#050505] mb-2.5">
                        {name}
                      </h2>
                      <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">{desc}</p>
                    </div>

                    <div className="pt-4 border-t border-neutral-100 space-y-3">
                      {season && (
                        <div className="flex items-center gap-2 text-xs text-neutral-500">
                          <Calendar className="w-3.5 h-3.5 text-[#C9982D]" />
                          <span>
                            {lang === 'ar' ? 'أفضل موسم للزيارة: ' : 'Best Season: '}
                            <strong className="text-neutral-800">{season}</strong>
                          </span>
                        </div>
                      )}
                      <MagneticButton
                        onClick={() =>
                          onBookWithPrefill({
                            serviceType:
                              dest.id === 'dest-makkah' || dest.id === 'dest-madinah'
                                ? 'umrah'
                                : 'package',
                            destination: name,
                          })
                        }
                        className="w-full py-3 px-4 bg-[#050505] border border-[#C9982D]/85 hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl transition-all"
                      >
                        {t.common.planTrip}
                      </MagneticButton>
                    </div>
                  </div>
                </article>
              </FadeUpSection>
            );
          })}
        </div>
      )}
    </div>
  );
};
