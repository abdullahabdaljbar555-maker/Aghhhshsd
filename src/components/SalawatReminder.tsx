import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LUXURY_EASE } from './MotionPrimitives';
import type { Language } from '../types';

const DISMISS_STORAGE_KEY = 'almasar_salawat_dismissed';

interface SalawatReminderProps {
  lang: Language;
}

/**
 * Purely visual, silent, dismissible spiritual reminder ("لا تنسَ الصلاة على النبي ﷺ").
 * Strictly text-only with zero audio/playback.
 */
export const SalawatReminder: React.FC<SalawatReminderProps> = ({ lang }) => {
  const prefersReduced = useReducedMotion();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage availability errors
    }
  };

  return (
    <AnimatePresence>
      {!dismissed && (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.5, delay: 0.5, ease: LUXURY_EASE }}
          role="note"
          aria-label={lang === 'ar' ? 'تذكير بالصلاة على النبي ﷺ' : 'Blessings upon the Prophet reminder'}
          className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-[#0A0A0A]/85 backdrop-blur-md border border-[#C9982D]/35 shadow-[0_8px_24px_-12px_rgba(201,152,45,0.28)]"
        >
          <span className="h-[1px] w-4 bg-[#C9982D]/60 hidden sm:inline-block" aria-hidden="true" />
          <p className="font-display text-sm sm:text-base font-bold text-[#EDD5A4] tracking-wide">
            {lang === 'ar'
              ? 'لا تنسَ الصلاة على النبي ﷺ'
              : 'Remember to send blessings upon the Prophet ﷺ'}
          </p>
          <span className="h-[1px] w-4 bg-[#C9982D]/60 hidden sm:inline-block" aria-hidden="true" />
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={lang === 'ar' ? 'إغلاق التذكير' : 'Dismiss reminder'}
            title={lang === 'ar' ? 'إغلاق التذكير' : 'Dismiss reminder'}
            className="p-1.5 -me-1 rounded-lg text-neutral-400 hover:text-[#EDD5A4] hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
