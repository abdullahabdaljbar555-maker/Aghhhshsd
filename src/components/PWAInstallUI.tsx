import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Laptop,
  MoreVertical,
  PlusSquare,
  Share,
  ShieldCheck,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BrandLogo } from './BrandLogo';
import { LUXURY_EASE } from './MotionPrimitives';
import type { PwaPlatformDetails } from '../hooks/usePWAInstall';
import type { Language } from '../types';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  canPromptNative: boolean;
  isInstalled: boolean;
  platform: PwaPlatformDetails;
  onTriggerNativeInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  lang,
  canPromptNative,
  isInstalled,
  platform,
  onTriggerNativeInstall,
  onToast,
}) => {
  const [installing, setInstalling] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleInstallClick = async () => {
    setInstalling(true);
    const outcome = await onTriggerNativeInstall();
    setInstalling(false);

    if (outcome === 'accepted') {
      onToast(
        'success',
        lang === 'en'
          ? 'Al Masar app is being added to your device!'
          : 'جاري تثبيت تطبيق المسار على جهازك بنجاح!'
      );
      onClose();
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onToast('error', lang === 'en' ? 'Could not copy link.' : 'تعذر نسخ الرابط.');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#050505]/80 backdrop-blur-sm p-0 sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className="w-full sm:max-w-lg bg-white text-[#111111] rounded-t-3xl sm:rounded-2xl border border-[#C9982D]/40 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.8)] overflow-hidden max-h-[90dvh] flex flex-col"
          >
            {/* Dark Luxury Header with Real Official Al Masar Logo */}
            <div className="bg-[#050505] text-white px-5 sm:px-6 py-5 border-b border-[#C9982D]/35 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <BrandLogo
                  size="sm"
                  surface="dark"
                  alt={lang === 'en' ? 'Al Masar Travel' : 'المسار للسفريات وخدمات الحج والعمرة'}
                />
                <div className="min-w-0">
                  <h2
                    id="pwa-install-title"
                    className="font-display text-base sm:text-lg font-bold text-[#EDD5A4] truncate"
                  >
                    {lang === 'en' ? 'Install Al Masar App' : 'تثبيت تطبيق المسار'}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-neutral-300 truncate">
                    {lang === 'en'
                      ? 'Al Masar Travel & Hajj Services'
                      : 'المسار للسفريات وخدمات الحج والعمرة'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                aria-label={lang === 'en' ? 'Close' : 'إغلاق'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
              <div className="space-y-2">
                <p className="text-sm text-neutral-700 leading-relaxed">
                  {lang === 'en'
                    ? 'Add Al Masar directly to your Home Screen or desktop for an authentic full-screen app experience—without needing Google Play or App Store.'
                    : 'أضف موقع المسار مباشرة إلى شاشتك الرئيسية على الهاتف أو الجهاز اللوحي أو الكمبيوتر لتجربة تطبيق مستقلة وسريعة بدون الحاجة إلى Google Play أو App Store.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs text-neutral-700">
                  <div className="flex items-center gap-2 bg-[#FAF8F3] border border-[#C9982D]/20 rounded-xl px-3 py-2.5">
                    <Smartphone className="w-4 h-4 text-[#C9982D] shrink-0" />
                    <span>
                      {lang === 'en'
                        ? 'Full app view without browser bars'
                        : 'واجهة تطبيق مستقلة بدون شريط المتصفح'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#FAF8F3] border border-[#C9982D]/20 rounded-xl px-3 py-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#C9982D] shrink-0" />
                    <span>
                      {lang === 'en'
                        ? 'Instant access to AI Assistant & Bookings'
                        : 'وصول سريع للحجوزات والمساعد الذكي'}
                    </span>
                  </div>
                </div>
              </div>

              {isInstalled ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-sm text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  <span>
                    {lang === 'en'
                      ? 'Al Masar App is already installed on this device.'
                      : 'تطبيق المسار مثبت بالفعل ويعمل بوضع التطبيق المستقل.'}
                  </span>
                </div>
              ) : canPromptNative ? (
                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    disabled={installing}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#050505] hover:bg-[#141414] border-2 border-[#C9982D] text-[#EDD5A4] font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-lg transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    <Download className="w-5 h-5 text-[#C9982D]" />
                    <span>
                      {installing
                        ? lang === 'en'
                          ? 'Opening Installer...'
                          : 'جاري فتح نافذة التثبيت...'
                        : lang === 'en'
                          ? 'Install Al Masar App Now'
                          : 'تثبيت تطبيق المسار الآن'}
                    </span>
                  </button>
                  <p className="text-[11px] text-center text-neutral-500">
                    {lang === 'en'
                      ? 'Opens the official browser install prompt immediately.'
                      : 'ستظهر نافذة التثبيت الرسمية للنظام لإضافة أيقونة المسار فوراً.'}
                  </p>
                </div>
              ) : platform.isIOS ? (
                <div className="space-y-3.5">
                  {!platform.isIOSSafari && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 space-y-2">
                      <p className="font-semibold">
                        {lang === 'en'
                          ? 'Open this page in Safari first'
                          : 'يرجى فتح الرابط في متصفح Safari أولاً'}
                      </p>
                      <p className="leading-relaxed">
                        {lang === 'en'
                          ? 'Apple requires installing iPhone & iPad web apps directly from the Safari browser.'
                          : 'على أجهزة iPhone وiPad، تتوفر ميزة «إضافة إلى الصفحة الرئيسية» عبر متصفح Safari الرسمي فقط.'}
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-950 font-semibold hover:bg-amber-100 transition-colors"
                      >
                        {copiedUrl ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            <span>{lang === 'en' ? 'Link Copied' : 'تم نسخ الرابط'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'en'
                                ? 'Copy Website Link for Safari'
                                : 'نسخ رابط المسار لفتحه في Safari'}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <div className="rounded-2xl bg-[#050505] text-white border border-[#C9982D]/40 p-4 sm:p-5 space-y-3.5">
                    <h3 className="text-sm font-bold text-[#EDD5A4]">
                      {lang === 'en'
                        ? 'Steps to Install on iPhone & iPad (Safari):'
                        : 'خطوات التثبيت على iPhone وiPad من Safari:'}
                    </h3>

                    <ol className="space-y-3 text-xs sm:text-sm text-neutral-200">
                      <li className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-full bg-[#C9982D] text-[#050505] font-bold flex items-center justify-center shrink-0 text-xs">
                          1
                        </span>
                        <div className="flex items-center flex-wrap gap-1.5 pt-0.5 leading-relaxed">
                          <span>
                            {lang === 'en' ? 'Tap the' : 'اضغط على أيقونة'}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[#EDD5A4] font-semibold">
                            <Share className="w-3.5 h-3.5" />
                            {lang === 'en' ? 'Share' : 'مشاركة (Share)'}
                          </span>
                          <span>
                            {lang === 'en'
                              ? 'icon in the Safari toolbar.'
                              : 'في أسفل أو أعلى متصفح Safari.'}
                          </span>
                        </div>
                      </li>

                      <li className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-full bg-[#C9982D] text-[#050505] font-bold flex items-center justify-center shrink-0 text-xs">
                          2
                        </span>
                        <div className="flex items-center flex-wrap gap-1.5 pt-0.5 leading-relaxed">
                          <span>
                            {lang === 'en' ? 'Scroll down and choose' : 'مرّر للأسفل واختر'}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[#EDD5A4] font-semibold">
                            <PlusSquare className="w-3.5 h-3.5" />
                            {lang === 'en' ? 'Add to Home Screen' : 'إضافة إلى الصفحة الرئيسية'}
                          </span>
                        </div>
                      </li>

                      <li className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-full bg-[#C9982D] text-[#050505] font-bold flex items-center justify-center shrink-0 text-xs">
                          3
                        </span>
                        <p className="pt-0.5 leading-relaxed">
                          {lang === 'en'
                            ? 'Tap “Add” at the top corner to place the Al Masar app icon on your Home Screen.'
                            : 'اضغط على «إضافة» (Add) في الزاوية العلوية ليظهر تطبيق «المسار» بشعاره الرسمي على شاشتك الرئيسية.'}
                        </p>
                      </li>
                    </ol>
                  </div>
                </div>
              ) : platform.isAndroid ? (
                <div className="rounded-2xl bg-[#050505] text-white border border-[#C9982D]/40 p-4 sm:p-5 space-y-3">
                  <h3 className="text-sm font-bold text-[#EDD5A4]">
                    {lang === 'en'
                      ? 'Steps to Install on Android Browser:'
                      : 'خطوات التثبيت على هواتف وأجهزة Android:'}
                  </h3>
                  <ol className="space-y-2.5 text-xs sm:text-sm text-neutral-200 leading-relaxed">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#C9982D] text-[#050505] font-bold flex items-center justify-center shrink-0 text-xs mt-0.5">
                        1
                      </span>
                      <span className="flex items-center flex-wrap gap-1">
                        {lang === 'en' ? 'Open the browser menu' : 'افتح قائمة المتصفح'}
                        <MoreVertical className="w-4 h-4 text-[#EDD5A4] inline" />
                        {lang === 'en' ? '(Chrome / Edge / Samsung Internet).' : 'من أعلى الشاشة (Chrome أو Edge أو Samsung).'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#C9982D] text-[#050505] font-bold flex items-center justify-center shrink-0 text-xs mt-0.5">
                        2
                      </span>
                      <span>
                        {lang === 'en'
                          ? 'Tap “Install App” or “Add to Home Screen”, then confirm.'
                          : 'اختر «تثبيت التطبيق» (Install App) أو «إضافة إلى الشاشة الرئيسية» ثم أكّد التثبيت.'}
                      </span>
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#050505] text-white border border-[#C9982D]/40 p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#EDD5A4]">
                    <Laptop className="w-4 h-4 text-[#C9982D]" />
                    <span>
                      {lang === 'en'
                        ? 'Install on Desktop (Chrome / Edge / Safari):'
                        : 'التثبيت على الكمبيوتر (Chrome أو Edge أو Safari):'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
                    {platform.isMacSafari
                      ? lang === 'en'
                        ? 'In macOS Safari, click File > Add to Dock from the top menu bar to launch Al Masar as a standalone app.'
                        : 'في متصفح Safari على Mac، اختر File ثم «Add to Dock» لتثبيت تطبيق المسار وتشغيله في نافذة مستقلة.'
                      : lang === 'en'
                        ? 'Click the Install App icon in your browser’s address bar (top right/left) or open the browser menu and select “Install Al Masar”.'
                        : 'اضغط على أيقونة التثبيت في شريط العنوان أعلى المتصفح (أو من قائمة المتصفح اختر «تثبيت تطبيق المسار» / Install Al Masar).'}
                  </p>
                </div>
              )}

              <div className="flex items-start gap-2 pt-1 text-[11px] text-neutral-500 leading-relaxed border-t border-neutral-100">
                <ShieldCheck className="w-4 h-4 text-[#C9982D] shrink-0 mt-0.5" />
                <span>
                  {lang === 'en'
                    ? 'Private booking submissions, live prices, and Smart Assistant always operate securely online—never cached locally.'
                    : 'تعمل الحجوزات وبيانات العملاء وتتبع الطلبات والمساعد الذكي عبر اتصال آمن ومباشر دون تخزين أي بيانات حساسة في ذاكرة المتصفح.'}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface PWAWelcomeBannerProps {
  visible: boolean;
  lang: Language;
  canPromptNative: boolean;
  onOpenInstallModal: () => void;
  onTriggerNativeInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onDismiss: () => void;
}

export const PWAWelcomeBanner: React.FC<PWAWelcomeBannerProps> = ({
  visible,
  lang,
  canPromptNative,
  onOpenInstallModal,
  onTriggerNativeInstall,
  onDismiss,
}) => {
  const handlePrimaryClick = async () => {
    if (canPromptNative) {
      const outcome = await onTriggerNativeInstall();
      if (outcome !== 'accepted') {
        onOpenInstallModal();
      }
      return;
    }
    onOpenInstallModal();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.3, ease: LUXURY_EASE }}
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          aria-label={lang === 'en' ? 'Install Al Masar App' : 'تثبيت تطبيق المسار'}
          className="fixed bottom-20 sm:bottom-5 inset-x-3 sm:inset-x-auto sm:start-5 z-40 sm:w-[390px] bg-[#050505] text-white border border-[#C9982D]/60 rounded-2xl p-3.5 sm:p-4 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.88)]"
        >
          <div className="flex items-center gap-3">
            <BrandLogo size="xs" surface="dark" alt={lang === 'en' ? 'Al Masar' : 'المسار'} />
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#EDD5A4] truncate">
                {lang === 'en' ? 'Install Al Masar App' : 'تثبيت تطبيق المسار'}
              </p>
              <p className="text-[11px] text-neutral-300 leading-snug line-clamp-2">
                {lang === 'en'
                  ? 'Add to your Home Screen for fast standalone access.'
                  : 'أضفه إلى شاشتك الرئيسية للوصول السريع بواجهة تطبيق مستقلة.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="p-1.5 text-neutral-400 hover:text-white rounded-lg shrink-0"
              aria-label={lang === 'en' ? 'Dismiss' : 'لاحقاً'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrimaryClick}
              className="flex-1 py-2 px-3.5 rounded-xl bg-[#C9982D] hover:bg-[#E0B85A] text-[#050505] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Install App' : 'تثبيت تطبيق المسار'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenInstallModal}
              className="px-3 py-2 rounded-xl border border-white/15 hover:border-[#C9982D]/60 text-neutral-200 text-xs font-medium transition-colors"
            >
              {lang === 'en' ? 'How?' : 'الطريقة'}
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

interface OfflineIndicatorProps {
  isOnline: boolean;
  lang: Language;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ isOnline, lang }) => {
  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.25 }}
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          role="status"
          aria-live="polite"
          className="fixed top-20 sm:top-24 inset-x-3 sm:inset-x-auto sm:end-5 z-50 sm:max-w-md bg-[#050505] text-white border border-[#C9982D] rounded-xl px-4 py-3 shadow-2xl flex items-start gap-3"
        >
          <WifiOff className="w-4 h-4 text-[#C9982D] shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-[#EDD5A4]">
              {lang === 'en' ? 'Internet Connection Lost' : 'انقطع الاتصال بالإنترنت'}
            </p>
            <p className="text-neutral-200 mt-0.5">
              {lang === 'en'
                ? 'Static app pages are displayed from cache. Bookings, live offers, order tracking, and Smart Assistant require an internet connection.'
                : 'تظهر الواجهة الأساسية المحفوظة فقط. إرسال الحجوزات وتحديث العروض وتتبع الطلبات والمساعد الذكي تتطلب اتصالاً بالإنترنت.'}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface StandaloneSplashProps {
  isInstalled: boolean;
  lang: Language;
}

export const StandaloneSplash: React.FC<StandaloneSplashProps> = ({ isInstalled, lang }) => {
  const [showSplash, setShowSplash] = useState<boolean>(() => isInstalled);

  useEffect(() => {
    if (!isInstalled) {
      setShowSplash(false);
      return;
    }
    const timer = window.setTimeout(() => setShowSplash(false), 620);
    return () => window.clearTimeout(timer);
  }, [isInstalled]);

  return (
    <AnimatePresence>
      {showSplash && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: LUXURY_EASE }}
          className="fixed inset-0 z-[100] bg-[#050505] text-white flex flex-col items-center justify-center px-6 text-center select-none"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: LUXURY_EASE }}
            className="flex flex-col items-center gap-4"
          >
            <BrandLogo size="xl" surface="dark" alt="المسار" />
            <div className="w-24 h-[1px] bg-gradient-to-r from-transparent via-[#C9982D] to-transparent" />
            <p className="font-display text-sm sm:text-base font-semibold text-[#EDD5A4]">
              {lang === 'en'
                ? 'Al Masar Travel & Hajj Services'
                : 'المسار للسفريات وخدمات الحج والعمرة'}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
