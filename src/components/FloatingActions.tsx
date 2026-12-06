import React, { useEffect, useState } from 'react';
import { ArrowUp, MessageCircle, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { OFFICIAL_CONTACTS } from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { formatWhatsAppUrl } from './DualWhatsAppButtons';
import { LUXURY_EASE } from './MotionPrimitives';
import type { Language, SiteSettings } from '../types';

interface FloatingActionsProps {
  lang: Language;
  settings?: SiteSettings;
  onNavigate?: (path: string) => void;
}

export const FloatingActions: React.FC<FloatingActionsProps> = ({ lang, settings }) => {
  const [showTop, setShowTop] = useState(false);
  const [waMenuOpen, setWaMenuOpen] = useState(false);
  const t = TRANSLATIONS[lang];
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const saudiWa = settings?.whatsappSaudi?.trim() || OFFICIAL_CONTACTS.saudiWhatsapp;
  const yemenWa = settings?.whatsappYemen?.trim() || OFFICIAL_CONTACTS.yemenWhatsapp;

  return (
    <div
      className={`fixed bottom-5 ${lang === 'ar' ? 'left-5' : 'right-5'} z-30 flex flex-col ${
        lang === 'ar' ? 'items-start' : 'items-end'
      } gap-2.5`}
    >
      <AnimatePresence>
        {waMenuOpen && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.22, ease: LUXURY_EASE }}
            className="w-64 bg-[#050505] border border-[#C9982D]/60 text-white rounded-2xl p-4 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.85)] space-y-2.5 mb-1"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-bold text-[#EDD5A4]">
                {lang === 'ar' ? 'اختر فرع الواتساب المباشر' : 'Choose WhatsApp Branch'}
              </span>
              <button
                type="button"
                onClick={() => setWaMenuOpen(false)}
                className="text-neutral-400 hover:text-white p-0.5"
                aria-label={t.common.close}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <a
              href={formatWhatsAppUrl(
                saudiWa,
                lang === 'ar' ? 'السلام عليكم شركة المسار للسفريات' : 'Hello Al Masar Travel'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/[0.06] hover:bg-[#C9982D] text-white hover:text-[#050505] border border-white/10 transition-colors"
            >
              <span className="text-xs font-bold">
                {lang === 'ar' ? 'واتساب السعودية' : 'WhatsApp KSA'}
              </span>
              <span className="font-mono text-[11px] tabular-nums opacity-90" dir="ltr">
                {saudiWa}
              </span>
            </a>

            <a
              href={formatWhatsAppUrl(
                yemenWa,
                lang === 'ar' ? 'السلام عليكم شركة المسار للسفريات' : 'Hello Al Masar Travel'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/[0.06] hover:bg-[#C9982D] text-white hover:text-[#050505] border border-white/10 transition-colors"
            >
              <span className="text-xs font-bold">
                {lang === 'ar' ? 'واتساب اليمن' : 'WhatsApp Yemen'}
              </span>
              <span className="font-mono text-[11px] tabular-nums opacity-90" dir="ltr">
                {yemenWa}
              </span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col items-center gap-2.5">
        <AnimatePresence>
          {showTop && (
            <motion.button
              type="button"
              initial={prefersReduced ? false : { opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: 10, scale: 0.9 }}
              transition={{ duration: 0.22, ease: LUXURY_EASE }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="w-11 h-11 rounded-full bg-white/95 backdrop-blur-md text-[#050505] border border-neutral-300 hover:border-[#C9982D] shadow-lg hover:bg-neutral-50 flex items-center justify-center transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D]"
              aria-label={t.footer.backToTop}
              title={t.footer.backToTop}
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          whileHover={prefersReduced ? undefined : { scale: 1.06 }}
          whileTap={prefersReduced ? undefined : { scale: 0.95 }}
          onClick={() => setWaMenuOpen((prev) => !prev)}
          className="w-12 h-12 rounded-full bg-[#050505] hover:bg-[#141414] border border-[#C9982D] text-[#E0B85A] shadow-[0_10px_28px_-6px_rgba(0,0,0,0.65)] hover:shadow-[0_12px_30px_-6px_rgba(201,152,45,0.45)] flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D]"
          aria-label={t.common.whatsappHelp}
          aria-expanded={waMenuOpen}
          title={t.common.whatsappHelp}
        >
          {waMenuOpen ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        </motion.button>
      </div>
    </div>
  );
};
