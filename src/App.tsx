import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  DEFAULT_AI_ASSISTANT_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
  FAQ_ITEMS,
  SERVICE_CATEGORIES,
} from './data/defaults';
import { TRANSLATIONS } from './i18n/translations';
import {
  fetchActiveDestinations,
  fetchActiveFaqs,
  fetchActiveOffers,
  fetchActivePrograms,
  fetchActiveServices,
  fetchAiAssistantSettings,
  fetchSiteSettings,
} from './services/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingActions } from './components/FloatingActions';
import { Footer } from './components/Footer';
import { PageTransitionWrapper } from './components/MotionPrimitives';
import { Navbar } from './components/Navbar';
import {
  OfflineIndicator,
  PWAInstallModal,
  PWAWelcomeBanner,
  StandaloneSplash,
} from './components/PWAInstallUI';
import { SearchModal } from './components/SearchModal';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { usePWAInstall } from './hooks/usePWAInstall';
import { AboutPage } from './pages/AboutPage';
import { AssistantPage } from './pages/AssistantPage';
import { BookingPage } from './pages/BookingPage';
import { ContactPage } from './pages/ContactPage';
import { DestinationsPage } from './pages/DestinationsPage';
import { HajjUmrahPage } from './pages/HajjUmrahPage';
import { HomePage } from './pages/HomePage';
import { OffersPage } from './pages/OffersPage';
import { ServicesPage } from './pages/ServicesPage';
import type {
  AiAssistantSettings,
  BookingPrefill,
  Destination,
  FaqItem,
  HajjUmrahProgram,
  Language,
  ServiceCategoryKey,
  SiteSettings,
  TravelOffer,
  TravelService,
} from './types';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const TrackOrderPage = lazy(() =>
  import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const FaqPage = lazy(() =>
  import('./pages/LegalAndFaqPages').then((m) => ({ default: m.FaqPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/LegalAndFaqPages').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/LegalAndFaqPages').then((m) => ({ default: m.TermsPage }))
);

function getInitialPath(): string {
  if (window.location.hash === '#admin') return '/admin';
  return window.location.pathname || '/';
}

const VALID_CATEGORIES = new Set<ServiceCategoryKey>(SERVICE_CATEGORIES.map((c) => c.key));

const RouteFallback: React.FC<{ lang: Language }> = ({ lang }) => (
  <div className="min-h-[50vh] flex items-center justify-center px-4">
    <div className="flex items-center gap-3 text-sm font-medium text-neutral-600">
      <span className="w-5 h-5 rounded-full border-2 border-[#C9982D] border-t-transparent animate-spin" />
      <span>{TRANSLATIONS[lang].common.loading}</span>
    </div>
  </div>
);

export default function App() {
  const [lang, setLang] = useState<Language>('ar');
  const [currentPath, setCurrentPath] = useState<string>(getInitialPath);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [services, setServices] = useState<TravelService[]>(DEFAULT_SERVICES);
  const [programs, setPrograms] = useState<HajjUmrahProgram[]>([]);
  const [offers, setOffers] = useState<TravelOffer[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>(FAQ_ITEMS);
  const [aiSettings, setAiSettings] = useState<AiAssistantSettings>(DEFAULT_AI_ASSISTANT_SETTINGS);

  const { canPromptNative, isInstalled, isOnline, platform, install } = usePWAInstall();
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [welcomeBannerDismissed, setWelcomeBannerDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('almasar_pwa_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [welcomeBannerReady, setWelcomeBannerReady] = useState(false);

  useEffect(() => {
    if (isInstalled || welcomeBannerDismissed) {
      setWelcomeBannerReady(false);
      return;
    }
    const timer = window.setTimeout(() => setWelcomeBannerReady(true), 3600);
    return () => window.clearTimeout(timer);
  }, [isInstalled, welcomeBannerDismissed]);

  const dismissWelcomeBanner = useCallback(() => {
    setWelcomeBannerDismissed(true);
    setWelcomeBannerReady(false);
    try {
      sessionStorage.setItem('almasar_pwa_banner_dismissed', '1');
    } catch {
      // Ignore storage failures
    }
  }, []);

  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const loadPublicCatalog = useCallback(async () => {
    try {
      const [cfg, svc, prog, off, dest, activeFaqs, aiCfg] = await Promise.all([
        fetchSiteSettings(),
        fetchActiveServices(),
        fetchActivePrograms(),
        fetchActiveOffers(),
        fetchActiveDestinations(),
        fetchActiveFaqs(),
        fetchAiAssistantSettings(),
      ]);
      if (cfg) {
        const isLegacyHeroTitle = cfg.heroTitleAr === 'نسجّل خطواتك إلى بيت الله وأجمل وجهات العالم';
        setSettings({
          ...DEFAULT_SITE_SETTINGS,
          ...cfg,
          heroTitleAr: isLegacyHeroTitle
            ? DEFAULT_SITE_SETTINGS.heroTitleAr
            : cfg.heroTitleAr || DEFAULT_SITE_SETTINGS.heroTitleAr,
          heroSubtitleAr: isLegacyHeroTitle
            ? DEFAULT_SITE_SETTINGS.heroSubtitleAr
            : cfg.heroSubtitleAr || DEFAULT_SITE_SETTINGS.heroSubtitleAr,
          phoneSaudi: cfg.phoneSaudi || DEFAULT_SITE_SETTINGS.phoneSaudi,
          whatsappSaudi: cfg.whatsappSaudi || DEFAULT_SITE_SETTINGS.whatsappSaudi,
          phoneYemen: cfg.phoneYemen || DEFAULT_SITE_SETTINGS.phoneYemen,
          whatsappYemen: cfg.whatsappYemen || DEFAULT_SITE_SETTINGS.whatsappYemen,
          timezone: cfg.timezone || DEFAULT_SITE_SETTINGS.timezone,
          clockFormat: cfg.clockFormat || DEFAULT_SITE_SETTINGS.clockFormat,
        });
      }
      setServices(svc.length > 0 ? svc : DEFAULT_SERVICES);
      setPrograms(prog);
      setOffers(off);
      setDestinations(dest);
      setFaqs(activeFaqs.length > 0 ? activeFaqs : FAQ_ITEMS);
      setAiSettings(aiCfg);
    } catch {
      // Keep structural services & FAQs on transient read error without injecting demo offers/programs
    }
  }, []);

  useEffect(() => {
    loadPublicCatalog();
  }, [loadPublicCatalog]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const onPopState = () => setCurrentPath(getInitialPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBookWithPrefill = useCallback(
    (prefill: BookingPrefill) => {
      setBookingPrefill(prefill);
      navigate('/booking');
    },
    [navigate]
  );

  const handleShareOffer = useCallback(
    async (offer: TravelOffer) => {
      const t = TRANSLATIONS[lang];
      const title = lang === 'ar' ? offer.titleAr : offer.titleEn;
      const text = lang === 'ar' ? offer.descriptionAr : offer.descriptionEn;
      const url = `${window.location.origin}/offers`;

      try {
        if (navigator.share) {
          await navigator.share({ title, text, url });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(`${title} — ${url}`);
          pushToast('success', t.offers.copiedToast);
        }
      } catch {
        // Cancelled
      }
    },
    [lang, pushToast]
  );

  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    return (
      <ErrorBoundary>
        <div dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <ToastContainer
            toasts={toasts}
            onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
          />
          <Suspense fallback={<RouteFallback lang={lang} />}>
            <AdminPage
              lang={lang}
              currentSettings={settings}
              onRefreshPublicCatalog={loadPublicCatalog}
              onNavigateHome={() => navigate('/')}
              onToast={pushToast}
            />
          </Suspense>
        </div>
      </ErrorBoundary>
    );
  }

  const renderPage = () => {
    if (currentPath === '/' || currentPath === '') {
      return (
        <HomePage
          lang={lang}
          settings={settings}
          services={services}
          programs={programs}
          offers={offers}
          destinations={destinations}
          faqs={faqs}
          onNavigate={navigate}
          onBookWithPrefill={handleBookWithPrefill}
          onShareOffer={handleShareOffer}
        />
      );
    }
    if (currentPath === '/about') {
      return <AboutPage lang={lang} settings={settings} onNavigate={navigate} />;
    }
    if (currentPath === '/services') {
      return (
        <ServicesPage
          lang={lang}
          services={services}
          offers={offers}
          settings={settings}
          onNavigate={navigate}
          onBookWithPrefill={handleBookWithPrefill}
          onSuccessToast={(msg) => pushToast('success', msg)}
          onErrorToast={(msg) => pushToast('error', msg)}
        />
      );
    }
    if (currentPath.startsWith('/services/category/')) {
      const rawKey = currentPath.replace('/services/category/', '').split('/')[0] as ServiceCategoryKey;
      const validKey = VALID_CATEGORIES.has(rawKey) ? rawKey : 'hajj-umrah-visas';
      return (
        <ServicesPage
          lang={lang}
          services={services}
          offers={offers}
          settings={settings}
          selectedCategoryKey={validKey}
          onNavigate={navigate}
          onBookWithPrefill={handleBookWithPrefill}
          onSuccessToast={(msg) => pushToast('success', msg)}
          onErrorToast={(msg) => pushToast('error', msg)}
        />
      );
    }
    if (currentPath.startsWith('/services/')) {
      const slug = currentPath.replace('/services/', '').split('/')[0];
      return (
        <ServicesPage
          lang={lang}
          services={services}
          offers={offers}
          settings={settings}
          selectedSlug={slug}
          onNavigate={navigate}
          onBookWithPrefill={handleBookWithPrefill}
          onSuccessToast={(msg) => pushToast('success', msg)}
          onErrorToast={(msg) => pushToast('error', msg)}
        />
      );
    }
    if (currentPath === '/hajj-umrah') {
      return (
        <HajjUmrahPage
          lang={lang}
          programs={programs}
          onBookWithPrefill={handleBookWithPrefill}
          onSuccessToast={(msg) => pushToast('success', msg)}
          onErrorToast={(msg) => pushToast('error', msg)}
        />
      );
    }
    if (currentPath === '/offers') {
      return (
        <OffersPage
          lang={lang}
          offers={offers}
          onBookWithPrefill={handleBookWithPrefill}
          onShareOffer={handleShareOffer}
        />
      );
    }
    if (currentPath === '/destinations') {
      return (
        <DestinationsPage
          lang={lang}
          destinations={destinations}
          onBookWithPrefill={handleBookWithPrefill}
        />
      );
    }
    if (currentPath === '/booking') {
      return (
        <BookingPage
          lang={lang}
          prefill={bookingPrefill}
          settings={settings}
          onSuccessToast={(msg) => pushToast('success', msg)}
          onErrorToast={(msg) => pushToast('error', msg)}
          onBackHome={() => navigate('/')}
          onTrackOrder={() => navigate('/track-order')}
        />
      );
    }
    if (currentPath === '/track-order') {
      return (
        <Suspense fallback={<RouteFallback lang={lang} />}>
          <TrackOrderPage lang={lang} settings={settings} onNavigate={navigate} />
        </Suspense>
      );
    }
    if (currentPath === '/contact') {
      return (
        <ContactPage
          lang={lang}
          settings={settings}
          onSuccessToast={(msg) => pushToast('success', msg)}
          onErrorToast={(msg) => pushToast('error', msg)}
        />
      );
    }
    if (currentPath === '/assistant' || currentPath.startsWith('/assistant/')) {
      return (
        <AssistantPage
          lang={lang}
          aiSettings={aiSettings}
          siteSettings={settings}
          onNavigate={navigate}
          onBookWithPrefill={handleBookWithPrefill}
          onToast={pushToast}
        />
      );
    }
    if (currentPath === '/faq') {
      return (
        <Suspense fallback={<RouteFallback lang={lang} />}>
          <FaqPage lang={lang} faqs={faqs} onNavigate={navigate} />
        </Suspense>
      );
    }
    if (currentPath === '/privacy') {
      return (
        <Suspense fallback={<RouteFallback lang={lang} />}>
          <PrivacyPage lang={lang} />
        </Suspense>
      );
    }
    if (currentPath === '/terms') {
      return (
        <Suspense fallback={<RouteFallback lang={lang} />}>
          <TermsPage lang={lang} />
        </Suspense>
      );
    }

    return (
      <HomePage
        lang={lang}
        settings={settings}
        services={services}
        programs={programs}
        offers={offers}
        destinations={destinations}
        faqs={faqs}
        onNavigate={navigate}
        onBookWithPrefill={handleBookWithPrefill}
        onShareOffer={handleShareOffer}
      />
    );
  };

  const isAssistantRoute =
    currentPath === '/assistant' || currentPath.startsWith('/assistant/');
  const showInstallBanner =
    welcomeBannerReady && !isInstalled && !welcomeBannerDismissed && !installModalOpen && !isAssistantRoute;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111111]">
        <StandaloneSplash isInstalled={isInstalled} lang={lang} />

        <Navbar
          lang={lang}
          currentPath={currentPath}
          onNavigate={navigate}
          onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
          onOpenSearch={() => setSearchOpen(true)}
          showInstallApp={!isInstalled}
          onOpenInstall={() => setInstallModalOpen(true)}
        />

        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
        />

        <main className="flex-1">
          <AnimatePresence mode="wait">
            <PageTransitionWrapper pageKey={currentPath}>{renderPage()}</PageTransitionWrapper>
          </AnimatePresence>
        </main>

        <Footer
          lang={lang}
          settings={settings}
          services={services}
          onNavigate={navigate}
          showInstallApp={!isInstalled}
          onOpenInstall={() => setInstallModalOpen(true)}
        />

        {!isAssistantRoute && (
          <FloatingActions
            lang={lang}
            settings={settings}
            onNavigate={navigate}
          />
        )}

        <PWAWelcomeBanner
          visible={showInstallBanner}
          lang={lang}
          canPromptNative={canPromptNative}
          onOpenInstallModal={() => {
            dismissWelcomeBanner();
            setInstallModalOpen(true);
          }}
          onTriggerNativeInstall={install}
          onDismiss={dismissWelcomeBanner}
        />

        <PWAInstallModal
          isOpen={installModalOpen}
          onClose={() => setInstallModalOpen(false)}
          lang={lang}
          canPromptNative={canPromptNative}
          isInstalled={isInstalled}
          platform={platform}
          onTriggerNativeInstall={install}
          onToast={pushToast}
        />

        <OfflineIndicator isOnline={isOnline} lang={lang} />

        <SearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          lang={lang}
          services={services}
          programs={programs}
          offers={offers}
          destinations={destinations}
          faqs={faqs}
          onNavigate={navigate}
        />
      </div>
    </ErrorBoundary>
  );
}
