import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BotMessageSquare, Download, Globe, Menu, Search, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';
import { LUXURY_EASE, MagneticButton } from './MotionPrimitives';
import type { Language } from '../types';

interface NavbarProps {
  lang: Language;
  currentPath: string;
  onNavigate: (path: string) => void;
  onToggleLang: () => void;
  onOpenSearch: () => void;
  showInstallApp?: boolean;
  onOpenInstall?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  currentPath,
  onNavigate,
  onToggleLang,
  onOpenSearch,
  showInstallApp = false,
  onOpenInstall,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const t = TRANSLATIONS[lang];

  const isHeroOverlay =
    currentPath === '/' ||
    currentPath === '/hajj-umrah' ||
    currentPath === '/about' ||
    currentPath.startsWith('/services/category/');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: Array<{ path: string; label: string; isAssistant?: boolean }> = [
    { path: '/', label: t.nav.home },
    { path: '/services', label: t.nav.services },
    { path: '/hajj-umrah', label: t.nav.hajjUmrah },
    { path: '/offers', label: t.nav.offers },
    { path: '/destinations', label: t.nav.destinations },
    { path: '/track-order', label: t.nav.trackOrder },
    { path: '/assistant', label: t.nav.assistant, isAssistant: true },
    { path: '/about', label: t.nav.about },
    { path: '/contact', label: t.nav.contact },
  ];

  const handleLinkClick = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const transparentTop = isHeroOverlay && !scrolled && !mobileOpen;

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 text-white ${
          transparentTop
            ? 'bg-gradient-to-b from-[#050505]/90 via-[#050505]/50 to-transparent border-b border-transparent'
            : 'bg-[#050505]/95 backdrop-blur-xl border-b border-[#C9982D]/25 shadow-[0_12px_34px_-12px_rgba(0,0,0,0.85)]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-[78px] flex items-center justify-between gap-3 sm:gap-5">
          {/* Transparent Official Al Masar Logo */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: LUXURY_EASE }}
            onClick={() => handleLinkClick('/')}
            className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D] rounded-lg py-1"
            aria-label={t.brandFull}
          >
            <BrandLogo size="sm" surface="dark" alt={t.brandFull} />
          </motion.button>

          {/* Desktop Single-line Nav Links */}
          <nav className="hidden xl:flex items-center gap-3.5 2xl:gap-5" aria-label="Main Navigation">
            {navItems.map((item) => {
              const active =
                item.path === '/'
                  ? currentPath === '/'
                  : currentPath === item.path || currentPath.startsWith(`${item.path}/`);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleLinkClick(item.path)}
                  className={`group relative py-1.5 inline-flex items-center gap-1.5 text-[13px] 2xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D] rounded ${
                    active
                      ? 'text-[#E0B85A] font-semibold'
                      : item.isAssistant
                        ? 'text-[#EDD5A4] hover:text-[#E0B85A]'
                        : 'text-neutral-200 hover:text-white'
                  }`}
                >
                  {item.isAssistant && (
                    <BotMessageSquare className="w-4 h-4 text-[#C9982D] shrink-0" />
                  )}
                  <span>{item.label}</span>
                  {active ? (
                    <motion.span
                      layoutId="navActiveUnderline"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-x-0 -bottom-0.5 h-[2px] bg-[#C9982D] rounded-full"
                    />
                  ) : (
                    <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#C9982D]/75 scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Mobile Assistant Shortcut, Search, Language Toggle, Luxury CTA */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleLinkClick('/assistant')}
              className={`xl:hidden inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D] ${
                currentPath === '/assistant'
                  ? 'bg-[#C9982D] border-[#C9982D] text-[#050505]'
                  : 'bg-[#0A0A0A] border-[#C9982D]/55 text-[#EDD5A4] hover:border-[#C9982D] hover:bg-white/10'
              }`}
              aria-label={t.nav.assistant}
            >
              <BotMessageSquare className={`w-3.5 h-3.5 shrink-0 ${currentPath === '/assistant' ? 'text-[#050505]' : 'text-[#C9982D]'}`} />
              <span>{lang === 'ar' ? 'المساعد الذكي' : 'Al Masar AI'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSearch}
              className="p-1.5 sm:p-2.5 text-neutral-200 hover:text-[#E0B85A] hover:bg-white/10 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D]"
              aria-label={t.search.title}
              title={t.search.title}
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:text-[#E0B85A] hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D]"
              aria-label="Switch Language"
            >
              <Globe className="w-3.5 h-3.5 text-[#C9982D]" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {showInstallApp && onOpenInstall && (
              <button
                type="button"
                onClick={onOpenInstall}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0A0A0A] border border-[#C9982D]/55 hover:border-[#C9982D] hover:bg-white/10 text-[#EDD5A4] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D]"
                title={lang === 'ar' ? 'تثبيت تطبيق المسار' : 'Install Al Masar App'}
              >
                <Download className="w-3.5 h-3.5 text-[#C9982D] shrink-0" />
                <span>{lang === 'ar' ? 'تثبيت التطبيق' : 'Install App'}</span>
              </button>
            )}

            <MagneticButton
              onClick={() => handleLinkClick('/booking')}
              className="hidden sm:inline-flex items-center px-4 py-2 bg-[#0A0A0A] border border-[#C9982D] text-[#EDD5A4] hover:bg-[#C9982D] hover:text-[#050505] text-xs sm:text-sm font-bold rounded-lg transition-all duration-300 shadow-[0_6px_18px_-6px_rgba(201,152,45,0.35)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {t.nav.bookNow}
            </MagneticButton>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="xl:hidden p-2 sm:p-2.5 text-neutral-200 hover:text-[#E0B85A] hover:bg-white/10 rounded-lg transition-colors"
              aria-label="Menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {!isHeroOverlay && <div className="h-16 sm:h-[78px]" />}

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 xl:hidden bg-[#050505]/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: lang === 'ar' ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? '100%' : '-100%' }}
              transition={{ duration: 0.34, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className={`fixed top-0 bottom-0 overflow-y-auto ${
                lang === 'ar' ? 'right-0 border-l' : 'left-0 border-r'
              } w-[84%] max-w-sm bg-[#050505] border-[#C9982D]/25 text-white p-6 flex flex-col justify-between shadow-2xl`}
            >
              <div>
                <div className="flex items-center justify-between pb-6 mb-6 border-b border-white/10">
                  <BrandLogo size="xs" surface="dark" alt={t.brandFull} />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="p-2 rounded-lg text-neutral-300 hover:text-[#E0B85A] hover:bg-white/10"
                    aria-label={t.common.close}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="space-y-1.5">
                  {navItems.map((item, idx) => {
                    const active =
                      item.path === '/'
                        ? currentPath === '/'
                        : currentPath === item.path || currentPath.startsWith(`${item.path}/`);
                    return (
                      <motion.button
                        key={item.path}
                        type="button"
                        initial={{ opacity: 0, x: lang === 'ar' ? 16 : -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 + idx * 0.03, duration: 0.3, ease: LUXURY_EASE }}
                        onClick={() => handleLinkClick(item.path)}
                        className={`w-full text-start px-4 py-3 min-h-[46px] rounded-xl text-base font-medium transition-colors flex items-center gap-2.5 ${
                          active
                            ? 'bg-white/[0.08] border border-[#C9982D]/40 text-[#E0B85A] font-semibold'
                            : item.isAssistant
                              ? 'bg-[#0F0F0F] border border-[#C9982D]/25 text-[#EDD5A4] hover:border-[#C9982D]'
                              : 'text-neutral-200 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        {item.isAssistant && (
                          <BotMessageSquare className="w-4 h-4 text-[#C9982D] shrink-0" />
                        )}
                        <span>{item.label}</span>
                      </motion.button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-6 border-t border-white/10 space-y-2.5">
                {showInstallApp && onOpenInstall && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenInstall();
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-[#C9982D]/45 text-[#EDD5A4] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4 text-[#C9982D]" />
                    <span>{lang === 'ar' ? 'تثبيت تطبيق المسار' : 'Install Al Masar App'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleLinkClick('/booking')}
                  className="w-full py-3.5 bg-[#0A0A0A] border border-[#C9982D] hover:bg-[#C9982D] hover:text-[#050505] text-[#EDD5A4] text-sm font-bold rounded-xl shadow-lg active:scale-[0.98] transition-all"
                >
                  {t.nav.bookNow}
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
