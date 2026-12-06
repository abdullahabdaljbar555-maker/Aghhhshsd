import React, { useState } from 'react';
import { Share2 } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  BlurFadeText,
  MagneticButton,
  SplitWordReveal,
  StaggerGrid,
  StaggerItem,
  TiltCard,
} from '../components/MotionPrimitives';
import { SmartImage } from '../components/SmartImage';
import type { BookingPrefill, Language, OfferCategory, TravelOffer } from '../types';

interface OffersPageProps {
  lang: Language;
  offers: TravelOffer[];
  onBookWithPrefill: (prefill: BookingPrefill) => void;
  onShareOffer: (offer: TravelOffer) => void;
}

export const OffersPage: React.FC<OffersPageProps> = ({
  lang,
  offers,
  onBookWithPrefill,
  onShareOffer,
}) => {
  const t = TRANSLATIONS[lang];
  const [filter, setFilter] = useState<'all' | OfferCategory>('all');

  const filtered = offers.filter((o) => (filter === 'all' ? true : o.category === filter));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-3">
            <span className="h-[1px] w-8 bg-[#C9982D]" />
            <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
              {lang === 'ar' ? 'اختيارات المسار الموسمية' : 'CURATED TRAVEL OFFERS'}
            </span>
          </div>
          <SplitWordReveal
            text={t.sections.offersTitle}
            as="h1"
            immediate
            className="font-display text-3xl sm:text-5xl font-bold text-[#050505]"
          />
          <BlurFadeText immediate delay={0.14} className="text-base text-neutral-600">
            <p>{t.sections.offersSubtitle}</p>
          </BlurFadeText>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-xl self-start border border-neutral-200/70">
          {(
            [
              { key: 'all', label: t.offers.all },
              { key: 'travel', label: t.offers.travel },
              { key: 'hotel', label: t.offers.hotel },
              { key: 'package', label: t.offers.package },
              { key: 'seasonal', label: t.offers.seasonal },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                filter === tab.key
                  ? 'bg-[#050505] text-[#EDD5A4] shadow-sm'
                  : 'text-neutral-600 hover:text-[#050505]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-12 text-center text-sm text-neutral-500">
          {lang === 'ar' ? 'لا توجد عروض متاحة حالياً ضمن هذا التصنيف.' : 'No offers currently listed in this category.'}
        </div>
      ) : (
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {filtered.map((offer, idx) => {
            const title = lang === 'ar' ? offer.titleAr : offer.titleEn;
            const desc = lang === 'ar' ? offer.descriptionAr : offer.descriptionEn;
            const details = lang === 'ar' ? offer.detailsAr : offer.detailsEn;
            const priceLabel = lang === 'ar' ? offer.priceLabelAr : offer.priceLabelEn;
            const colSpan =
              idx === 0 && filtered.length >= 3 ? 'md:col-span-6 lg:col-span-6' : 'md:col-span-6 lg:col-span-3';

            return (
              <StaggerItem key={offer.id} className={colSpan}>
                <TiltCard>
                  <article className="group h-full bg-white border border-neutral-200 hover:border-[#C9982D] rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_20px_42px_-18px_rgba(0,0,0,0.2)]">
                    <div
                      className={`${
                        idx === 0 && filtered.length >= 3 ? 'aspect-[16/10]' : 'aspect-[4/3]'
                      } bg-neutral-100 overflow-hidden`}
                    >
                      <SmartImage
                        src={offer.imageUrl}
                        alt={title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 text-xs text-neutral-500 mb-2">
                        <span>{lang === 'ar' ? offer.destinationAr : offer.destinationEn}</span>
                        {offer.durationAr && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{lang === 'ar' ? offer.durationAr : offer.durationEn}</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-bold text-[#050505] mb-2">{title}</h2>
                      <p className="text-sm text-neutral-600 leading-relaxed mb-3">{desc}</p>
                      {details && (
                        <p className="text-xs text-neutral-500 leading-relaxed mb-4 flex-1">{details}</p>
                      )}

                      <div className="pt-4 border-t border-neutral-100 mt-auto space-y-3">
                        <p className="text-sm font-bold text-[#A37C28]">
                          {priceLabel ? priceLabel : t.offers.priceUponRequest}
                        </p>
                        <div className="flex items-center gap-2">
                          <MagneticButton
                            onClick={() =>
                              onBookWithPrefill({
                                serviceType: offer.category === 'hotel' ? 'hotel' : 'package',
                                destination: lang === 'ar' ? offer.destinationAr : offer.destinationEn,
                                relatedItemTitle: title,
                              })
                            }
                            className="flex-1 py-2.5 px-4 bg-[#050505] border border-[#C9982D]/85 hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl transition-all"
                          >
                            {t.offers.requestOffer}
                          </MagneticButton>
                          <button
                            type="button"
                            onClick={() => onShareOffer(offer)}
                            className="p-2.5 border border-neutral-200 hover:border-[#C9982D] hover:bg-neutral-50 text-neutral-700 rounded-xl transition-colors"
                            aria-label={t.offers.shareOffer}
                            title={t.offers.shareOffer}
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}
    </div>
  );
};
