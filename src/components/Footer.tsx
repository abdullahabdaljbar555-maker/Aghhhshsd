import React from 'react';
import { ArrowUp, Download, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { OFFICIAL_CONTACTS, SERVICE_CATEGORIES } from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';
import { formatWhatsAppUrl } from './DualWhatsAppButtons';
import { FadeUpSection, StaggerGrid, StaggerItem } from './MotionPrimitives';
import { sanitizeHttpUrl } from '../utils/urlSafety';
import type { Language, SiteSettings, TravelService } from '../types';

interface FooterProps {
  lang: Language;
  settings: SiteSettings;
  services: TravelService[];
  onNavigate: (path: string) => void;
  showInstallApp?: boolean;
  onOpenInstall?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  lang,
  settings,
  onNavigate,
  showInstallApp = false,
  onOpenInstall,
}) => {
  const t = TRANSLATIONS[lang];
  const companyName = lang === 'ar' ? settings.companyNameAr : settings.companyNameEn;
  const address = lang === 'ar' ? settings.addressAr : settings.addressEn;

  const saudiPhone = settings.phoneSaudi?.trim() || OFFICIAL_CONTACTS.saudiPhone;
  const yemenPhone = settings.phoneYemen?.trim() || OFFICIAL_CONTACTS.yemenPhone;
  const saudiWa = settings.whatsappSaudi?.trim() || OFFICIAL_CONTACTS.saudiWhatsapp;
  const yemenWa = settings.whatsappYemen?.trim() || OFFICIAL_CONTACTS.yemenWhatsapp;

  const socialItems = [
    { label: 'Instagram', url: sanitizeHttpUrl(settings.socialInstagram) },
    { label: 'X', url: sanitizeHttpUrl(settings.socialX) },
    { label: 'Facebook', url: sanitizeHttpUrl(settings.socialFacebook) },
    { label: 'Snapchat', url: sanitizeHttpUrl(settings.socialSnapchat) },
  ].filter((s): s is { label: string; url: string } => Boolean(s.url));

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative bg-[#050505] text-neutral-300 border-t border-white/10 overflow-hidden">
      <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#C9982D]/65 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Transparent Official Brand Summary */}
          <StaggerItem className="lg:col-span-4 space-y-5">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9982D] rounded-lg"
              aria-label={t.brandFull}
            >
              <BrandLogo size="md" surface="dark" alt={t.brandFull} />
            </button>
            <p className="text-sm font-semibold text-white">{companyName}</p>
            <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed max-w-sm">
              {lang === 'ar' ? settings.aboutTextAr : settings.aboutTextEn}
            </p>
            {socialItems.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {socialItems.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-[#C9982D] text-xs font-medium text-neutral-300 hover:text-[#E0B85A] transition-colors"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}

            {showInstallApp && onOpenInstall && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenInstall}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E0E0E] border border-[#C9982D]/60 hover:bg-[#C9982D] text-[#EDD5A4] hover:text-[#050505] text-xs font-bold transition-colors"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'تثبيت تطبيق المسار' : 'Install Al Masar App'}</span>
                </button>
              </div>
            )}
          </StaggerItem>

          {/* Quick Links */}
          <StaggerItem className="lg:col-span-2">
            <h3 className="text-sm font-bold text-[#E0B85A] mb-4">{t.footer.quickLinks}</h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { path: '/', label: t.nav.home },
                { path: '/services', label: t.nav.services },
                { path: '/hajj-umrah', label: t.nav.hajjUmrah },
                { path: '/offers', label: t.nav.offers },
                { path: '/destinations', label: t.nav.destinations },
                { path: '/track-order', label: t.nav.trackOrder },
                { path: '/assistant', label: t.nav.assistant },
                { path: '/about', label: t.nav.about },
                { path: '/booking', label: t.nav.bookNow },
              ].map((link) => (
                <li key={link.path}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.path)}
                    className="text-neutral-400 hover:text-[#E0B85A] transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </StaggerItem>

          {/* 4 Official Divisions Links */}
          <StaggerItem className="lg:col-span-3">
            <h3 className="text-sm font-bold text-[#E0B85A] mb-4">{t.nav.services}</h3>
            <ul className="space-y-2.5 text-sm">
              {SERVICE_CATEGORIES.map((cat) => (
                <li key={cat.key}>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/services/category/${cat.key}`)}
                    className="text-neutral-400 hover:text-[#E0B85A] transition-colors text-start"
                  >
                    {lang === 'ar' ? cat.titleAr : cat.titleEn}
                  </button>
                </li>
              ))}
            </ul>
          </StaggerItem>

          {/* Dual Official Branches (Saudi Arabia & Yemen) */}
          <StaggerItem className="lg:col-span-3">
            <h3 className="text-sm font-bold text-[#E0B85A] mb-4">{t.footer.contactInfo}</h3>
            <div className="space-y-3 text-sm text-neutral-400 mb-5">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-neutral-400 block">
                  {t.contact.saudiBranch}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={`tel:${saudiPhone}`}
                    className="inline-flex items-center gap-1.5 text-neutral-200 hover:text-[#E0B85A] transition-colors tabular-nums text-xs"
                    dir="ltr"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C9982D]" />
                    <span>{saudiPhone}</span>
                  </a>
                  <a
                    href={formatWhatsAppUrl(saudiWa)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#EDD5A4] hover:text-white underline underline-offset-4"
                  >
                    <MessageCircle className="w-3 h-3 text-[#C9982D]" />
                    <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                  </a>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-neutral-400 block">
                  {t.contact.yemenBranch}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={`tel:${yemenPhone}`}
                    className="inline-flex items-center gap-1.5 text-neutral-200 hover:text-[#E0B85A] transition-colors tabular-nums text-xs"
                    dir="ltr"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C9982D]" />
                    <span>{yemenPhone}</span>
                  </a>
                  <a
                    href={formatWhatsAppUrl(yemenWa)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#EDD5A4] hover:text-white underline underline-offset-4"
                  >
                    <MessageCircle className="w-3 h-3 text-[#C9982D]" />
                    <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                  </a>
                </div>
              </div>

              {settings.email ? (
                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-center gap-2 hover:text-[#E0B85A] transition-colors text-xs"
                >
                  <Mail className="w-3.5 h-3.5 text-[#C9982D] shrink-0" />
                  <span>{settings.email}</span>
                </a>
              ) : null}

              {address ? (
                <div className="flex items-start gap-2 text-xs">
                  <MapPin className="w-3.5 h-3.5 text-[#C9982D] shrink-0 mt-0.5" />
                  <span>{address}</span>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="inline-flex items-center mt-1 px-4 py-2 rounded-lg bg-[#0A0A0A] border border-[#C9982D]/60 text-xs font-semibold text-[#EDD5A4] hover:bg-[#C9982D] hover:text-[#050505] transition-colors"
              >
                {t.contact.formTitle}
              </button>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-neutral-400 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => onNavigate('/faq')}
                className="hover:text-[#E0B85A] transition-colors"
              >
                {t.footer.faq}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/privacy')}
                className="hover:text-[#E0B85A] transition-colors"
              >
                {t.footer.privacy}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/terms')}
                className="hover:text-[#E0B85A] transition-colors"
              >
                {t.footer.terms}
              </button>
            </div>
          </StaggerItem>
        </StaggerGrid>

        <FadeUpSection className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-400">
          <p>
            © {new Date().getFullYear()} {t.footer.rights}
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-[#E0B85A] transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>{t.footer.backToTop}</span>
          </button>
        </FadeUpSection>
      </div>
    </footer>
  );
};
