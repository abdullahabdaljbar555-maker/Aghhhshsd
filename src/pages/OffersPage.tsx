import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  OFFER_CATEGORIES_META,
  inferOfferServiceCategory,
  isOfferCurrentlyValid,
} from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import {
  BlurFadeText,
  MagneticButton,
  SplitWordReveal,
  StaggerGrid,
  StaggerItem,
} from '../components/MotionPrimitives';
import { OfferCard } from '../components/OfferCard';
import type {
  BookingPrefill,
  Language,
  ServiceOfferCategory,
  TravelOffer,
} from '../types';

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
  const ArrowDir = lang === 'ar' ? ArrowLeft : ArrowRight;
  const [filter, setFilter] = useState<'all' | ServiceOfferCategory>('all');

  const validOffers = useMemo(
    () =>
      offers
        .filter((o) => isOfferCurrentlyValid(o))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [offers]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<ServiceOfferCategory, number> = {
      hajj: 0,
      umrah: 0,
      family_visit: 0,
      work_visa: 0,
      flight: 0,
      transport: 0,
    };
    for (const o of validOffers) {
      counts[inferOfferServiceCategory(o)] += 1;
    }
    return counts;
  }, [validOffers]);

  const filtered = useMemo(
    () =>
      validOffers.filter((o) =>
        filter === 'all' ? true : inferOfferServiceCategory(o) === filter
      ),
    [validOffers, filter]
  );

  const selectedCategoryMeta =
    filter === 'all' ? null : OFFER_CATEGORIES_META.find((c) => c.key === filter) || null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
      {/* Header */}
      <div className="max-w-3xl space-y-3 mb-10">
        <div className="inline-flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#C9982D]" />
          <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
            {lang === 'ar' ? 'المسار للسفريات وخدمات الحج والعمرة' : 'AL MASAR TRAVEL & HAJJ SERVICES'}
          </span>
        </div>
        <SplitWordReveal
          text={t.offers.pageTitle}
          as="h1"
          immediate
          className="font-display text-3xl sm:text-5xl font-bold text-[#050505]"
        />
        <BlurFadeText immediate delay={0.14} className="text-base text-neutral-600">
          <p>{t.offers.pageSubtitle}</p>
        </BlurFadeText>
      </div>

      {/* Interactive Service Category Tabs */}
      <div
        role="tablist"
        aria-label={t.offers.pageTitle}
        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-neutral-100 rounded-2xl border border-neutral-200/80 mb-10"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          onClick={() => setFilter('all')}
          className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
            filter === 'all'
              ? 'bg-[#050505] text-[#EDD5A4] shadow-sm border border-[#C9982D]/60'
              : 'text-neutral-700 hover:text-[#050505] hover:bg-white/70'
          }`}
        >
          <span>{t.offers.all}</span>
          <span
            className={`text-[11px] tabular-nums ${
              filter === 'all' ? 'text-[#C9982D]' : 'text-neutral-400'
            }`}
          >
            ({validOffers.length})
          </span>
        </button>

        {OFFER_CATEGORIES_META.map((cat) => {
          const isSelected = filter === cat.key;
          const label = lang === 'ar' ? cat.titleAr : cat.titleEn;
          const count = categoryCounts[cat.key];
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setFilter(cat.key)}
              className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                isSelected
                  ? 'bg-[#050505] text-[#EDD5A4] shadow-sm border border-[#C9982D]/60'
                  : 'text-neutral-700 hover:text-[#050505] hover:bg-white/70'
              }`}
            >
              <span>{label}</span>
              <span
                className={`text-[11px] tabular-nums ${
                  isSelected ? 'text-[#C9982D]' : 'text-neutral-400'
                }`}
              >
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Categorized Offers Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-5">
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
            {t.offers.emptyCategory}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <MagneticButton
              onClick={() =>
                onBookWithPrefill({
                  serviceType: selectedCategoryMeta?.bookingType || 'flight',
                  relatedItemTitle: selectedCategoryMeta
                    ? lang === 'ar'
                      ? selectedCategoryMeta.titleAr
                      : selectedCategoryMeta.titleEn
                    : undefined,
                })
              }
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#050505] border border-[#C9982D]/85 hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-xs sm:text-sm font-bold rounded-xl transition-all"
            >
              <span>{t.offers.requestCustomOffer}</span>
              <ArrowDir className="w-4 h-4" />
            </MagneticButton>
            {filter !== 'all' && validOffers.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="px-5 py-3 text-xs sm:text-sm font-semibold text-[#050505] border border-neutral-300 hover:border-[#C9982D] rounded-xl transition-colors"
              >
                {t.offers.all}
              </button>
            )}
          </div>
        </div>
      ) : (
        <StaggerGrid key={filter} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((offer) => (
            <StaggerItem key={offer.id}>
              <OfferCard
                lang={lang}
                offer={offer}
                onBookWithPrefill={onBookWithPrefill}
                onShareOffer={onShareOffer}
              />
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}
    </div>
  );
};
