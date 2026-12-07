import React, { useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  CheckCircle2,
  Compass,
  FileCheck2,
  Plane,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  DEFAULT_SERVICES,
  SERVICE_CATEGORIES,
  getOfferBookingServiceType,
  inferCategoryForService,
  inferOfferServiceCategory,
  isOfferCurrentlyValid,
} from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { BookingForm } from '../components/BookingForm';
import { DualWhatsAppButtons } from '../components/DualWhatsAppButtons';
import {
  BlurFadeText,
  FadeUpSection,
  MagneticButton,
  MaskRevealHeading,
  ParallaxImage,
  SplitWordReveal,
  StaggerGrid,
  StaggerItem,
  TiltCard,
} from '../components/MotionPrimitives';
import { SmartImage } from '../components/SmartImage';
import type {
  BookingPrefill,
  Language,
  ServiceBookingType,
  ServiceCategoryKey,
  SiteSettings,
  TravelOffer,
  TravelService,
} from '../types';

interface ServicesPageProps {
  lang: Language;
  services: TravelService[];
  offers?: TravelOffer[];
  settings?: SiteSettings;
  selectedCategoryKey?: ServiceCategoryKey;
  selectedSlug?: string;
  onNavigate: (path: string) => void;
  onBookWithPrefill: (prefill: BookingPrefill) => void;
  onSuccessToast?: (msg: string) => void;
  onErrorToast?: (msg: string) => void;
}

function getCategoryIcon(key: ServiceCategoryKey) {
  switch (key) {
    case 'hajj-umrah-visas':
      return Compass;
    case 'flight-tickets':
      return Plane;
    case 'international-transport':
      return Bus;
    case 'special-approvals':
      return ShieldCheck;
  }
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  lang,
  services,
  offers = [],
  settings,
  selectedCategoryKey,
  selectedSlug,
  onNavigate,
  onBookWithPrefill,
  onSuccessToast,
  onErrorToast,
}) => {
  const t = TRANSLATIONS[lang];
  const ArrowDir = lang === 'ar' ? ArrowLeft : ArrowRight;
  const embeddedFormRef = useRef<HTMLDivElement | null>(null);

  const activeValidOffers = useMemo(
    () => offers.filter((o) => isOfferCurrentlyValid(o)),
    [offers]
  );

  const findLinkedOffers = (bookingType: ServiceBookingType) =>
    activeValidOffers.filter((o) => {
      const offerBt = getOfferBookingServiceType(o);
      if (bookingType === 'visa') {
        const cat = inferOfferServiceCategory(o);
        return cat === 'family_visit' || cat === 'work_visa';
      }
      return offerBt === bookingType;
    });

  const mergedServices = useMemo(() => {
    // Preserve custom Firestore services, supplemented by any official divisions not yet synced
    const existingSlugs = new Set(services.map((s) => s.slug));
    const missingDefaults = DEFAULT_SERVICES.filter((d) => !existingSlugs.has(d.slug));
    // Prioritize official approved slugs cleanly while honoring admin edits on matching IDs/slugs
    const combined = [...services];
    for (const def of missingDefaults) {
      combined.push(def);
    }
    return combined;
  }, [services]);

  const servicesByDivision = useMemo(() => {
    const map: Record<ServiceCategoryKey, TravelService[]> = {
      'hajj-umrah-visas': [],
      'flight-tickets': [],
      'international-transport': [],
      'special-approvals': [],
    };
    const officialSlugs = new Set(DEFAULT_SERVICES.map((d) => d.slug));
    for (const svc of mergedServices) {
      const cat = inferCategoryForService(svc);
      if (officialSlugs.has(svc.slug) || svc.category) {
        map[cat].push(svc);
      }
    }
    (Object.keys(map) as ServiceCategoryKey[]).forEach((k) => {
      if (map[k].length === 0) {
        map[k] = DEFAULT_SERVICES.filter((d) => d.category === k);
      } else {
        map[k].sort((a, b) => a.sortOrder - b.sortOrder);
      }
    });
    return map;
  }, [mergedServices]);

  const scrollToEmbeddedForm = () => {
    embeddedFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // =========================================================================
  // VIEW C: DEDICATED SERVICE DETAIL PAGE (/services/:slug)
  // =========================================================================
  if (selectedSlug) {
    const service =
      mergedServices.find((s) => s.slug === selectedSlug) ||
      DEFAULT_SERVICES.find((s) => s.slug === selectedSlug) ||
      DEFAULT_SERVICES[0];
    if (!service) return null;

    const division =
      SERVICE_CATEGORIES.find((c) => c.key === inferCategoryForService(service)) ||
      SERVICE_CATEGORIES[0];
    const title = lang === 'ar' ? service.titleAr : service.titleEn;
    const fullDesc = lang === 'ar' ? service.fullDescAr : service.fullDescEn;
    const features = (lang === 'ar' ? service.featuresAr : service.featuresEn) || [];
    const siblingServices = servicesByDivision[division.key].filter((s) => s.slug !== service.slug);
    const linkedOffers = findLinkedOffers(service.bookingType);

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-neutral-500">
          <button
            type="button"
            onClick={() => onNavigate('/services')}
            className="hover:text-[#050505] transition-colors"
          >
            {t.nav.services}
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => onNavigate(`/services/category/${division.key}`)}
            className="hover:text-[#050505] transition-colors"
          >
            {lang === 'ar' ? division.titleAr : division.titleEn}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#050505] font-semibold">{title}</span>
        </nav>

        {/* Service Editorial Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <ParallaxImage className="lg:col-span-6 rounded-2xl border border-neutral-200 min-h-[340px] sm:min-h-[420px]">
            <SmartImage src={service.imageUrl} alt={title} className="w-full h-full object-cover" />
          </ParallaxImage>

          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="inline-flex items-center gap-3">
              <span className="h-[1px] w-8 bg-[#C9982D]" />
              <span className="text-xs font-semibold tracking-wide text-[#A37C28]">
                {lang === 'ar' ? division.titleAr : division.titleEn}
              </span>
            </div>

            <MaskRevealHeading
              as="h1"
              immediate
              className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#050505] leading-tight"
            >
              {title}
            </MaskRevealHeading>

            <BlurFadeText immediate delay={0.1} className="text-base text-neutral-600 leading-relaxed">
              <p>{fullDesc}</p>
            </BlurFadeText>

            {features.length > 0 && (
              <FadeUpSection className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-3">
                <h2 className="font-display text-base font-bold text-[#050505]">
                  {lang === 'ar' ? 'تفاصيل الخدمة والمتابعة' : 'Service Scope & Coordination'}
                </h2>
                <ul className="space-y-2.5">
                  {features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-neutral-700">
                      <CheckCircle2 className="w-4 h-4 text-[#C9982D] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </FadeUpSection>
            )}

            {(service.bookingType === 'visa' || service.bookingType === 'security_approval') && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#FAF5E8] border border-[#C9982D]/35 text-xs text-neutral-800 leading-relaxed">
                <ShieldAlert className="w-4 h-4 text-[#A37C28] shrink-0 mt-0.5" />
                <p>{t.booking.officialDecisionDisclaimer}</p>
              </div>
            )}

            <div className="space-y-4 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <MagneticButton
                  onClick={scrollToEmbeddedForm}
                  className="px-7 py-3.5 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl transition-all shadow-md"
                >
                  {t.sections.requestService}
                </MagneticButton>
                <button
                  type="button"
                  onClick={() => onNavigate(`/services/category/${division.key}`)}
                  className="px-5 py-3.5 border border-neutral-300 hover:border-[#C9982D] hover:bg-neutral-50 text-[#050505] text-sm font-semibold rounded-xl transition-colors"
                >
                  {t.sections.exploreDivision}
                </button>
              </div>

              <div className="pt-2 border-t border-neutral-200/80 space-y-2">
                <p className="text-xs font-semibold text-neutral-500">
                  {lang === 'ar'
                    ? 'تواصل مباشر عبر الواتساب بخصوص هذه الخدمة:'
                    : 'Direct WhatsApp consultation for this service:'}
                </p>
                <DualWhatsAppButtons lang={lang} settings={settings} contextTitle={title} compact />
              </div>
            </div>
          </div>
        </div>

        {/* Embedded Service-Specific Smart Request Form */}
        <div ref={embeddedFormRef} className="scroll-mt-24 pt-6 border-t border-neutral-200 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#A37C28]">{title}</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#050505]">
              {lang === 'ar' ? 'نموذج طلب الخدمة المخصص' : 'Dedicated Service Request Form'}
            </h2>
            <p className="text-sm text-neutral-600">
              {lang === 'ar'
                ? 'أدخل بياناتك في النموذج أدناه ليصل طلبك مباشرة لفريق المسار برقم مرجعي خاص بهذه الخدمة.'
                : 'Complete the smart form below to submit your inquiry with a tracking reference code.'}
            </p>
          </div>

          <BookingForm
            lang={lang}
            settings={settings}
            prefill={{
              serviceType: service.bookingType,
              relatedItemTitle: title,
              destination:
                service.bookingType === 'security_approval'
                  ? lang === 'ar'
                    ? 'جمهورية مصر العربية'
                    : 'Egypt'
                  : undefined,
            }}
            onSuccessToast={onSuccessToast || (() => {})}
            onErrorToast={onErrorToast || (() => {})}
            onBackHome={() => onNavigate('/')}
          />
        </div>

        {/* Linked Published Offers for This Service */}
        {linkedOffers.length > 0 && (
          <div className="pt-10 border-t border-neutral-200 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-[#050505]">
                {lang === 'ar' ? 'العروض المرتبطة بهذه الخدمة' : 'Related Offers for This Service'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/offers')}
                className="text-xs font-bold text-[#A37C28] hover:text-[#050505] transition-colors"
              >
                {t.offers.viewAllOffers}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {linkedOffers.slice(0, 3).map((offer) => (
                <div
                  key={offer.id}
                  className="bg-white border border-neutral-200 hover:border-[#C9982D] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all"
                >
                  <div className="space-y-2">
                    <h3 className="font-display text-base font-bold text-[#050505]">
                      {lang === 'ar' ? offer.titleAr : offer.titleEn}
                    </h3>
                    <p className="text-xs text-neutral-600 leading-relaxed line-clamp-3">
                      {lang === 'ar' ? offer.descriptionAr : offer.descriptionEn}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onBookWithPrefill({
                        serviceType: getOfferBookingServiceType(offer),
                        destination: (lang === 'ar' ? offer.destinationAr : offer.destinationEn) || undefined,
                        relatedItemTitle: lang === 'ar' ? offer.titleAr : offer.titleEn,
                      })
                    }
                    className="w-full py-2.5 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:text-white text-xs font-bold rounded-xl transition-colors"
                  >
                    {t.offers.requestOffer}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Related services in same division */}
        {siblingServices.length > 0 && (
          <div className="pt-10 border-t border-neutral-200 space-y-6">
            <h2 className="font-display text-xl font-bold text-[#050505]">
              {lang === 'ar' ? 'خدمات أخرى في نفس القسم' : 'More in This Division'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {siblingServices.map((other) => (
                <button
                  key={other.id}
                  type="button"
                  onClick={() => onNavigate(`/services/${other.slug}`)}
                  className="text-start p-5 bg-white border border-neutral-200 rounded-2xl hover:border-[#C9982D] transition-all flex items-center gap-4 group"
                >
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-neutral-100 shrink-0">
                    <SmartImage
                      src={other.imageUrl}
                      alt={lang === 'ar' ? other.titleAr : other.titleEn}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#050505] group-hover:text-[#A37C28] mb-1">
                      {lang === 'ar' ? other.titleAr : other.titleEn}
                    </h3>
                    <p className="text-xs text-neutral-600 line-clamp-2">
                      {lang === 'ar' ? other.shortDescAr : other.shortDescEn}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW B: DEDICATED DIVISION PAGE (/services/category/:categoryKey)
  // =========================================================================
  if (selectedCategoryKey) {
    const division =
      SERVICE_CATEGORIES.find((c) => c.key === selectedCategoryKey) || SERVICE_CATEGORIES[0];
    const items = servicesByDivision[division.key];
    const DivisionIcon = getCategoryIcon(division.key);

    return (
      <div>
        {/* Dark Luxury Division Hero */}
        <section className="relative bg-[#050505] text-white pt-28 sm:pt-32 pb-16 overflow-hidden">
          <div className="absolute inset-0">
            <SmartImage
              src={division.imageUrl}
              alt={lang === 'ar' ? division.titleAr : division.titleEn}
              className="w-full h-full object-cover opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/75 to-[#050505]/85" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <button
              type="button"
              onClick={() => onNavigate('/services')}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-neutral-300 hover:text-[#EDD5A4] transition-colors"
            >
              <span>{t.common.backToServices}</span>
              <span aria-hidden="true">/</span>
              <span className="text-[#E0B85A]">
                {lang === 'ar' ? division.subtitleAr : division.subtitleEn}
              </span>
            </button>

            <div className="max-w-3xl space-y-4">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#EDD5A4]">
                <DivisionIcon className="w-4 h-4 text-[#C9982D]" />
                <span>{lang === 'ar' ? division.subtitleAr : division.subtitleEn}</span>
              </div>

              <MaskRevealHeading
                as="h1"
                immediate
                className="font-display text-3xl sm:text-5xl font-bold leading-tight"
              >
                {lang === 'ar' ? division.titleAr : division.titleEn}
              </MaskRevealHeading>

              <BlurFadeText immediate delay={0.12} className="text-base sm:text-lg text-neutral-200 leading-relaxed">
                <p>{lang === 'ar' ? division.descriptionAr : division.descriptionEn}</p>
              </BlurFadeText>

              <div className="pt-2">
                <DualWhatsAppButtons
                  lang={lang}
                  settings={settings}
                  contextTitle={lang === 'ar' ? division.titleAr : division.titleEn}
                  surface="dark"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Division Service Cards */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((svc) => {
              const title = lang === 'ar' ? svc.titleAr : svc.titleEn;
              return (
                <TiltCard key={svc.id}>
                  <article className="h-full bg-white border border-neutral-200 hover:border-[#C9982D] rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_22px_44px_-18px_rgba(0,0,0,0.2)]">
                    <div
                      onClick={() => onNavigate(`/services/${svc.slug}`)}
                      className="cursor-pointer relative aspect-[16/10] bg-neutral-100 overflow-hidden"
                    >
                      <SmartImage
                        src={svc.imageUrl}
                        alt={title}
                        className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/70 via-transparent to-transparent" />
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                      <div className="space-y-2.5">
                        <h2
                          onClick={() => onNavigate(`/services/${svc.slug}`)}
                          className="cursor-pointer font-display text-xl font-bold text-[#050505] hover:text-[#A37C28] transition-colors"
                        >
                          {title}
                        </h2>
                        <p className="text-sm text-neutral-600 leading-relaxed">
                          {lang === 'ar' ? svc.fullDescAr : svc.fullDescEn}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            onBookWithPrefill({
                              serviceType: svc.bookingType,
                              relatedItemTitle: title,
                            })
                          }
                          className="flex-1 py-2.5 px-4 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] text-[#EDD5A4] hover:text-white text-xs font-bold rounded-xl transition-colors whitespace-nowrap"
                        >
                          {t.sections.requestService}
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate(`/services/${svc.slug}`)}
                          className="py-2.5 px-4 border border-neutral-300 hover:border-[#C9982D] text-[#050505] text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
                        >
                          {t.sections.discoverMore}
                        </button>
                      </div>
                    </div>
                  </article>
                </TiltCard>
              );
            })}
          </div>

          {/* Embedded Division Smart Request Form */}
          <div ref={embeddedFormRef} className="pt-8 border-t border-neutral-200 space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-xs font-semibold text-[#A37C28]">
                {lang === 'ar' ? division.titleAr : division.titleEn}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#050505]">
                {lang === 'ar' ? 'قدّم طلبك لهذا القسم' : 'Submit a Request for This Division'}
              </h2>
            </div>

            <BookingForm
              lang={lang}
              settings={settings}
              prefill={{
                serviceType: division.defaultBookingType,
                relatedItemTitle: lang === 'ar' ? division.titleAr : division.titleEn,
              }}
              onSuccessToast={onSuccessToast || (() => {})}
              onErrorToast={onErrorToast || (() => {})}
              onBackHome={() => onNavigate('/')}
            />
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // VIEW A: SERVICES OVERVIEW — 4 DISTINCT ARCHITECTURAL DIVISIONS (/services)
  // =========================================================================
  const div1 = SERVICE_CATEGORIES[0]; // Hajj, Umrah & Visas
  const div2 = SERVICE_CATEGORIES[1]; // Flight Tickets
  const div3 = SERVICE_CATEGORIES[2]; // International Transport
  const div4 = SERVICE_CATEGORIES[3]; // Special Approvals

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-20">
      {/* Header */}
      <div className="max-w-3xl space-y-4">
        <div className="inline-flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#C9982D]" />
          <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
            {lang === 'ar' ? 'أربعة أقسام تخصصية' : 'FOUR DEDICATED DIVISIONS'}
          </span>
        </div>
        <SplitWordReveal
          text={t.sections.servicesTitle}
          as="h1"
          immediate
          className="font-display text-3xl sm:text-5xl font-bold text-[#050505]"
        />
        <BlurFadeText immediate delay={0.12} className="text-base sm:text-lg text-neutral-600 leading-relaxed">
          <p>{t.sections.servicesSubtitle}</p>
        </BlurFadeText>

        {/* Quick Division Jump Navigation */}
        <div className="flex flex-wrap gap-2 pt-2">
          {SERVICE_CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => onNavigate(`/services/category/${cat.key}`)}
              className="px-4 py-2 rounded-xl border border-neutral-300 hover:border-[#C9982D] bg-white hover:bg-[#050505] text-xs sm:text-sm font-semibold text-[#050505] hover:text-[#EDD5A4] transition-all"
            >
              {lang === 'ar' ? cat.titleAr : cat.titleEn}
            </button>
          ))}
        </div>
      </div>

      {/* DIVISION 1: HAJJ, UMRAH & VISAS — Editorial Light Sanctuary Trio */}
      <FadeUpSection className="bg-white border border-neutral-200 rounded-3xl p-6 sm:p-10 space-y-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold text-[#A37C28]">
              01 — {lang === 'ar' ? div1.subtitleAr : div1.subtitleEn}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#050505]">
              {lang === 'ar' ? div1.titleAr : div1.titleEn}
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              {lang === 'ar' ? div1.descriptionAr : div1.descriptionEn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(`/services/category/${div1.key}`)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:bg-[#141414] text-xs sm:text-sm font-bold rounded-xl transition-colors shrink-0 self-start"
          >
            <span>{t.sections.exploreDivision}</span>
            <ArrowDir className="w-4 h-4" />
          </button>
        </div>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {servicesByDivision[div1.key].map((svc) => {
            const title = lang === 'ar' ? svc.titleAr : svc.titleEn;
            return (
              <StaggerItem key={svc.id}>
                <article className="group h-full bg-neutral-50 border border-neutral-200 hover:border-[#C9982D] rounded-2xl overflow-hidden flex flex-col transition-all duration-300">
                  <div
                    onClick={() => onNavigate(`/services/${svc.slug}`)}
                    className="cursor-pointer aspect-[4/3] overflow-hidden bg-neutral-200"
                  >
                    <SmartImage
                      src={svc.imageUrl}
                      alt={title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3
                        onClick={() => onNavigate(`/services/${svc.slug}`)}
                        className="cursor-pointer font-display text-lg font-bold text-[#050505] group-hover:text-[#A37C28] mb-2 transition-colors"
                      >
                        {title}
                      </h3>
                      <p className="text-sm text-neutral-600 leading-relaxed">
                        {lang === 'ar' ? svc.shortDescAr : svc.shortDescEn}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          onBookWithPrefill({ serviceType: svc.bookingType, relatedItemTitle: title })
                        }
                        className="px-4 py-2 bg-[#050505] border border-[#C9982D]/80 text-[#EDD5A4] hover:text-white text-xs font-bold rounded-lg transition-colors"
                      >
                        {t.sections.requestService}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/services/${svc.slug}`)}
                        className="px-3 py-2 text-xs font-semibold text-neutral-700 hover:text-[#050505]"
                      >
                        {t.sections.discoverMore}
                      </button>
                    </div>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </FadeUpSection>

      {/* DIVISION 2: FLIGHT TICKETS — Obsidian Luxury Aviation Split Showcase */}
      <FadeUpSection className="relative bg-[#050505] text-white border border-[#C9982D]/30 rounded-3xl p-6 sm:p-10 lg:p-12 overflow-hidden space-y-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/3 w-96 h-96 rounded-full bg-[#C9982D]/10 blur-3xl"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold text-[#E0B85A]">
              02 — {lang === 'ar' ? div2.subtitleAr : div2.subtitleEn}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {lang === 'ar' ? div2.titleAr : div2.titleEn}
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              {lang === 'ar' ? div2.descriptionAr : div2.descriptionEn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(`/services/category/${div2.key}`)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 border border-[#C9982D]/70 hover:bg-[#C9982D] text-[#EDD5A4] hover:text-[#050505] text-xs sm:text-sm font-bold rounded-xl transition-colors shrink-0 self-start"
          >
            <span>{t.sections.exploreDivision}</span>
            <ArrowDir className="w-4 h-4" />
          </button>
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {servicesByDivision[div2.key].map((svc) => {
            const title = lang === 'ar' ? svc.titleAr : svc.titleEn;
            return (
              <article
                key={svc.id}
                className="group bg-[#0E0E0E] border border-white/15 hover:border-[#C9982D] rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 transition-all duration-300"
              >
                <div
                  onClick={() => onNavigate(`/services/${svc.slug}`)}
                  className="cursor-pointer sm:col-span-5 aspect-[4/3] sm:aspect-auto overflow-hidden bg-neutral-900"
                >
                  <SmartImage
                    src={svc.imageUrl}
                    alt={title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="sm:col-span-7 p-6 flex flex-col justify-between space-y-4">
                  <div>
                    <Plane className="w-5 h-5 text-[#C9982D] mb-2.5" />
                    <h3
                      onClick={() => onNavigate(`/services/${svc.slug}`)}
                      className="cursor-pointer font-display text-xl font-bold text-white group-hover:text-[#EDD5A4] mb-2 transition-colors"
                    >
                      {title}
                    </h3>
                    <p className="text-sm text-neutral-300 leading-relaxed">
                      {lang === 'ar' ? svc.shortDescAr : svc.shortDescEn}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        onBookWithPrefill({ serviceType: 'flight', relatedItemTitle: title })
                      }
                      className="px-4 py-2 bg-[#050505] border border-[#C9982D] hover:bg-[#C9982D] text-[#EDD5A4] hover:text-[#050505] text-xs font-bold rounded-lg transition-colors"
                    >
                      {t.sections.requestService}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/services/${svc.slug}`)}
                      className="px-3 py-2 text-xs font-semibold text-neutral-300 hover:text-white"
                    >
                      {t.sections.discoverMore}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </FadeUpSection>

      {/* DIVISION 3 & DIVISION 4 — Asymmetric Architectural Composition */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* DIVISION 3: INTERNATIONAL TRANSPORT — Full Horizon Scenic Panel */}
        <FadeUpSection className="lg:col-span-6 flex flex-col justify-between bg-white border border-neutral-200 rounded-3xl overflow-hidden shadow-sm">
          {servicesByDivision[div3.key].slice(0, 1).map((svc) => {
            const title = lang === 'ar' ? svc.titleAr : svc.titleEn;
            return (
              <div key={svc.id} className="flex flex-col h-full justify-between">
                <div>
                  <div
                    onClick={() => onNavigate(`/services/${svc.slug}`)}
                    className="cursor-pointer relative h-64 sm:h-72 overflow-hidden bg-neutral-100 group"
                  >
                    <SmartImage
                      src={svc.imageUrl}
                      alt={title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/80 via-transparent to-transparent" />
                    <div className="absolute bottom-4 inset-x-6 flex items-center justify-between text-white">
                      <span className="text-xs font-bold text-[#EDD5A4]">
                        03 — {lang === 'ar' ? div3.titleAr : div3.titleEn}
                      </span>
                      <Bus className="w-5 h-5 text-[#C9982D]" />
                    </div>
                  </div>
                  <div className="p-6 sm:p-8 space-y-3">
                    <h2
                      onClick={() => onNavigate(`/services/${svc.slug}`)}
                      className="cursor-pointer font-display text-2xl font-bold text-[#050505] hover:text-[#A37C28] transition-colors"
                    >
                      {title}
                    </h2>
                    <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                      {lang === 'ar' ? svc.fullDescAr : svc.fullDescEn}
                    </p>
                  </div>
                </div>
                <div className="px-6 sm:px-8 pb-6 sm:pb-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onBookWithPrefill({ serviceType: 'transport', relatedItemTitle: title })
                    }
                    className="px-5 py-2.5 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:text-white text-xs sm:text-sm font-bold rounded-xl transition-colors"
                  >
                    {t.sections.requestService}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/services/category/${div3.key}`)}
                    className="px-4 py-2.5 border border-neutral-300 hover:border-[#C9982D] text-xs sm:text-sm font-semibold text-[#050505] rounded-xl transition-colors"
                  >
                    {t.sections.exploreDivision}
                  </button>
                </div>
              </div>
            );
          })}
        </FadeUpSection>

        {/* DIVISION 4: SPECIAL APPROVALS (EGYPT & JORDAN) — Formal Gold-Trimmed Dossier */}
        <FadeUpSection className="lg:col-span-6 flex flex-col justify-between bg-[#FAF8F3] border border-[#C9982D]/45 rounded-3xl overflow-hidden shadow-sm">
          {servicesByDivision[div4.key].slice(0, 1).map((svc) => {
            const title = lang === 'ar' ? svc.titleAr : svc.titleEn;
            return (
              <div key={svc.id} className="flex flex-col h-full justify-between">
                <div>
                  <div
                    onClick={() => onNavigate(`/services/${svc.slug}`)}
                    className="cursor-pointer relative h-64 sm:h-72 overflow-hidden bg-neutral-900 group"
                  >
                    <SmartImage
                      src={svc.imageUrl}
                      alt={title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/85 via-[#050505]/25 to-transparent" />
                    <div className="absolute bottom-4 inset-x-6 flex items-center justify-between text-white">
                      <span className="text-xs font-bold text-[#EDD5A4]">
                        04 — {lang === 'ar' ? div4.titleAr : div4.titleEn}
                      </span>
                      <FileCheck2 className="w-5 h-5 text-[#C9982D]" />
                    </div>
                  </div>
                  <div className="p-6 sm:p-8 space-y-3">
                    <h2
                      onClick={() => onNavigate(`/services/${svc.slug}`)}
                      className="cursor-pointer font-display text-2xl font-bold text-[#050505] hover:text-[#A37C28] transition-colors"
                    >
                      {title}
                    </h2>
                    <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
                      {lang === 'ar' ? svc.fullDescAr : svc.fullDescEn}
                    </p>
                  </div>
                </div>
                <div className="px-6 sm:px-8 pb-6 sm:pb-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onBookWithPrefill({
                        serviceType: 'security_approval',
                        relatedItemTitle: title,
                      })
                    }
                    className="px-5 py-2.5 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:text-white text-xs sm:text-sm font-bold rounded-xl transition-colors"
                  >
                    {t.sections.requestService}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/services/category/${div4.key}`)}
                    className="px-4 py-2.5 border border-[#C9982D]/60 bg-white hover:border-[#050505] text-xs sm:text-sm font-semibold text-[#050505] rounded-xl transition-colors"
                  >
                    {t.sections.exploreDivision}
                  </button>
                </div>
              </div>
            );
          })}
        </FadeUpSection>
      </div>

      {/* Customer Support & General Inquiries Banner */}
      <FadeUpSection className="bg-[#050505] text-white border border-[#C9982D]/35 rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold text-[#E0B85A]">
            {lang === 'ar' ? 'الاستفسارات وخدمة العملاء' : 'CUSTOMER INQUIRIES & SUPPORT'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {lang === 'ar' ? 'هل لديك استفسار عن رحلة أو مستندات مطلوبة؟' : 'Have a question about a trip or required documents?'}
          </h2>
          <p className="text-sm text-neutral-300 leading-relaxed">
            {lang === 'ar'
              ? 'يمكنك إرسال استفسارك مباشرة عبر قسم خدمة العملاء أو التواصل عبر الواتساب الرسمي لفروع السعودية واليمن.'
              : 'Submit your question directly to our Customer Support desk or reach our official Saudi and Yemen WhatsApp lines.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              onBookWithPrefill({
                serviceType: 'consultation',
                relatedItemTitle:
                  lang === 'ar' ? 'الاستفسارات وخدمة العملاء' : 'Customer Inquiries & Support',
              })
            }
            className="px-6 py-3 bg-[#C9982D] hover:bg-[#E0B85A] text-[#050505] text-xs sm:text-sm font-bold rounded-xl transition-colors"
          >
            {lang === 'ar' ? 'إرسال استفسار الآن' : 'Send Inquiry'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/contact')}
            className="px-5 py-3 border border-white/25 hover:border-[#C9982D] text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors"
          >
            {t.nav.contact}
          </button>
        </div>
      </FadeUpSection>
    </div>
  );
};
