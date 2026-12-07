import React from 'react';
import { ArrowLeft, ArrowRight, CalendarClock, Share2 } from 'lucide-react';
import {
  OFFER_CATEGORIES_META,
  OFFER_CATEGORY_LABEL_MAP,
  getOfferBookingServiceType,
  inferOfferServiceCategory,
} from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { MagneticButton } from './MotionPrimitives';
import { SmartImage } from './SmartImage';
import type { BookingPrefill, Language, TravelOffer } from '../types';

interface OfferCardProps {
  lang: Language;
  offer: TravelOffer;
  onBookWithPrefill: (prefill: BookingPrefill) => void;
  onShareOffer: (offer: TravelOffer) => void;
  compact?: boolean;
}

function formatDateLabel(isoDate: string, lang: Language): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export const OfferCard: React.FC<OfferCardProps> = ({
  lang,
  offer,
  onBookWithPrefill,
  onShareOffer,
  compact = false,
}) => {
  const t = TRANSLATIONS[lang];
  const ArrowDir = lang === 'ar' ? ArrowLeft : ArrowRight;

  const serviceCat = inferOfferServiceCategory(offer);
  const categoryMeta = OFFER_CATEGORIES_META.find((c) => c.key === serviceCat);
  const categoryLabel =
    lang === 'ar'
      ? OFFER_CATEGORY_LABEL_MAP[serviceCat].ar
      : OFFER_CATEGORY_LABEL_MAP[serviceCat].en;

  const title = lang === 'ar' ? offer.titleAr : offer.titleEn;
  const desc = lang === 'ar' ? offer.descriptionAr : offer.descriptionEn;
  const details = lang === 'ar' ? offer.detailsAr : offer.detailsEn;
  const destination = lang === 'ar' ? offer.destinationAr : offer.destinationEn;
  const duration = lang === 'ar' ? offer.durationAr : offer.durationEn;

  const priceLabel = (lang === 'ar' ? offer.priceLabelAr : offer.priceLabelEn)?.trim() || '';
  const previousPrice =
    (lang === 'ar' ? offer.previousPriceAr : offer.previousPriceEn)?.trim() || '';
  const hasRealPrice = priceLabel.length > 0;
  const hasRealPreviousPrice = hasRealPrice && previousPrice.length > 0 && previousPrice !== priceLabel;

  const validFrom = (offer.validFrom || '').trim();
  const validUntil = (offer.validUntil || '').trim();
  const hasValidity = Boolean(validFrom || validUntil);

  const validityText =
    validFrom && validUntil
      ? `${t.offers.validRangeLabel}: ${formatDateLabel(validFrom, lang)} — ${formatDateLabel(validUntil, lang)}`
      : validUntil
        ? `${t.offers.validUntilLabel}: ${formatDateLabel(validUntil, lang)}`
        : validFrom
          ? `${t.offers.validRangeLabel}: ${formatDateLabel(validFrom, lang)}`
          : '';

  const imgSrc = offer.imageUrl || categoryMeta?.defaultImageUrl;

  return (
    <article className="group h-full bg-white border border-neutral-200 hover:border-[#C9982D] rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_20px_44px_-18px_rgba(0,0,0,0.2)]">
      {/* Offer Image */}
      <div className="relative aspect-[4/3] bg-[#050505] overflow-hidden">
        <SmartImage
          src={imgSrc}
          alt={title}
          fallbackTitle={title}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/75 via-transparent to-transparent pointer-events-none" />
        <div className="absolute bottom-3 inset-x-4 flex items-center justify-between gap-2 text-xs font-semibold text-[#EDD5A4]">
          <span className="truncate">{categoryLabel}</span>
          {duration && (
            <span className="text-neutral-200 font-normal shrink-0">{duration}</span>
          )}
        </div>
      </div>

      {/* Offer Body */}
      <div className={`${compact ? 'p-5' : 'p-6'} flex-1 flex flex-col`}>
        {destination && (
          <div className="flex items-center gap-2 text-xs text-neutral-500 mb-2">
            <span>{destination}</span>
          </div>
        )}

        <h3 className="font-display text-lg sm:text-xl font-bold text-[#050505] mb-2 leading-snug">
          {title}
        </h3>

        <p className="text-sm text-neutral-600 leading-relaxed mb-3">{desc}</p>

        {details && (
          <p
            className={`text-xs text-neutral-500 leading-relaxed mb-4 ${
              compact ? 'line-clamp-2' : ''
            }`}
          >
            {details}
          </p>
        )}

        {hasValidity && (
          <div className="flex items-center gap-2 text-xs text-neutral-700 bg-[#FAF8F3] border border-[#C9982D]/25 rounded-lg px-3 py-2 mb-4 tabular-nums">
            <CalendarClock className="w-3.5 h-3.5 text-[#A37C28] shrink-0" />
            <span>{validityText}</span>
          </div>
        )}

        {/* Pricing + CTA Footer */}
        <div className="pt-4 border-t border-neutral-100 mt-auto space-y-3.5">
          <div className="flex flex-wrap items-baseline gap-2.5">
            {hasRealPrice ? (
              <>
                <span className="text-base font-bold text-[#A37C28] tabular-nums">
                  {priceLabel}
                </span>
                {hasRealPreviousPrice && (
                  <span className="text-xs text-neutral-400 line-through tabular-nums">
                    {t.offers.previousPriceLabel}: {previousPrice}
                  </span>
                )}
              </>
            ) : (
              <span className="text-xs font-semibold text-[#A37C28]">
                {t.offers.priceUponRequest}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <MagneticButton
              onClick={() =>
                onBookWithPrefill({
                  serviceType: getOfferBookingServiceType(offer),
                  destination: destination || undefined,
                  relatedItemTitle: title,
                })
              }
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#050505] border border-[#C9982D]/85 hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap"
            >
              <span>{hasRealPrice ? t.offers.bookNow : t.offers.inquireOffer}</span>
              <ArrowDir className="w-3.5 h-3.5" />
            </MagneticButton>
            <button
              type="button"
              onClick={() => onShareOffer(offer)}
              className="p-2.5 border border-neutral-200 hover:border-[#C9982D] hover:bg-neutral-50 text-neutral-700 rounded-xl transition-colors shrink-0"
              aria-label={t.offers.shareOffer}
              title={t.offers.shareOffer}
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
