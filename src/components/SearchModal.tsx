import React, { useMemo, useState } from 'react';
import { ArrowUpLeft, ArrowUpRight, Search, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LUXURY_EASE } from './MotionPrimitives';
import { FAQ_ITEMS, isOfferCurrentlyValid } from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  Destination,
  FaqItem,
  HajjUmrahProgram,
  Language,
  TravelOffer,
  TravelService,
} from '../types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  services: TravelService[];
  programs: HajjUmrahProgram[];
  offers: TravelOffer[];
  destinations: Destination[];
  faqs?: FaqItem[];
  onNavigate: (path: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  lang,
  services,
  programs,
  offers,
  destinations,
  faqs,
  onNavigate,
}) => {
  const [queryText, setQueryText] = useState('');
  const t = TRANSLATIONS[lang];
  const ArrowIcon = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;
  const prefersReduced = useReducedMotion();

  const faqList = faqs && faqs.length > 0 ? faqs : FAQ_ITEMS;

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return [];

    const matches: { id: string; group: string; title: string; subtitle: string; path: string }[] = [];

    services.forEach((s) => {
      const title = lang === 'ar' ? s.titleAr : s.titleEn;
      const desc = lang === 'ar' ? s.shortDescAr : s.shortDescEn;
      if (`${s.titleAr} ${s.titleEn} ${s.shortDescAr} ${s.shortDescEn}`.toLowerCase().includes(q)) {
        matches.push({
          id: `svc-${s.id}`,
          group: t.search.servicesGroup,
          title,
          subtitle: desc,
          path: `/services/${s.slug}`,
        });
      }
    });

    programs.forEach((p) => {
      const title = lang === 'ar' ? p.titleAr : p.titleEn;
      const desc = lang === 'ar' ? p.descriptionAr : p.descriptionEn;
      if (`${p.titleAr} ${p.titleEn} ${p.descriptionAr} ${p.descriptionEn}`.toLowerCase().includes(q)) {
        matches.push({
          id: `prog-${p.id}`,
          group: t.search.programsGroup,
          title,
          subtitle: desc,
          path: '/hajj-umrah',
        });
      }
    });

    offers.filter((o) => isOfferCurrentlyValid(o)).forEach((o) => {
      const title = lang === 'ar' ? o.titleAr : o.titleEn;
      const desc = lang === 'ar' ? o.descriptionAr : o.descriptionEn;
      if (
        `${o.titleAr} ${o.titleEn} ${o.descriptionAr} ${o.descriptionEn} ${o.destinationAr || ''} ${o.destinationEn || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        matches.push({
          id: `off-${o.id}`,
          group: t.search.offersGroup,
          title,
          subtitle: desc,
          path: '/offers',
        });
      }
    });

    destinations.forEach((d) => {
      const title = lang === 'ar' ? `${d.nameAr} — ${d.countryAr}` : `${d.nameEn} — ${d.countryEn}`;
      const desc = lang === 'ar' ? d.descriptionAr : d.descriptionEn;
      if (`${d.nameAr} ${d.nameEn} ${d.countryAr} ${d.countryEn} ${d.descriptionAr}`.toLowerCase().includes(q)) {
        matches.push({
          id: `dest-${d.id}`,
          group: t.search.destinationsGroup,
          title,
          subtitle: desc,
          path: '/destinations',
        });
      }
    });

    faqList.forEach((f) => {
      const title = lang === 'ar' ? f.questionAr : f.questionEn;
      const desc = lang === 'ar' ? f.answerAr : f.answerEn;
      if (`${f.questionAr} ${f.questionEn} ${f.answerAr} ${f.answerEn}`.toLowerCase().includes(q)) {
        matches.push({
          id: `faq-${f.id}`,
          group: t.search.faqGroup,
          title,
          subtitle: desc,
          path: '/faq',
        });
      }
    });

    return matches.slice(0, 14);
  }, [queryText, lang, services, programs, offers, destinations, faqList, t]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.22, ease: LUXURY_EASE }}
          className="fixed inset-0 z-50 bg-[#050505]/80 backdrop-blur-md flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={t.search.title}
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
            className="w-full max-w-2xl bg-white rounded-2xl border border-[#C9982D]/35 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-200">
              <Search className="w-5 h-5 text-[#A37C28] shrink-0" />
              <input
                type="search"
                autoFocus
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={t.search.placeholder}
                className="w-full text-sm sm:text-base text-[#050505] placeholder:text-neutral-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-neutral-400 hover:text-[#050505] rounded-lg transition-colors"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3">
              {!queryText.trim() ? (
                <div className="py-10 px-4 text-center text-sm text-neutral-500">
                  {t.search.placeholder}
                </div>
              ) : results.length === 0 ? (
                <div className="py-10 px-4 text-center text-sm text-neutral-500">
                  {t.search.noResults}
                </div>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {results.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(r.path);
                          onClose();
                        }}
                        className="w-full text-start px-3.5 py-3 rounded-xl hover:bg-neutral-50 flex items-center justify-between gap-4 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#A37C28] mb-0.5">{r.group}</p>
                          <p className="text-sm font-semibold text-[#050505] truncate">{r.title}</p>
                          <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">{r.subtitle}</p>
                        </div>
                        <ArrowIcon className="w-4 h-4 text-neutral-400 shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
