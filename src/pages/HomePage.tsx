import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Bus,
  Compass,
  FileCheck2,
  MapPin,
  Plane,
  Search,
  Share2,
  ShieldCheck,
  Stamp,
  Users,
} from 'lucide-react';
import {
  DEFAULT_SERVICES,
  FAQ_ITEMS,
  GENERATED_IMAGES,
  PRIMARY_BOOKING_TYPES,
  SERVICE_CATEGORIES,
  SERVICE_TYPE_LABELS,
  inferCategoryForService,
} from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { BrandLogo } from '../components/BrandLogo';
import { DualWhatsAppButtons } from '../components/DualWhatsAppButtons';
import { LiveHeritageClock } from '../components/LiveHeritageClock';
import {
  BlurFadeText,
  FadeUpSection,
  LUXURY_EASE,
  MagneticButton,
  MaskRevealHeading,
  ParallaxImage,
  SplitWordReveal,
  StaggerGrid,
  StaggerItem,
} from '../components/MotionPrimitives';
import { SalawatReminder } from '../components/SalawatReminder';
import { ServiceAssistant } from '../components/ServiceAssistant';
import { SmartImage } from '../components/SmartImage';
import type {
  BookingPrefill,
  Destination,
  FaqItem,
  HajjUmrahProgram,
  Language,
  ServiceBookingType,
  ServiceCategoryKey,
  SiteSettings,
  TravelOffer,
  TravelService,
} from '../types';

interface HomePageProps {
  lang: Language;
  settings: SiteSettings;
  services: TravelService[];
  programs: HajjUmrahProgram[];
  offers: TravelOffer[];
  destinations: Destination[];
  faqs?: FaqItem[];
  onNavigate: (path: string) => void;
  onBookWithPrefill: (prefill: BookingPrefill) => void;
  onShareOffer: (offer: TravelOffer) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  lang,
  settings,
  services,
  programs,
  offers,
  destinations,
  faqs,
  onNavigate,
  onBookWithPrefill,
  onShareOffer,
}) => {
  const t = TRANSLATIONS[lang];
  const activeFaqs = faqs && faqs.length > 0 ? faqs : FAQ_ITEMS;
  const prefersReduced = useReducedMotion();
  const ArrowDir = lang === 'ar' ? ArrowLeft : ArrowRight;

  // Quick smart inquiry bar state
  const [quickService, setQuickService] = useState<ServiceBookingType>('flight');
  const [quickOrigin, setQuickOrigin] = useState('');
  const [quickDest, setQuickDest] = useState('');
  const [quickDate, setQuickDate] = useState('');
  const [quickAdults, setQuickAdults] = useState(1);

  const [offerFilter, setOfferFilter] = useState<'all' | 'travel' | 'hotel' | 'package' | 'seasonal'>('all');
  const [sanctuarySlide, setSanctuarySlide] = useState(0);

  useEffect(() => {
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setSanctuarySlide((prev) => (prev === 0 ? 1 : 0));
    }, 6500);
    return () => window.clearInterval(timer);
  }, [prefersReduced]);

  const servicesByDivision = useMemo(() => {
    const map: Record<ServiceCategoryKey, TravelService[]> = {
      'hajj-umrah-visas': [],
      'flight-tickets': [],
      'international-transport': [],
      'special-approvals': [],
    };
    const officialSlugs = new Set(DEFAULT_SERVICES.map((d) => d.slug));
    for (const svc of services) {
      if (officialSlugs.has(svc.slug) || svc.category) {
        map[inferCategoryForService(svc)].push(svc);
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
  }, [services]);

  const filteredOffers = offers.filter((o) => (offerFilter === 'all' ? true : o.category === offerFilter));

  const rawTitle = lang === 'ar' ? settings.heroTitleAr : settings.heroTitleEn;
  const rawSubtitle = lang === 'ar' ? settings.heroSubtitleAr : settings.heroSubtitleEn;
  const legacyTitles = new Set(['رحلتك تبدأ من هنا', 'Your Journey Begins Here']);
  const legacySubtitles = new Set([
    'نفتح لك أبواب السفر، ونرافقك في رحلتك بخدمات متكاملة للحج والعمرة والطيران والتأشيرات والنقل الدولي',
    'We open the doors of travel and accompany your journey with integrated services for Hajj, Umrah, aviation, visas, and international transport.',
  ]);

  const heroTitle =
    !rawTitle || legacyTitles.has(rawTitle.trim())
      ? lang === 'ar'
        ? 'أهلاً وسهلاً بك في المسار'
        : 'Welcome to Al Masar'
      : rawTitle;

  const heroSubtitle =
    !rawSubtitle || legacySubtitles.has(rawSubtitle.trim())
      ? lang === 'ar'
        ? 'نسعد بخدمتك، ونرافقك في رحلتك نحو تجربة سفر أكثر سهولة وراحة'
        : 'We are delighted to serve you and accompany your journey toward a smoother, more comfortable travel experience.'
      : rawSubtitle;

  const heroMediaUrl = settings.heroImageUrl || GENERATED_IMAGES.internationalAirportHub;
  const isHeroVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(heroMediaUrl);

  const sanctuarySlides = [
    {
      src: GENERATED_IMAGES.heroMakkah,
      title: lang === 'ar' ? 'المسجد الحرام — مكة المكرمة' : 'Masjid al-Haram — Makkah',
    },
    {
      src: GENERATED_IMAGES.madinahNabawi,
      title: lang === 'ar' ? 'المسجد النبوي الشريف — المدينة المنورة' : 'Al-Masjid an-Nabawi — Madinah',
    },
  ];

  const handleQuickBooking = (e: React.FormEvent) => {
    e.preventDefault();
    onBookWithPrefill({
      serviceType: quickService,
      originCountry: quickOrigin,
      destination: quickDest,
      travelDate: quickDate,
      adultsCount: quickAdults,
    });
  };

  const div1 = SERVICE_CATEGORIES[0]; // Hajj, Umrah & Visas
  const div2 = SERVICE_CATEGORIES[1]; // Flight Tickets
  const div3 = SERVICE_CATEGORIES[2]; // International Transport
  const div4 = SERVICE_CATEGORIES[3]; // Security Clearances & Special Services

  return (
    <div>
      {/* 1. CENTERED CINEMATIC HERO WITH TRANSPARENT OFFICIAL LOGO, LIVE CLOCK & SILENT SALAWAT REMINDER */}
      <section className="relative min-h-[calc(100svh-1rem)] lg:min-h-[820px] flex items-center justify-center bg-[#050505] text-white overflow-hidden pt-24 pb-20 sm:pt-28 sm:pb-24">
        <div className="absolute inset-0">
          {isHeroVideo ? (
            <video
              src={heroMediaUrl}
              poster={GENERATED_IMAGES.internationalAirportHub}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover opacity-65"
            />
          ) : (
            <div className="w-full h-full animate-ken-burns">
              <SmartImage
                src={heroMediaUrl}
                alt={heroTitle}
                className="w-full h-full object-cover opacity-60"
                fallbackTitle={t.brandFull}
              />
            </div>
          )}

          {/* Balanced Deep Obsidian gradient vignette & centered warm gold radial backlight */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/85 via-[#050505]/65 to-[#050505]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(201,152,45,0.18),transparent_58%)]" />
        </div>

        {/* Fine centered architectural gold border frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 sm:inset-x-10 top-22 bottom-12 border border-[#C9982D]/15 rounded-3xl hidden lg:block"
        />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex flex-col items-center text-center">
          {/* 1. Centered Transparent Official Logo (Zero White Box + Ambient Gold Glow) */}
          <BrandLogo size="2xl" surface="dark" reveal shimmer glow alt={t.brandFull} />

          {/* 2. Company Name Directly Below Logo */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16, ease: LUXURY_EASE }}
            className="mt-2.5 flex flex-col items-center space-y-1"
          >
            <div className="flex items-center gap-3">
              <span className="h-[1px] w-7 sm:w-10 bg-[#C9982D]/65" aria-hidden="true" />
              <span dir="ltr" className="text-xs sm:text-sm font-bold tracking-[0.26em] text-[#E0B85A]">
                AL MASAR
              </span>
              <span className="h-[1px] w-7 sm:w-10 bg-[#C9982D]/65" aria-hidden="true" />
            </div>
            <p className="font-display text-base sm:text-xl font-bold text-white/95">
              {lang === 'ar' ? settings.companyNameAr : settings.companyNameEn}
            </p>
          </motion.div>

          {/* 3. Elegant Welcome Headline & 4. Intro Copy */}
          <div className="mt-4 sm:mt-5 space-y-2.5 max-w-2xl mx-auto">
            <MaskRevealHeading
              as="h1"
              immediate
              delay={0.25}
              className="font-display text-3xl sm:text-5xl lg:text-[54px] font-bold leading-[1.18] text-white [text-wrap:balance]"
            >
              {heroTitle}
            </MaskRevealHeading>

            <BlurFadeText
              immediate
              delay={0.34}
              className="text-sm sm:text-lg text-neutral-200 leading-relaxed max-w-xl mx-auto"
            >
              <p>{heroSubtitle}</p>
            </BlurFadeText>
          </div>

          {/* 5. Live Digital Clock, Weekday, Gregorian & Umm al-Qura Hijri Date */}
          <div className="mt-5 w-full flex justify-center">
            <LiveHeritageClock
              lang={lang}
              timezone={settings.timezone}
              clockFormat={settings.clockFormat}
              centered
            />
          </div>

          {/* 6. Silent Visual Salawat Reminder (Text-Only, Gold, Dismissible) */}
          <div className="mt-3.5 flex justify-center">
            <SalawatReminder lang={lang} />
          </div>

          {/* 7. Discover Services & Request Service CTAs */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.56, ease: LUXURY_EASE }}
            className="mt-5 sm:mt-6 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4"
          >
            <button
              type="button"
              onClick={() => onNavigate('/services')}
              className="px-7 py-3.5 sm:py-4 bg-white/[0.08] hover:bg-white/[0.16] backdrop-blur-md border border-[#C9982D]/55 hover:border-[#EDD5A4] text-white text-sm sm:text-base font-semibold rounded-xl transition-all duration-300 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              {t.hero.discoverServices}
            </button>

            <MagneticButton
              onClick={() => onNavigate('/booking')}
              className="group inline-flex items-center gap-2.5 px-8 py-3.5 sm:py-4 bg-[#C9982D] hover:bg-[#DFB553] border border-[#EDD5A4]/70 text-[#050505] text-sm sm:text-base font-bold rounded-xl shadow-[0_14px_34px_-10px_rgba(201,152,45,0.5)] transition-all duration-300 whitespace-nowrap shrink-0"
            >
              <span>{t.hero.bookNow}</span>
              <ArrowDir className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-[-3px] rtl:group-hover:translate-x-[-3px] ltr:group-hover:translate-x-[3px]" />
            </MagneticButton>
          </motion.div>
        </div>
      </section>

      {/* QUICK SMART INQUIRY STRIP */}
      <section className="relative z-20 -mt-10 sm:-mt-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeUpSection>
          <form
            onSubmit={handleQuickBooking}
            className="bg-white/95 backdrop-blur-xl rounded-2xl border border-neutral-200/90 shadow-[0_24px_50px_-15px_rgba(0,0,0,0.14)] p-5 sm:p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#050505]">
                {t.hero.quickBookingTitle}
              </h2>
              <span className="text-xs text-neutral-500 hidden sm:inline">
                {lang === 'ar'
                  ? 'الحج والعمرة · التأشيرات · تذاكر الطيران · النقل الدولي · الموافقات الخاصة'
                  : 'Hajj & Umrah · Visas · Flights · Coach Transport · Clearances'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  {t.hero.serviceLabel}
                </label>
                <select
                  value={quickService}
                  onChange={(e) => setQuickService(e.target.value as ServiceBookingType)}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] bg-white focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                >
                  {PRIMARY_BOOKING_TYPES.map((key) => (
                    <option key={key} value={key}>
                      {lang === 'ar' ? SERVICE_TYPE_LABELS[key].ar : SERVICE_TYPE_LABELS[key].en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  {t.hero.originLabel}
                </label>
                <input
                  type="text"
                  value={quickOrigin}
                  onChange={(e) => setQuickOrigin(e.target.value)}
                  placeholder={t.booking.originPlaceholder}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  {t.hero.destinationLabel}
                </label>
                <input
                  type="text"
                  value={quickDest}
                  onChange={(e) => setQuickDest(e.target.value)}
                  placeholder={t.booking.destinationPlaceholder}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  {t.hero.dateLabel}
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={quickDate}
                  onChange={(e) => setQuickDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  {t.hero.travelersLabel}
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={quickAdults}
                  onChange={(e) => setQuickAdults(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 text-sm text-[#050505] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-[#050505] border border-[#C9982D]/85 hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-sm font-bold rounded-lg transition-all active:scale-[0.98] shadow-sm whitespace-nowrap"
                >
                  {t.hero.proceedBooking}
                </button>
              </div>
            </div>
          </form>
        </FadeUpSection>
      </section>

      {/* QUICK SERVICES HUB & SMART SERVICE ASSISTANT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 space-y-10">
        <FadeUpSection className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#050505]">
                {t.sections.quickHubTitle}
              </h2>
              <p className="text-sm text-neutral-600 mt-1">{t.sections.quickHubSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/track-order')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FAF5E8] border border-[#C9982D]/45 hover:border-[#C9982D] text-xs sm:text-sm font-bold text-[#050505] self-start shrink-0 transition-colors"
            >
              <Search className="w-4 h-4 text-[#A37C28]" />
              <span>{t.nav.trackOrder}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              {
                key: 'hajj_umrah',
                labelAr: 'الحج والعمرة',
                labelEn: 'Hajj & Umrah',
                icon: Compass,
                prefill: {
                  serviceType: 'umrah' as ServiceBookingType,
                  relatedItemTitle: lang === 'ar' ? 'تأشيرات وبرامج الحج والعمرة' : 'Hajj & Umrah Programs',
                },
              },
              {
                key: 'flights',
                labelAr: 'تذاكر الطيران',
                labelEn: 'Flight Tickets',
                icon: Plane,
                prefill: {
                  serviceType: 'flight' as ServiceBookingType,
                  relatedItemTitle: lang === 'ar' ? 'مبيعات وتذاكر الطيران' : 'Flight Tickets',
                },
              },
              {
                key: 'work_visa',
                labelAr: 'التأشيرات',
                labelEn: 'Work Visas',
                icon: Stamp,
                prefill: {
                  serviceType: 'visa' as ServiceBookingType,
                  relatedItemTitle: lang === 'ar' ? 'تأشيرات العمل' : 'Work Visas',
                },
              },
              {
                key: 'family_visit',
                labelAr: 'الزيارات العائلية',
                labelEn: 'Family Visits',
                icon: Users,
                prefill: {
                  serviceType: 'visa' as ServiceBookingType,
                  relatedItemTitle: lang === 'ar' ? 'تأشيرات الزيارات العائلية' : 'Family Visit Visas',
                },
              },
              {
                key: 'transport',
                labelAr: 'النقل الدولي',
                labelEn: 'International Bus',
                icon: Bus,
                prefill: {
                  serviceType: 'transport' as ServiceBookingType,
                  relatedItemTitle: lang === 'ar' ? 'حجز باصات النقل الدولية' : 'International Coach Bus',
                },
              },
              {
                key: 'clearances',
                labelAr: 'الموافقات الأمنية',
                labelEn: 'Clearances',
                icon: FileCheck2,
                prefill: {
                  serviceType: 'security_approval' as ServiceBookingType,
                  relatedItemTitle:
                    lang === 'ar'
                      ? 'الموافقات الأمنية لمصر والأردن'
                      : 'Egypt & Jordan Security Clearances',
                },
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onBookWithPrefill(item.prefill)}
                  className="group p-4 rounded-2xl bg-white border border-neutral-200 hover:border-[#C9982D] text-start flex flex-col justify-between gap-3 transition-all duration-200 hover:shadow-[0_12px_28px_-14px_rgba(201,152,45,0.35)]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#050505] border border-[#C9982D]/40 text-[#E0B85A] group-hover:bg-[#C9982D] group-hover:text-[#050505] flex items-center justify-center transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#050505] group-hover:text-[#A37C28] transition-colors">
                      {lang === 'ar' ? item.labelAr : item.labelEn}
                    </span>
                    <ArrowDir className="w-3.5 h-3.5 text-neutral-400 group-hover:text-[#C9982D] shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        </FadeUpSection>

        <ServiceAssistant
          lang={lang}
          onBookWithPrefill={onBookWithPrefill}
          onNavigate={onNavigate}
        />
      </section>

      {/* 2. FOUR INDEPENDENT SERVICE DIVISIONS (ARCHITECTURAL VARIETY, ZERO FLAT REPETITION) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <SplitWordReveal
              text={t.sections.servicesTitle}
              as="h2"
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#050505] [text-wrap:balance]"
            />
            <BlurFadeText className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              <p>{t.sections.servicesSubtitle}</p>
            </BlurFadeText>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/services')}
            className="group inline-flex items-center gap-2 text-sm font-bold text-[#050505] hover:text-[#A37C28] transition-colors shrink-0"
          >
            <span>{t.hero.discoverServices}</span>
            <ArrowDir className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-[-4px] rtl:group-hover:translate-x-[-4px] ltr:group-hover:translate-x-[4px]" />
          </button>
        </div>

        {/* DIVISION 01: HAJJ, UMRAH & VISAS — Split Editorial Feature + 3 Service Cards */}
        <FadeUpSection className="bg-white border border-neutral-200 rounded-3xl overflow-hidden shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 relative min-h-[280px] bg-[#050505] overflow-hidden">
              <SmartImage
                src={div1.imageUrl}
                alt={lang === 'ar' ? div1.titleAr : div1.titleEn}
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/95 via-[#050505]/45 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7 text-white space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#E0B85A]">
                  <Compass className="w-4 h-4" />
                  <span>01 — {lang === 'ar' ? div1.subtitleAr : div1.subtitleEn}</span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold">
                  {lang === 'ar' ? div1.titleAr : div1.titleEn}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
                  {lang === 'ar' ? div1.descriptionAr : div1.descriptionEn}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(`/services/category/${div1.key}`)}
                  className="inline-flex items-center gap-2 pt-1 text-xs sm:text-sm font-bold text-[#EDD5A4] hover:text-white transition-colors"
                >
                  <span>{t.sections.exploreDivision}</span>
                  <ArrowDir className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 grid grid-cols-1 gap-4 bg-white divide-y divide-neutral-100">
              {servicesByDivision[div1.key].map((svc) => {
                const title = lang === 'ar' ? svc.titleAr : svc.titleEn;
                return (
                  <div
                    key={svc.id}
                    className="pt-4 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                  >
                    <div
                      onClick={() => onNavigate(`/services/${svc.slug}`)}
                      className="cursor-pointer flex items-center gap-4 min-w-0"
                    >
                      <div className="w-20 h-16 rounded-xl overflow-hidden bg-neutral-100 shrink-0 border border-neutral-200">
                        <SmartImage
                          src={svc.imageUrl}
                          alt={title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-display text-base sm:text-lg font-bold text-[#050505] group-hover:text-[#A37C28] transition-colors">
                          {title}
                        </h4>
                        <p className="text-xs sm:text-sm text-neutral-600 line-clamp-2">
                          {lang === 'ar' ? svc.shortDescAr : svc.shortDescEn}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onBookWithPrefill({ serviceType: svc.bookingType, relatedItemTitle: title })
                        }
                        className="px-4 py-2 bg-[#050505] border border-[#C9982D]/85 hover:bg-[#141414] text-[#EDD5A4] hover:text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
                      >
                        {t.sections.requestService}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/services/${svc.slug}`)}
                        className="p-2 border border-neutral-200 hover:border-[#C9982D] rounded-lg text-[#050505] transition-colors"
                        aria-label={title}
                      >
                        <ArrowDir className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </FadeUpSection>

        {/* DIVISION 02: FLIGHT TICKETS — Obsidian Aviation Showcase */}
        <FadeUpSection className="relative bg-[#050505] text-white border border-[#C9982D]/30 rounded-3xl p-6 sm:p-10 overflow-hidden space-y-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-1/4 w-96 h-96 rounded-full bg-[#C9982D]/10 blur-3xl"
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#E0B85A]">
                <Plane className="w-4 h-4" />
                <span>02 — {lang === 'ar' ? div2.subtitleAr : div2.subtitleEn}</span>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold">
                {lang === 'ar' ? div2.titleAr : div2.titleEn}
              </h3>
              <p className="text-sm text-neutral-300 leading-relaxed">
                {lang === 'ar' ? div2.descriptionAr : div2.descriptionEn}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(`/services/category/${div2.key}`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 border border-[#C9982D]/60 hover:bg-[#C9982D] text-[#EDD5A4] hover:text-[#050505] text-xs sm:text-sm font-bold rounded-xl transition-colors shrink-0 self-start"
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
                      <h4
                        onClick={() => onNavigate(`/services/${svc.slug}`)}
                        className="cursor-pointer font-display text-lg sm:text-xl font-bold text-white group-hover:text-[#EDD5A4] mb-2 transition-colors"
                      >
                        {title}
                      </h4>
                      <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                        {lang === 'ar' ? svc.shortDescAr : svc.shortDescEn}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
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

        {/* DIVISIONS 03 & 04: INTERNATIONAL TRANSPORT & SPECIAL SECURITY CLEARANCES */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* DIVISION 03: INTERNATIONAL TRANSPORT */}
          <FadeUpSection className="lg:col-span-6 bg-white border border-neutral-200 hover:border-[#C9982D]/70 rounded-3xl overflow-hidden flex flex-col justify-between transition-colors shadow-sm">
            {servicesByDivision[div3.key].slice(0, 1).map((svc) => {
              const title = lang === 'ar' ? svc.titleAr : svc.titleEn;
              return (
                <div key={svc.id} className="flex flex-col h-full justify-between">
                  <div>
                    <div
                      onClick={() => onNavigate(`/services/${svc.slug}`)}
                      className="cursor-pointer relative h-60 overflow-hidden bg-neutral-100 group"
                    >
                      <SmartImage
                        src={svc.imageUrl}
                        alt={title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/85 via-transparent to-transparent" />
                      <div className="absolute bottom-4 inset-x-6 flex items-center justify-between text-white">
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#EDD5A4]">
                          <Bus className="w-4 h-4 text-[#C9982D]" />
                          <span>03 — {lang === 'ar' ? div3.titleAr : div3.titleEn}</span>
                        </span>
                      </div>
                    </div>
                    <div className="p-6 sm:p-7 space-y-2.5">
                      <h3
                        onClick={() => onNavigate(`/services/${svc.slug}`)}
                        className="cursor-pointer font-display text-xl sm:text-2xl font-bold text-[#050505] hover:text-[#A37C28] transition-colors"
                      >
                        {title}
                      </h3>
                      <p className="text-sm text-neutral-600 leading-relaxed">
                        {lang === 'ar' ? svc.shortDescAr : svc.shortDescEn}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 sm:px-7 pb-6 sm:pb-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onBookWithPrefill({ serviceType: 'transport', relatedItemTitle: title })
                      }
                      className="px-5 py-2.5 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:text-white text-xs font-bold rounded-xl transition-colors"
                    >
                      {t.sections.requestService}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/services/category/${div3.key}`)}
                      className="px-4 py-2.5 border border-neutral-300 hover:border-[#C9982D] text-xs font-semibold text-[#050505] rounded-xl transition-colors"
                    >
                      {t.sections.exploreDivision}
                    </button>
                  </div>
                </div>
              );
            })}
          </FadeUpSection>

          {/* DIVISION 04: SECURITY CLEARANCES (EGYPT & JORDAN) */}
          <FadeUpSection className="lg:col-span-6 bg-[#FAF8F3] border border-[#C9982D]/45 rounded-3xl overflow-hidden flex flex-col justify-between shadow-sm">
            {servicesByDivision[div4.key].slice(0, 1).map((svc) => {
              const title = lang === 'ar' ? svc.titleAr : svc.titleEn;
              return (
                <div key={svc.id} className="flex flex-col h-full justify-between">
                  <div>
                    <div
                      onClick={() => onNavigate(`/services/${svc.slug}`)}
                      className="cursor-pointer relative h-60 overflow-hidden bg-neutral-900 group"
                    >
                      <SmartImage
                        src={svc.imageUrl}
                        alt={title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/90 via-[#050505]/25 to-transparent" />
                      <div className="absolute bottom-4 inset-x-6 flex items-center justify-between text-white">
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#EDD5A4]">
                          <FileCheck2 className="w-4 h-4 text-[#C9982D]" />
                          <span>04 — {lang === 'ar' ? div4.titleAr : div4.titleEn}</span>
                        </span>
                      </div>
                    </div>
                    <div className="p-6 sm:p-7 space-y-2.5">
                      <h3
                        onClick={() => onNavigate(`/services/${svc.slug}`)}
                        className="cursor-pointer font-display text-xl sm:text-2xl font-bold text-[#050505] hover:text-[#A37C28] transition-colors"
                      >
                        {title}
                      </h3>
                      <p className="text-sm text-neutral-700 leading-relaxed">
                        {lang === 'ar' ? svc.shortDescAr : svc.shortDescEn}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 sm:px-7 pb-6 sm:pb-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onBookWithPrefill({
                          serviceType: 'security_approval',
                          relatedItemTitle: title,
                        })
                      }
                      className="px-5 py-2.5 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:text-white text-xs font-bold rounded-xl transition-colors"
                    >
                      {t.sections.requestService}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/services/category/${div4.key}`)}
                      className="px-4 py-2.5 border border-[#C9982D]/60 bg-white hover:border-[#050505] text-xs font-semibold text-[#050505] rounded-xl transition-colors"
                    >
                      {t.sections.exploreDivision}
                    </button>
                  </div>
                </div>
              );
            })}
          </FadeUpSection>
        </div>
      </section>

      {/* 3. HARAMAIN SANCTUARY SHOWCASE */}
      <section className="relative bg-[#050505] text-white py-16 sm:py-20 overflow-hidden">
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#C9982D]/45 to-transparent absolute top-0 inset-x-0" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-1/4 w-[520px] h-[520px] rounded-full bg-[#C9982D]/[0.08] blur-3xl"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch mb-16">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <FadeUpSection>
                <p className="text-xs font-semibold tracking-wide text-[#E0B85A] mb-2">
                  {lang === 'ar' ? 'رحاب الحرمين الشريفين' : 'THE TWO HOLY MOSQUES'}
                </p>
                <MaskRevealHeading
                  as="h2"
                  className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight [text-wrap:balance]"
                >
                  {t.sections.hajjUmrahTitle}
                </MaskRevealHeading>
              </FadeUpSection>

              <BlurFadeText className="text-neutral-300 text-base sm:text-lg leading-relaxed">
                <p>{t.sections.hajjUmrahSubtitle}</p>
              </BlurFadeText>

              <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <StaggerItem>
                  <div className="p-5 rounded-2xl bg-[#0D0D0D] border border-[#C9982D]/25 h-full">
                    <Building2 className="w-5 h-5 text-[#C9982D] mb-2.5" />
                    <h3 className="font-display text-sm font-bold mb-1.5 text-white">
                      {t.hajjUmrah.accommodation}
                    </h3>
                    <p className="text-xs text-neutral-300 leading-relaxed">
                      {lang === 'ar'
                        ? 'فنادق مختارة وقريبة من ساحات الحرم المكي والمسجد النبوي'
                        : 'Curated hotels adjacent to Masjid al-Haram and Masjid an-Nabawi'}
                    </p>
                  </div>
                </StaggerItem>
                <StaggerItem>
                  <div className="p-5 rounded-2xl bg-[#0D0D0D] border border-[#C9982D]/25 h-full">
                    <ShieldCheck className="w-5 h-5 text-[#C9982D] mb-2.5" />
                    <h3 className="font-display text-sm font-bold mb-1.5 text-white">
                      {t.hajjUmrah.transport}
                    </h3>
                    <p className="text-xs text-neutral-300 leading-relaxed">
                      {lang === 'ar'
                        ? 'تنقلات منظمة ومريحة بين جدة ومكة والمدينة المنورة'
                        : 'Organized air-conditioned transfers between Jeddah, Makkah & Madinah'}
                    </p>
                  </div>
                </StaggerItem>
              </StaggerGrid>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <MagneticButton
                  onClick={() => onNavigate('/hajj-umrah')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:bg-[#C9982D] hover:text-[#050505] text-sm font-bold rounded-xl transition-all duration-300 shadow-[0_10px_28px_-10px_rgba(201,152,45,0.45)]"
                >
                  <span>{t.sections.viewAllPrograms}</span>
                  <ArrowDir className="w-4 h-4" />
                </MagneticButton>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-3">
              <div className="relative rounded-2xl overflow-hidden border border-[#C9982D]/30 min-h-[340px] sm:min-h-[400px] flex-1 bg-[#0B0B0B]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={sanctuarySlide}
                    initial={prefersReduced ? false : { opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.9, ease: LUXURY_EASE }}
                    className="absolute inset-0"
                  >
                    <SmartImage
                      src={sanctuarySlides[sanctuarySlide].src}
                      alt={sanctuarySlides[sanctuarySlide].title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-5 inset-x-6">
                      <p className="font-display text-sm sm:text-base font-bold text-white">
                        {sanctuarySlides[sanctuarySlide].title}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {sanctuarySlides.map((slide, idx) => (
                  <button
                    key={slide.title}
                    type="button"
                    onClick={() => setSanctuarySlide(idx)}
                    className={`px-4 py-2.5 rounded-xl border text-xs font-medium text-start transition-all ${
                      sanctuarySlide === idx
                        ? 'bg-[#121212] border-[#C9982D] text-[#EDD5A4]'
                        : 'bg-[#0A0A0A] border-white/10 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {slide.title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {programs.slice(0, 3).map((prog) => {
              const priceLabel = lang === 'ar' ? prog.priceLabelAr : prog.priceLabelEn;
              return (
                <StaggerItem key={prog.id}>
                  <article className="h-full bg-[#0D0D0D] border border-white/10 hover:border-[#C9982D]/70 rounded-2xl p-6 flex flex-col justify-between transition-colors duration-300">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#E0B85A] mb-2">
                        <span>
                          {prog.category === 'hajj'
                            ? lang === 'ar'
                              ? 'الحج'
                              : 'Hajj'
                            : lang === 'ar'
                              ? 'العمرة'
                              : 'Umrah'}
                        </span>
                        {prog.durationAr && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{lang === 'ar' ? prog.durationAr : prog.durationEn}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-xl font-bold text-white mb-2.5">
                        {lang === 'ar' ? prog.titleAr : prog.titleEn}
                      </h3>
                      <p className="text-sm text-neutral-300 leading-relaxed mb-5">
                        {lang === 'ar' ? prog.descriptionAr : prog.descriptionEn}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-white/10 space-y-4">
                      <div className="text-sm font-semibold text-[#EDD5A4]">
                        {priceLabel ? priceLabel : t.offers.priceUponRequest}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onBookWithPrefill({
                            serviceType: prog.category,
                            destination:
                              lang === 'ar' ? 'مكة المكرمة والمدينة المنورة' : 'Makkah & Madinah',
                            relatedItemTitle: lang === 'ar' ? prog.titleAr : prog.titleEn,
                          })
                        }
                        className="w-full py-3 bg-[#050505] border border-[#C9982D] hover:bg-[#C9982D] text-[#EDD5A4] hover:text-[#050505] text-sm font-bold rounded-xl transition-all duration-300 active:scale-[0.98]"
                      >
                        {t.hajjUmrah.requestProgram}
                      </button>
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* 4. WHY AL MASAR? — 5 APPROVED PILLARS (ZERO INVENTED METRICS OR STATS) */}
      <section className="bg-[#FAF8F3] border-b border-neutral-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-28">
              <div className="inline-flex items-center gap-3">
                <span className="h-[1px] w-8 bg-[#C9982D]" />
                <span className="text-xs font-bold tracking-wide text-[#A37C28]">
                  {lang === 'ar' ? 'ركائز الجودة لدينا' : 'OUR PILLARS'}
                </span>
              </div>
              <MaskRevealHeading
                as="h2"
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#050505] leading-tight"
              >
                {t.sections.whyTitle}
              </MaskRevealHeading>
              <BlurFadeText className="text-base text-neutral-600 leading-relaxed">
                <p>{t.sections.whySubtitle}</p>
              </BlurFadeText>
              <div className="pt-2">
                <DualWhatsAppButtons lang={lang} settings={settings} compact />
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-neutral-200 border-y border-neutral-200">
              {t.whyAlMasar.items.map((item, idx) => (
                <FadeUpSection key={item.title} delay={idx * 0.06} className="py-6 sm:py-7">
                  <div className="flex items-start gap-5">
                    <span className="font-mono text-lg sm:text-xl font-bold text-[#C9982D] tabular-nums shrink-0 pt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#050505]">
                        {item.title}
                      </h3>
                      <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </FadeUpSection>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. KEY DESTINATIONS & ROUTES MOSAIC */}
      <section className="bg-neutral-100 border-b border-neutral-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl space-y-2.5">
              <SplitWordReveal
                text={t.sections.destinationsTitle}
                as="h2"
                className="font-display text-3xl sm:text-4xl font-bold text-[#050505]"
              />
              <BlurFadeText className="text-sm sm:text-base text-neutral-600">
                <p>{t.sections.destinationsSubtitle}</p>
              </BlurFadeText>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/destinations')}
              className="group inline-flex items-center gap-2 text-sm font-bold text-[#050505] hover:text-[#A37C28] transition-colors shrink-0"
            >
              <span>{t.nav.destinations}</span>
              <ArrowDir className="w-4 h-4 transition-transform group-hover:translate-x-[-4px] rtl:group-hover:translate-x-[-4px] ltr:group-hover:translate-x-[4px]" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {destinations.slice(0, 4).map((dest, idx) => {
              const spanClass = idx === 0 || idx === 3 ? 'md:col-span-7' : 'md:col-span-5';
              return (
                <FadeUpSection key={dest.id} delay={idx * 0.08} className={spanClass}>
                  <article className="group relative rounded-2xl overflow-hidden h-[340px] sm:h-[380px] bg-[#050505] border border-neutral-200/80 hover:border-[#C9982D]/70 transition-colors">
                    <SmartImage
                      src={dest.imageUrl}
                      alt={lang === 'ar' ? dest.nameAr : dest.nameEn}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/95 via-[#050505]/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-[#E0B85A]">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'ar' ? dest.countryAr : dest.countryEn}</span>
                      </div>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold">
                        {lang === 'ar' ? dest.nameAr : dest.nameEn}
                      </h3>
                      <p className="text-xs sm:text-sm text-neutral-200 line-clamp-2 max-w-xl leading-relaxed">
                        {lang === 'ar' ? dest.descriptionAr : dest.descriptionEn}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onBookWithPrefill({
                            serviceType:
                              dest.id === 'dest-makkah' || dest.id === 'dest-madinah'
                                ? 'umrah'
                                : dest.id === 'dest-egypt-jordan'
                                  ? 'security_approval'
                                  : 'flight',
                            destination: lang === 'ar' ? dest.nameAr : dest.nameEn,
                          })
                        }
                        className="pt-1 inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#EDD5A4] hover:text-white transition-colors"
                      >
                        <span>{t.common.planTrip}</span>
                        <ArrowDir className="w-4 h-4 transition-transform group-hover:translate-x-[-4px] rtl:group-hover:translate-x-[-4px] ltr:group-hover:translate-x-[4px]" />
                      </button>
                    </div>
                  </article>
                </FadeUpSection>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. TRAVEL OFFERS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-2.5">
            <SplitWordReveal
              text={t.sections.offersTitle}
              as="h2"
              className="font-display text-3xl sm:text-4xl font-bold text-[#050505]"
            />
            <BlurFadeText className="text-sm sm:text-base text-neutral-600">
              <p>{t.sections.offersSubtitle}</p>
            </BlurFadeText>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-xl self-start border border-neutral-200/70">
            {(
              [
                { key: 'all', label: t.offers.all },
                { key: 'travel', label: t.offers.travel },
                { key: 'package', label: t.offers.package },
                { key: 'seasonal', label: t.offers.seasonal },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setOfferFilter(tab.key)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  offerFilter === tab.key
                    ? 'bg-[#050505] text-[#EDD5A4] shadow-sm'
                    : 'text-neutral-600 hover:text-[#050505]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredOffers.map((offer) => {
            const priceLabel = lang === 'ar' ? offer.priceLabelAr : offer.priceLabelEn;
            return (
              <StaggerItem key={offer.id}>
                <article className="group h-full bg-white border border-neutral-200 hover:border-[#C9982D] rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.18)]">
                  <div className="aspect-[4/3] bg-neutral-100 overflow-hidden">
                    <SmartImage
                      src={offer.imageUrl}
                      alt={lang === 'ar' ? offer.titleAr : offer.titleEn}
                      fallbackTitle={lang === 'ar' ? offer.titleAr : offer.titleEn}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-neutral-500 mb-2">
                      <span>{lang === 'ar' ? offer.destinationAr : offer.destinationEn}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#050505] mb-2">
                      {lang === 'ar' ? offer.titleAr : offer.titleEn}
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed flex-1 mb-4">
                      {lang === 'ar' ? offer.descriptionAr : offer.descriptionEn}
                    </p>
                    <p className="text-xs font-bold text-[#A37C28] mb-4">
                      {priceLabel ? priceLabel : t.offers.priceUponRequest}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onBookWithPrefill({
                            serviceType:
                              offer.id === 'offer-international-bus'
                                ? 'transport'
                                : offer.id === 'offer-umrah-sanctuary'
                                  ? 'umrah'
                                  : 'flight',
                            destination: lang === 'ar' ? offer.destinationAr : offer.destinationEn,
                            relatedItemTitle: lang === 'ar' ? offer.titleAr : offer.titleEn,
                          })
                        }
                        className="flex-1 py-2.5 px-3 bg-[#050505] border border-[#C9982D]/80 hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-xs font-bold rounded-lg transition-all active:scale-[0.98] whitespace-nowrap"
                      >
                        {t.offers.requestOffer}
                      </button>
                      <button
                        type="button"
                        onClick={() => onShareOffer(offer)}
                        className="p-2.5 border border-neutral-200 hover:border-[#C9982D] hover:bg-neutral-50 text-neutral-700 rounded-lg transition-colors"
                        aria-label={t.offers.shareOffer}
                        title={t.offers.shareOffer}
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* 7. ABOUT EDITORIAL SPLIT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <ParallaxImage className="lg:col-span-6 rounded-2xl border border-neutral-200 min-h-[340px]">
            <SmartImage
              src={GENERATED_IMAGES.passportsVisasDesk}
              alt={lang === 'ar' ? settings.companyNameAr : settings.companyNameEn}
              className="w-full h-full object-cover"
            />
          </ParallaxImage>

          <FadeUpSection className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#A37C28]">{t.sections.aboutTitle}</p>
              <MaskRevealHeading
                as="h2"
                className="font-display text-3xl sm:text-4xl font-bold text-[#050505]"
              >
                {lang === 'ar' ? settings.companyNameAr : settings.companyNameEn}
              </MaskRevealHeading>
              <BlurFadeText className="text-base text-neutral-600 leading-relaxed">
                <p>{lang === 'ar' ? settings.aboutTextAr : settings.aboutTextEn}</p>
              </BlurFadeText>
            </div>

            <div className="divide-y divide-neutral-200 border-y border-neutral-200">
              <div className="py-4">
                <h3 className="font-display text-sm font-bold text-[#050505] mb-1">
                  {t.sections.visionTitle}
                </h3>
                <p className="text-sm text-neutral-600">
                  {lang === 'ar' ? settings.visionAr : settings.visionEn}
                </p>
              </div>
              <div className="py-4">
                <h3 className="font-display text-sm font-bold text-[#050505] mb-1">
                  {t.sections.missionTitle}
                </h3>
                <p className="text-sm text-neutral-600">
                  {lang === 'ar' ? settings.missionAr : settings.missionEn}
                </p>
              </div>
              <div className="py-4">
                <h3 className="font-display text-sm font-bold text-[#050505] mb-1">
                  {t.sections.valuesTitle}
                </h3>
                <p className="text-sm text-neutral-600">
                  {lang === 'ar' ? settings.valuesAr : settings.valuesEn}
                </p>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className="group inline-flex items-center gap-2 text-sm font-bold text-[#050505] hover:text-[#A37C28] transition-colors"
              >
                <span>{t.sections.discoverMore}</span>
                <ArrowDir className="w-4 h-4 transition-transform group-hover:translate-x-[-4px] rtl:group-hover:translate-x-[-4px] ltr:group-hover:translate-x-[4px]" />
              </button>
            </div>
          </FadeUpSection>
        </div>
      </section>

      {/* 8. TRUST WORKFLOW STEPS, DYNAMIC FAQ PREVIEW & OBSIDIAN DUAL-BRANCH CTA BAND */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20 space-y-14">
        <FadeUpSection className="bg-[#FAF8F3] border border-[#C9982D]/35 rounded-3xl p-6 sm:p-10 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#050505]">
                {t.sections.workflowTitle}
              </h2>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {t.sections.workflowSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/track-order')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:text-white text-xs sm:text-sm font-bold rounded-xl self-start shrink-0 transition-colors"
            >
              <Search className="w-4 h-4 text-[#C9982D]" />
              <span>{t.nav.trackOrder}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                num: '01',
                titleAr: 'اختيار الخدمة وتعبئة النموذج',
                titleEn: 'Select Service & Submit Details',
                descAr: 'حدّد الخدمة المطلوبة وأدخل بيانات المسافر والوجهة بدقة في خطوات بسيطة.',
                descEn: 'Choose your desired service and complete tailored traveler fields.',
              },
              {
                num: '02',
                titleAr: 'استلام الرقم المرجعي الفوري',
                titleEn: 'Receive Instant Reference Code',
                descAr: 'يُحفظ طلبك برقم مرجعي خاص لتأمين خصوصية المعاملة وسهولة متابعتها.',
                descEn: 'Your inquiry is registered with a unique private reference code.',
              },
              {
                num: '03',
                titleAr: 'المراجعة والتحقق من التوافر',
                titleEn: 'Advisor Review & Verification',
                descAr: 'يتحقق فريقنا من المواعيد والوثائق والتوافر الفعلي ويتواصل معك بالخيارات المؤكدة.',
                descEn: 'Our advisors verify live seats, requirements, and schedules directly.',
              },
              {
                num: '04',
                titleAr: 'متابعة الحالة حتى الإتمام',
                titleEn: 'Track Live Status to Completion',
                descAr: 'تابع مرحلة الطلب في أي وقت عبر صفحة «تتبع طلبك» أو عبر الواتساب الرسمي.',
                descEn: 'Follow progress anytime on Track Order or via official WhatsApp.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-2.5"
              >
                <span className="font-mono text-base font-bold text-[#C9982D] tabular-nums block">
                  {step.num}
                </span>
                <h3 className="font-display text-base font-bold text-[#050505]">
                  {lang === 'ar' ? step.titleAr : step.titleEn}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  {lang === 'ar' ? step.descAr : step.descEn}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-[#050505]">
                {t.sections.trackingOverviewTitle}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600">
                {t.sections.trackingOverviewDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/track-order')}
              className="px-5 py-2.5 border border-[#C9982D] text-[#050505] hover:bg-[#FAF5E8] text-xs font-bold rounded-xl shrink-0 transition-colors"
            >
              {t.trackOrder.searchBtn}
            </button>
          </div>
        </FadeUpSection>

        <FadeUpSection className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#050505] mb-1">
                {t.sections.faqTitle}
              </h2>
              <p className="text-sm text-neutral-600">{t.sections.faqSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/faq')}
              className="text-sm font-bold text-[#050505] hover:text-[#A37C28] whitespace-nowrap"
            >
              {t.sections.viewAllFaq}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeFaqs.slice(0, 4).map((faq) => (
              <button
                key={faq.id}
                type="button"
                onClick={() => onNavigate('/faq')}
                className="text-start p-5 rounded-xl bg-neutral-50 hover:bg-[#FAF5E8]/60 border border-neutral-200/80 hover:border-[#C9982D]/50 transition-colors"
              >
                <h3 className="font-display text-base font-bold text-[#050505] mb-2">
                  {lang === 'ar' ? faq.questionAr : faq.questionEn}
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed line-clamp-3">
                  {lang === 'ar' ? faq.answerAr : faq.answerEn}
                </p>
              </button>
            ))}
          </div>
        </FadeUpSection>

        <FadeUpSection className="relative bg-[#050505] border border-[#C9982D]/30 text-white rounded-3xl p-8 sm:p-14 overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-10 w-80 h-80 rounded-full bg-[#C9982D]/15 blur-3xl"
          />
          <div className="relative z-10 max-w-2xl space-y-3">
            <MaskRevealHeading as="h2" className="font-display text-2xl sm:text-4xl font-bold">
              {t.sections.readyToTravelTitle}
            </MaskRevealHeading>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              {t.sections.readyToTravelDesc}
            </p>
          </div>
          <div className="relative z-10 flex flex-col items-start lg:items-end gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-3">
              <MagneticButton
                onClick={() => onNavigate('/booking')}
                className="px-7 py-3.5 bg-[#050505] border border-[#C9982D] hover:bg-[#C9982D] text-[#EDD5A4] hover:text-[#050505] text-sm font-bold rounded-xl transition-all duration-300 shadow-[0_10px_24px_-8px_rgba(201,152,45,0.45)] whitespace-nowrap"
              >
                {t.nav.bookNow}
              </MagneticButton>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="px-6 py-3.5 border border-white/25 hover:border-[#C9982D]/70 hover:bg-white/10 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
              >
                {t.nav.contact}
              </button>
            </div>
            <DualWhatsAppButtons lang={lang} settings={settings} surface="dark" compact />
          </div>
        </FadeUpSection>
      </section>
    </div>
  );
};
