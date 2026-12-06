import React from 'react';
import { MessageCircle } from 'lucide-react';
import { OFFICIAL_CONTACTS } from '../data/defaults';
import type { Language, SiteSettings } from '../types';

interface DualWhatsAppButtonsProps {
  lang: Language;
  settings?: SiteSettings;
  contextTitle?: string;
  surface?: 'dark' | 'light';
  compact?: boolean;
  className?: string;
}

export function formatWhatsAppUrl(phoneRaw: string, prefillText?: string): string {
  const digits = phoneRaw.replace(/[^0-9]/g, '');
  const base = `https://wa.me/${digits}`;
  if (!prefillText) return base;
  return `${base}?text=${encodeURIComponent(prefillText)}`;
}

export const DualWhatsAppButtons: React.FC<DualWhatsAppButtonsProps> = ({
  lang,
  settings,
  contextTitle,
  surface = 'light',
  compact = false,
  className = '',
}) => {
  const saudiNumber = settings?.whatsappSaudi?.trim() || OFFICIAL_CONTACTS.saudiWhatsapp;
  const yemenNumber = settings?.whatsappYemen?.trim() || OFFICIAL_CONTACTS.yemenWhatsapp;

  const greeting = contextTitle
    ? lang === 'ar'
      ? `السلام عليكم شركة المسار للسفريات، أود الاستفسار وطلب خدمة: ${contextTitle}`
      : `Hello Al Masar Travel, I would like to inquire about: ${contextTitle}`
    : lang === 'ar'
      ? 'السلام عليكم شركة المسار للسفريات، أود الاستفسار عن خدماتكم'
      : 'Hello Al Masar Travel, I would like to inquire about your services';

  const saudiHref = formatWhatsAppUrl(saudiNumber, greeting);
  const yemenHref = formatWhatsAppUrl(yemenNumber, greeting);

  const btnCls =
    surface === 'dark'
      ? 'bg-[#0A0A0A] border border-[#C9982D]/65 hover:border-[#EDD5A4] hover:bg-[#141414] text-[#EDD5A4] hover:text-white'
      : 'bg-[#050505] border border-[#C9982D] hover:bg-[#141414] text-[#EDD5A4] hover:text-white shadow-[0_8px_20px_-10px_rgba(0,0,0,0.4)]';

  const secondaryCls =
    surface === 'dark'
      ? 'bg-white/[0.06] border border-white/20 hover:border-[#C9982D] hover:bg-white/[0.12] text-white'
      : 'bg-white border border-neutral-300 hover:border-[#C9982D] hover:bg-neutral-50 text-[#050505]';

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      <a
        href={saudiHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-[0.98] ${
          compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
        } ${btnCls}`}
      >
        <MessageCircle className="w-4 h-4 text-[#C9982D] shrink-0" />
        <span>{lang === 'ar' ? 'واتساب السعودية' : 'WhatsApp KSA'}</span>
        <span className="font-mono text-[11px] opacity-85 tabular-nums hidden sm:inline" dir="ltr">
          {saudiNumber}
        </span>
      </a>

      <a
        href={yemenHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-[0.98] ${
          compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
        } ${secondaryCls}`}
      >
        <MessageCircle className="w-4 h-4 text-[#C9982D] shrink-0" />
        <span>{lang === 'ar' ? 'واتساب اليمن' : 'WhatsApp Yemen'}</span>
        <span className="font-mono text-[11px] opacity-80 tabular-nums hidden sm:inline" dir="ltr">
          {yemenNumber}
        </span>
      </a>
    </div>
  );
};
