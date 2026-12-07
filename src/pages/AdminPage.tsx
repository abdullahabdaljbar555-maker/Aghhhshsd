import React, { useCallback, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Bot,
  Briefcase,
  Building2,
  ClipboardList,
  Clock,
  Database,
  HelpCircle,
  Image as ImageIcon,
  LogOut,
  Mail,
  MapPin,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { auth, googleProvider } from '../firebase';
import {
  DEFAULT_AI_ASSISTANT_SETTINGS,
  BOOKING_STATUS_META,
  BOOKING_STATUS_ORDER,
  SERVICE_TYPE_LABELS,
} from '../data/defaults';
import {
  adminCleanupDemoCatalog,
  adminDeleteBooking,
  adminDeleteContactMessage,
  adminFetchAdmins,
  adminFetchAiAssistantLogs,
  adminFetchAllDestinations,
  adminFetchAllFaqs,
  adminFetchAllOffers,
  adminFetchAllPrograms,
  adminFetchAllServices,
  adminFetchBookings,
  adminFetchContactMessages,
  adminSeedDefaultCatalog,
  adminUpdateBooking,
  adminUpdateContactStatus,
  checkIsAdminUser,
  fetchAiAssistantSettings,
  fetchSiteImages,
  fetchSiteSettings,
  logSecurityEvent,
} from '../services/firestoreService';
import {
  DestinationsManager,
  OffersManager,
  ProgramsManager,
  ServicesManager,
  SiteImagesManager,
  SiteSettingsManager,
} from '../components/AdminCatalogManagers';
import { AiAssistantAdminTab } from '../components/AiAssistantAdminTab';
import { FaqManager } from '../components/FaqManager';
import { SecurityCenterTab } from '../components/SecurityCenterTab';
import type {
  AdminUser,
  AiAssistantLog,
  AiAssistantSettings,
  BookingRequest,
  BookingStatus,
  ContactMessage,
  Destination,
  FaqItem,
  HajjUmrahProgram,
  Language,
  ServiceBookingType,
  SiteImage,
  SiteSettings,
  TravelOffer,
  TravelService,
} from '../types';

type AdminTab =
  | 'bookings'
  | 'messages'
  | 'programs'
  | 'offers'
  | 'services'
  | 'destinations'
  | 'faqs'
  | 'ai_assistant'
  | 'images'
  | 'security'
  | 'settings';

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const MAX_SESSION_TTL_MS = 4 * 60 * 60 * 1000;

function formatCountdown(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface AdminPageProps {
  lang: Language;
  currentSettings: SiteSettings;
  onRefreshPublicCatalog: () => Promise<void>;
  onNavigateHome: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  lang,
  currentSettings,
  onRefreshPublicCatalog,
  onNavigateHome,
  onToast,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);

  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [loadingData, setLoadingData] = useState(false);

  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [programs, setPrograms] = useState<HajjUmrahProgram[]>([]);
  const [offers, setOffers] = useState<TravelOffer[]>([]);
  const [services, setServices] = useState<TravelService[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [images, setImages] = useState<SiteImage[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(currentSettings);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [aiSettings, setAiSettings] = useState<AiAssistantSettings>(DEFAULT_AI_ASSISTANT_SETTINGS);
  const [aiLogs, setAiLogs] = useState<AiAssistantLog[]>([]);

  // Bookings filter & modal
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [serviceTypeFilter, setServiceTypeFilter] = useState<'all' | ServiceBookingType>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<BookingRequest | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [statusReasonDraft, setStatusReasonDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<BookingStatus>('new');

  // Session security & audit refs
  const loggedUidRef = useRef<string | null>(null);
  const deniedLoggedRef = useRef<Set<string>>(new Set());
  const sessionStartRef = useRef<number>(Date.now());
  const lastActivityRef = useRef<number>(Date.now());
  const [remainingSessionSec, setRemainingSessionSec] = useState<number>(Math.floor(IDLE_TIMEOUT_MS / 1000));
  const [sessionExpiredBanner, setSessionExpiredBanner] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (u && u.emailVerified) {
        setCheckingRole(true);
        const ok = await checkIsAdminUser(u.uid, u.email);
        setIsAdmin(ok);
        setCheckingRole(false);

        if (ok) {
          setSessionExpiredBanner(false);
          if (loggedUidRef.current !== u.uid) {
            loggedUidRef.current = u.uid;
            sessionStartRef.current = Date.now();
            lastActivityRef.current = Date.now();
            void logSecurityEvent({
              eventType: 'admin_login_success',
              severity: 'info',
              actorEmail: u.email || undefined,
              summaryAr: 'تسجيل دخول إداري موثق إلى لوحة التحكم',
              summaryEn: 'Authenticated admin signed into management console',
              targetPath: 'admin',
            });
          }
        } else if (!deniedLoggedRef.current.has(u.uid)) {
          deniedLoggedRef.current.add(u.uid);
          void logSecurityEvent({
            eventType: 'admin_login_denied',
            severity: 'warning',
            actorEmail: u.email || undefined,
            summaryAr: 'محاولة وصول غير مخولة إلى بوابة الإدارة',
            summaryEn: 'Unauthorized account attempted access to admin console',
            targetPath: 'admin',
          });
        }
      } else {
        loggedUidRef.current = null;
        setIsAdmin(false);
        setCheckingRole(false);
      }
    });
    return unsub;
  }, []);

  // Idle & Max-TTL Session Auto-Lock
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;

    const refreshActivity = () => {
      lastActivityRef.current = Date.now();
    };

    window.addEventListener('pointerdown', refreshActivity, { passive: true });
    window.addEventListener('keydown', refreshActivity, { passive: true });
    window.addEventListener('scroll', refreshActivity, { passive: true });

    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const idleLeft = Math.max(0, IDLE_TIMEOUT_MS - (now - lastActivityRef.current));
      const ttlLeft = Math.max(0, MAX_SESSION_TTL_MS - (now - sessionStartRef.current));
      const effectiveLeftMs = Math.min(idleLeft, ttlLeft);
      setRemainingSessionSec(Math.ceil(effectiveLeftMs / 1000));

      if (effectiveLeftMs <= 0) {
        window.clearInterval(intervalId);
        void logSecurityEvent({
          eventType: 'admin_session_expired',
          severity: 'warning',
          actorEmail: user.email || undefined,
          summaryAr: 'إغلاق الجلسة الإدارية تلقائياً لانتهاء مهلة الأمان',
          summaryEn: 'Admin session automatically locked due to idle or max-TTL timeout',
          targetPath: 'admin',
        });
        loggedUidRef.current = null;
        setSessionExpiredBanner(true);
        void signOut(auth);
        onToast(
          'error',
          lang === 'ar'
            ? 'انتهت مهلة الجلسة الأمنية، يرجى إعادة تسجيل الدخول.'
            : 'Security session timed out. Please sign in again.'
        );
      }
    }, 1000);

    return () => {
      window.removeEventListener('pointerdown', refreshActivity);
      window.removeEventListener('keydown', refreshActivity);
      window.removeEventListener('scroll', refreshActivity);
      window.clearInterval(intervalId);
    };
  }, [authReady, user, isAdmin, lang, onToast]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [b, m, p, o, s, d, f, imgs, cfg, adm, aiCfg, aiLogList] = await Promise.all([
        adminFetchBookings(),
        adminFetchContactMessages(),
        adminFetchAllPrograms(),
        adminFetchAllOffers(),
        adminFetchAllServices(),
        adminFetchAllDestinations(),
        adminFetchAllFaqs(),
        fetchSiteImages(),
        fetchSiteSettings(),
        adminFetchAdmins(),
        fetchAiAssistantSettings(),
        adminFetchAiAssistantLogs(),
      ]);
      setBookings(b);
      setMessages(m);
      setPrograms(p);
      setOffers(o);
      setServices(s);
      setDestinations(d);
      setFaqs(f);
      setImages(imgs);
      if (cfg) setSettings(cfg);
      setAdmins(adm);
      setAiSettings(aiCfg);
      setAiLogs(aiLogList);
      await onRefreshPublicCatalog();
    } catch {
      onToast('error', lang === 'ar' ? 'حدث خطأ في تحميل بيانات الإدارة.' : 'Error loading admin data.');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, lang, onRefreshPublicCatalog, onToast]);

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminData();
    }
  }, [authReady, isAdmin, loadAdminData]);

  const handleGoogleLogin = async () => {
    try {
      setSessionExpiredBanner(false);
      await signInWithPopup(auth, googleProvider);
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر تسجيل الدخول عبر Google.' : 'Google sign-in failed.');
    }
  };

  const handleSeedCatalog = async () => {
    try {
      await adminSeedDefaultCatalog();
      void logSecurityEvent({
        eventType: 'admin_action',
        severity: 'info',
        actorEmail: user?.email || undefined,
        summaryAr: 'مزامنة القوالب الافتراضية والأسئلة الشائعة في قاعدة البيانات',
        summaryEn: 'Synced default service catalog and FAQs to Firestore',
        targetPath: 'batch_seed',
      });
      await loadAdminData();
      onToast(
        'success',
        lang === 'ar'
          ? 'تمت مزامنة الهيكل الأساسي والأسئلة الشائعة في قاعدة البيانات.'
          : 'Core services & FAQs synced to Firestore.'
      );
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر مزامنة البيانات.' : 'Failed to sync catalog.');
    }
  };

  const handleCleanupDemoCatalog = async () => {
    try {
      const res = await adminCleanupDemoCatalog();
      const totalDeleted = res.deletedOffers + res.deletedPrograms + res.deletedDestinations;
      void logSecurityEvent({
        eventType: 'admin_action',
        severity: 'warning',
        actorEmail: user?.email || undefined,
        summaryAr: `تنظيف ${totalDeleted} عنصراً تجريبياً من العروض والبرامج والوجهات`,
        summaryEn: `Cleaned ${totalDeleted} seeded demo records from catalog`,
        targetPath: 'cleanup_demo_catalog',
      });
      await loadAdminData();
      onToast(
        'success',
        lang === 'ar'
          ? totalDeleted > 0
            ? `تم حذف ${totalDeleted} عناصر تجريبية من قاعدة البيانات دون المساس بالحجوزات.`
            : 'قاعدة البيانات نظيفة بالفعل من أي عناصر تجريبية.'
          : totalDeleted > 0
            ? `Removed ${totalDeleted} demo catalog records cleanly.`
            : 'Database is already clean of demo catalog records.'
      );
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر تنظيف البيانات التجريبية.' : 'Demo cleanup failed.');
    }
  };

  // Auth loading
  if (!authReady || checkingRole) {
    return (
      <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-6">
        <p className="text-sm font-medium text-neutral-600">
          {lang === 'ar' ? 'جاري التحقق من صلاحيات الوصول...' : 'Verifying access permissions...'}
        </p>
      </div>
    );
  }

  // Login Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-[#C9982D]/40 shadow-2xl text-center space-y-6">
          <div className="flex justify-center">
            <BrandLogo size="md" surface="light" reveal shimmer />
          </div>
          {sessionExpiredBanner && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {lang === 'ar'
                ? 'تم إنهاء الجلسة السابقة تلقائياً لحماية حساب الإدارة. يرجى إعادة التحقق.'
                : 'Your previous admin session was locked for security. Please sign in again.'}
            </div>
          )}
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#050505]">
              {lang === 'ar' ? 'بوابة إدارة المسار للسفريات' : 'Al Masar Admin Portal'}
            </h1>
            <p className="text-sm text-neutral-600">
              {lang === 'ar'
                ? 'منطقة مقيدة للمدراء المخولين فقط. يرجى تسجيل الدخول بحساب Google المعتمد.'
                : 'Restricted to authorized administrators only. Sign in with an approved Google account.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-3 px-4 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-sm font-bold rounded-xl transition-all"
          >
            {lang === 'ar' ? 'تسجيل الدخول الآمن عبر Google' : 'Sign In Securely with Google'}
          </button>
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-xs text-neutral-500 hover:text-[#050505]"
          >
            {lang === 'ar' ? 'العودة إلى واجهة الموقع' : 'Return to Public Site'}
          </button>
        </div>
      </div>
    );
  }

  // Unauthorized Gate
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-[#C9982D]/40 text-center space-y-5 shadow-2xl">
          <ShieldAlert className="w-12 h-12 text-red-600 mx-auto" />
          <h1 className="font-display text-xl font-bold text-[#050505]">
            {lang === 'ar' ? 'صلاحيات غير كافية' : 'Access Denied'}
          </h1>
          <p className="text-sm text-neutral-600">
            {lang === 'ar'
              ? `الحساب (${user.email}) غير مخول للوصول إلى لوحة إدارة الشركة وبيانات العملاء.`
              : `Account (${user.email}) is not authorized to access company administration or customer records.`}
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="px-5 py-2.5 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] text-[#EDD5A4] hover:text-white text-xs font-bold rounded-lg transition-colors"
            >
              {lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="px-5 py-2.5 border border-neutral-300 text-neutral-700 hover:border-[#050505] text-xs font-medium rounded-lg transition-colors"
            >
              {lang === 'ar' ? 'العودة للموقع' : 'Back to Site'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // KPI computations
  const totalBookings = bookings.length;
  const newBookings = bookings.filter((b) => b.status === 'new').length;
  const inProgressBookings = bookings.filter(
    (b) =>
      b.status === 'reviewing' ||
      b.status === 'contacted' ||
      b.status === 'confirmed' ||
      b.status === 'in_progress' ||
      b.status === 'awaiting_info'
  ).length;
  const completedBookings = bookings.filter((b) => b.status === 'completed').length;
  const unreadMessages = messages.filter((m) => m.status === 'unread').length;

  const filterStatuses: ('all' | BookingStatus)[] = ['all', ...BOOKING_STATUS_ORDER];

  const filteredBookings = bookings.filter((b) => {
    const matchStatus = statusFilter === 'all' ? true : b.status === statusFilter;
    const matchService = serviceTypeFilter === 'all' ? true : b.serviceType === serviceTypeFilter;
    const q = bookingSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      b.fullName.toLowerCase().includes(q) ||
      b.phone.toLowerCase().includes(q) ||
      b.referenceCode.toLowerCase().includes(q) ||
      b.destination.toLowerCase().includes(q);
    return matchStatus && matchService && matchSearch;
  });

  const navTabs: { key: AdminTab; labelAr: string; labelEn: string; icon: React.ReactNode }[] = [
    { key: 'bookings', labelAr: 'الحجوزات والطلبات', labelEn: 'Bookings', icon: <ClipboardList className="w-4 h-4" /> },
    { key: 'messages', labelAr: 'رسائل التواصل', labelEn: 'Messages', icon: <Mail className="w-4 h-4" /> },
    { key: 'programs', labelAr: 'الحج والعمرة', labelEn: 'Hajj & Umrah', icon: <Building2 className="w-4 h-4" /> },
    { key: 'offers', labelAr: 'عروض السفر', labelEn: 'Offers', icon: <Sparkles className="w-4 h-4" /> },
    { key: 'services', labelAr: 'الخدمات', labelEn: 'Services', icon: <Briefcase className="w-4 h-4" /> },
    { key: 'destinations', labelAr: 'الوجهات', labelEn: 'Destinations', icon: <MapPin className="w-4 h-4" /> },
    { key: 'faqs', labelAr: 'الأسئلة الشائعة', labelEn: 'FAQs', icon: <HelpCircle className="w-4 h-4" /> },
    { key: 'ai_assistant', labelAr: 'مساعد المسار الذكي', labelEn: 'AI Assistant', icon: <Bot className="w-4 h-4" /> },
    { key: 'images', labelAr: 'صور الموقع', labelEn: 'Site Images', icon: <ImageIcon className="w-4 h-4" /> },
    { key: 'security', labelAr: 'مركز الأمان', labelEn: 'Security Center', icon: <ShieldCheck className="w-4 h-4" /> },
    { key: 'settings', labelAr: 'الشركة والإعدادات', labelEn: 'Settings & RBAC', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#050505] border-e border-[#C9982D]/20 text-white shrink-0 flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-white/10 space-y-3">
            <BrandLogo size="xs" surface="dark" />
            <div>
              <p className="font-display text-sm font-bold text-[#EDD5A4]">
                {lang === 'ar' ? 'لوحة إدارة المسار' : 'Al Masar Console'}
              </p>
              <p className="text-[11px] text-neutral-400 truncate max-w-[190px]">{user.email}</p>
            </div>
            {/* Active Security Session Lock Timer */}
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-[#C9982D]/25 text-[11px]">
              <span className="inline-flex items-center gap-1 text-neutral-300 font-mono tabular-nums">
                <Clock className="w-3 h-3 text-[#C9982D]" />
                {formatCountdown(remainingSessionSec)}
              </span>
              <button
                type="button"
                onClick={() => {
                  lastActivityRef.current = Date.now();
                  onToast('success', lang === 'ar' ? 'تم تمديد الجلسة الأمنية.' : 'Session extended.');
                }}
                className="text-[#EDD5A4] hover:text-white font-semibold"
              >
                {lang === 'ar' ? 'تمديد' : 'Extend'}
              </button>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? 'bg-[#0F0F0F] border border-[#C9982D] text-[#EDD5A4] font-bold shadow-sm'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className={activeTab === tab.key ? 'text-[#C9982D]' : ''}>{tab.icon}</span>
                  <span>{lang === 'ar' ? tab.labelAr : tab.labelEn}</span>
                </span>
                {tab.key === 'bookings' && newBookings > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#E0B85A]">{newBookings}</span>
                )}
                {tab.key === 'messages' && unreadMessages > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#E0B85A]">{unreadMessages}</span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={handleSeedCatalog}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 hover:border-[#C9982D]/50 text-xs font-medium text-neutral-200 transition-colors"
          >
            <Database className="w-3.5 h-3.5 text-[#C9982D]" />
            <span>{lang === 'ar' ? 'مزامنة القوالب الأساسية' : 'Sync Core Services'}</span>
          </button>
          <button
            type="button"
            onClick={handleCleanupDemoCatalog}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 text-xs font-medium text-red-200 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-300" />
            <span>{lang === 'ar' ? 'تنظيف البيانات التجريبية' : 'Clean Demo Catalog'}</span>
          </button>
          <button
            type="button"
            onClick={onNavigateHome}
            className="w-full py-2 px-3 rounded-lg border border-white/15 hover:border-[#C9982D]/50 hover:bg-white/5 text-xs text-neutral-300 transition-colors"
          >
            {lang === 'ar' ? 'معاينة الموقع العام' : 'View Public Site'}
          </button>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs text-red-300 hover:bg-red-500/10"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 space-y-8 overflow-x-hidden">
        {/* Top KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-neutral-200 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 mb-1">
              {lang === 'ar' ? 'إجمالي طلبات الحجز' : 'Total Bookings'}
            </p>
            <p className="font-mono text-2xl font-bold text-[#050505] tabular-nums">{totalBookings}</p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 mb-1">
              {lang === 'ar' ? 'الطلبات الجديدة' : 'New Requests'}
            </p>
            <p className="font-mono text-2xl font-bold text-[#A37C28] tabular-nums">{newBookings}</p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 mb-1">
              {lang === 'ar' ? 'قيد المعالجة' : 'In Progress'}
            </p>
            <p className="font-mono text-2xl font-bold text-neutral-700 tabular-nums">{inProgressBookings}</p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 mb-1">
              {lang === 'ar' ? 'الطلبات المكتملة' : 'Completed'}
            </p>
            <p className="font-mono text-2xl font-bold text-[#050505] tabular-nums">{completedBookings}</p>
          </div>
        </div>

        {loadingData && (
          <p className="text-xs text-neutral-500">
            {lang === 'ar' ? 'جاري تحديث البيانات من قاعدة البيانات...' : 'Refreshing Firestore records...'}
          </p>
        )}

        {/* TAB: BOOKINGS */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-xl overflow-x-auto max-w-full">
                  {filterStatuses.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                        statusFilter === st ? 'bg-[#050505] text-[#EDD5A4]' : 'text-neutral-600 hover:text-[#050505]'
                      }`}
                    >
                      {st === 'all'
                        ? lang === 'ar'
                          ? 'كل الحالات'
                          : 'All Statuses'
                        : lang === 'ar'
                          ? BOOKING_STATUS_META[st].ar
                          : BOOKING_STATUS_META[st].en}
                    </button>
                  ))}
                </div>

                <select
                  value={serviceTypeFilter}
                  onChange={(e) => setServiceTypeFilter(e.target.value as 'all' | ServiceBookingType)}
                  aria-label={lang === 'ar' ? 'تصنيف حسب نوع الخدمة' : 'Filter by Service Type'}
                  className="px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-medium text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                >
                  <option value="all">{lang === 'ar' ? 'جميع أنواع الخدمات' : 'All Service Types'}</option>
                  {(Object.keys(SERVICE_TYPE_LABELS) as ServiceBookingType[]).map((key) => (
                    <option key={key} value={key}>
                      {lang === 'ar' ? SERVICE_TYPE_LABELS[key].ar : SERVICE_TYPE_LABELS[key].en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative w-full lg:w-72">
                <Search className={`w-4 h-4 text-neutral-400 absolute top-2.5 ${lang === 'ar' ? 'right-3' : 'left-3'}`} />
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder={lang === 'ar' ? 'بحث بالاسم، الهاتف، الرقم المرجعي...' : 'Search name, phone, ref...'}
                  className={`w-full py-2 bg-white border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#C9982D] ${
                    lang === 'ar' ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  }`}
                />
              </div>
            </div>

            <div className="bg-white border border-neutral-200 rounded-2xl overflow-x-auto">
              {filteredBookings.length === 0 ? (
                <div className="p-10 text-center text-sm text-neutral-500">
                  {lang === 'ar' ? 'لا توجد طلبات حجز مطابقة حالياً.' : 'No booking inquiries found.'}
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-600">
                    <tr>
                      <th className="py-3 px-4 text-start">{lang === 'ar' ? 'المرجع' : 'Ref'}</th>
                      <th className="py-3 px-4 text-start">{lang === 'ar' ? 'العميل' : 'Client'}</th>
                      <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الهاتف' : 'Phone'}</th>
                      <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الخدمة' : 'Service'}</th>
                      <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الوجهة' : 'Destination'}</th>
                      <th className="py-3 px-4 text-start">{lang === 'ar' ? 'تاريخ السفر' : 'Travel Date'}</th>
                      <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                      <th className="py-3 px-4 text-end">{lang === 'ar' ? 'إدارة' : 'Manage'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredBookings.map((b) => {
                      const st = BOOKING_STATUS_META[b.status] || BOOKING_STATUS_META.new;
                      return (
                        <tr key={b.id} className="hover:bg-neutral-50/80">
                          <td className="py-3 px-4 font-mono text-xs text-neutral-700 tabular-nums">
                            {b.referenceCode}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#050505]">{b.fullName}</td>
                          <td className="py-3 px-4 font-mono text-xs text-neutral-600 tabular-nums" dir="ltr">
                            {b.countryCode} {b.phone}
                          </td>
                          <td className="py-3 px-4 text-xs text-neutral-600">
                            {lang === 'ar'
                              ? SERVICE_TYPE_LABELS[b.serviceType]?.ar
                              : SERVICE_TYPE_LABELS[b.serviceType]?.en}
                          </td>
                          <td className="py-3 px-4 text-xs text-neutral-700">{b.destination}</td>
                          <td className="py-3 px-4 font-mono text-xs text-neutral-600 tabular-nums">
                            {b.travelDate}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-block px-2 py-0.5 text-[11px] font-medium border rounded ${st.badgeCls}`}>
                              {lang === 'ar' ? st.ar : st.en}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-end">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBooking(b);
                                setStatusDraft(b.status);
                                setStatusReasonDraft(b.statusReason || '');
                                setNoteDraft(b.adminNote || '');
                              }}
                              className="text-xs font-semibold text-[#050505] hover:text-[#A37C28]"
                            >
                              {lang === 'ar' ? 'عرض وتحديث' : 'View / Update'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB: MESSAGES */}
        {activeTab === 'messages' && (
          <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
            {messages.length === 0 ? (
              <div className="p-10 text-center text-sm text-neutral-500">
                {lang === 'ar' ? 'لا توجد رسائل تواصل واردة.' : 'No contact messages yet.'}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100">
                {messages.map((m) => (
                  <div key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                        <strong className="text-sm text-[#050505]">{m.fullName}</strong>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums" dir="ltr">{m.phone}</span>
                        {m.email && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{m.email}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#A37C28]">
                          {m.status === 'unread'
                            ? lang === 'ar'
                              ? 'غير مقروءة'
                              : 'Unread'
                            : m.status === 'replied'
                              ? lang === 'ar'
                                ? 'تم الرد'
                                : 'Replied'
                              : lang === 'ar'
                                ? 'مقروءة'
                                : 'Read'}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#050505]">{m.subject}</p>
                      <p className="text-sm text-neutral-600 leading-relaxed">{m.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={m.status}
                        onChange={async (e) => {
                          if (!m.id) return;
                          const nextStatus = e.target.value as 'unread' | 'read' | 'replied';
                          await adminUpdateContactStatus(m.id, nextStatus);
                          void logSecurityEvent({
                            eventType: 'admin_action',
                            severity: 'info',
                            actorEmail: user.email || undefined,
                            summaryAr: `تحديث حالة رسالة تواصل (${m.fullName}) إلى ${nextStatus}`,
                            summaryEn: `Updated contact message (${m.fullName}) status to ${nextStatus}`,
                            targetPath: `contact_messages/${m.id}`,
                          });
                          await loadAdminData();
                          onToast('success', lang === 'ar' ? 'تم تحديث حالة الرسالة.' : 'Message status updated.');
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-neutral-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                      >
                        <option value="unread">{lang === 'ar' ? 'غير مقروءة' : 'Unread'}</option>
                        <option value="read">{lang === 'ar' ? 'مقروءة' : 'Read'}</option>
                        <option value="replied">{lang === 'ar' ? 'تم الرد' : 'Replied'}</option>
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!m.id) return;
                          await adminDeleteContactMessage(m.id);
                          void logSecurityEvent({
                            eventType: 'admin_action',
                            severity: 'warning',
                            actorEmail: user.email || undefined,
                            summaryAr: `حذف رسالة تواصل من ${m.fullName}`,
                            summaryEn: `Deleted contact message from ${m.fullName}`,
                            targetPath: `contact_messages/${m.id}`,
                          });
                          await loadAdminData();
                          onToast('success', lang === 'ar' ? 'تم حذف الرسالة.' : 'Deleted.');
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                        aria-label="Delete message"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'programs' && (
          <ProgramsManager lang={lang} programs={programs} onRefresh={loadAdminData} onToast={onToast} />
        )}
        {activeTab === 'offers' && (
          <OffersManager lang={lang} offers={offers} onRefresh={loadAdminData} onToast={onToast} />
        )}
        {activeTab === 'services' && (
          <ServicesManager lang={lang} services={services} onRefresh={loadAdminData} onToast={onToast} />
        )}
        {activeTab === 'destinations' && (
          <DestinationsManager lang={lang} destinations={destinations} onRefresh={loadAdminData} onToast={onToast} />
        )}
        {activeTab === 'faqs' && (
          <FaqManager
            lang={lang}
            faqs={faqs}
            actorEmail={user.email || undefined}
            onRefresh={loadAdminData}
            onToast={onToast}
          />
        )}
        {activeTab === 'ai_assistant' && (
          <AiAssistantAdminTab
            lang={lang}
            aiSettings={aiSettings}
            aiLogs={aiLogs}
            adminEmail={user.email || undefined}
            onRefresh={loadAdminData}
            onToast={onToast}
          />
        )}
        {activeTab === 'images' && (
          <SiteImagesManager lang={lang} images={images} onRefresh={loadAdminData} onToast={onToast} />
        )}
        {activeTab === 'security' && (
          <SecurityCenterTab
            lang={lang}
            adminEmail={user.email || undefined}
            bookings={bookings}
            onToast={onToast}
          />
        )}
        {activeTab === 'settings' && (
          <SiteSettingsManager
            lang={lang}
            settings={settings}
            admins={admins}
            onRefresh={loadAdminData}
            onToast={onToast}
          />
        )}
      </main>

      {/* Booking Detail & Update Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 bg-[#050505]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="w-full max-w-xl bg-white rounded-2xl border border-[#C9982D]/30 p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <p className="font-mono text-xs text-[#A37C28] tabular-nums">{selectedBooking.referenceCode}</p>
                <h3 className="font-display text-lg font-bold text-[#050505]">
                  {selectedBooking.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="text-xs text-neutral-500 hover:text-[#050505]"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-neutral-50 p-4 rounded-xl border border-neutral-200/70">
              <div>
                <span className="text-neutral-500 block">{lang === 'ar' ? 'الهاتف' : 'Phone'}</span>
                <span className="font-mono font-semibold text-[#050505]" dir="ltr">
                  {selectedBooking.countryCode} {selectedBooking.phone}
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block">{lang === 'ar' ? 'الخدمة' : 'Service'}</span>
                <span className="font-semibold text-[#050505]">
                  {lang === 'ar'
                    ? SERVICE_TYPE_LABELS[selectedBooking.serviceType]?.ar
                    : SERVICE_TYPE_LABELS[selectedBooking.serviceType]?.en}
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block">{lang === 'ar' ? 'الانطلاق' : 'Origin'}</span>
                <span className="font-semibold text-[#050505]">{selectedBooking.originCountry}</span>
              </div>
              <div>
                <span className="text-neutral-500 block">{lang === 'ar' ? 'الوجهة' : 'Destination'}</span>
                <span className="font-semibold text-[#050505]">{selectedBooking.destination}</span>
              </div>
              <div>
                <span className="text-neutral-500 block">{lang === 'ar' ? 'تاريخ السفر' : 'Travel Date'}</span>
                <span className="font-mono font-semibold text-[#050505]">{selectedBooking.travelDate}</span>
              </div>
              <div>
                <span className="text-neutral-500 block">{lang === 'ar' ? 'المسافرون' : 'Travelers'}</span>
                <span className="font-mono font-semibold text-[#050505]">
                  {selectedBooking.adultsCount} {lang === 'ar' ? 'بالغ' : 'Adults'} / {selectedBooking.childrenCount}{' '}
                  {lang === 'ar' ? 'أطفال' : 'Children'}
                </span>
              </div>
              {selectedBooking.relatedItemTitle && (
                <div className="col-span-2">
                  <span className="text-neutral-500 block">{lang === 'ar' ? 'العنصر المختار' : 'Selected Item'}</span>
                  <span className="font-semibold text-[#A37C28]">{selectedBooking.relatedItemTitle}</span>
                </div>
              )}
              {selectedBooking.details && (
                <div className="col-span-2">
                  <span className="text-neutral-500 block">{lang === 'ar' ? 'التفاصيل' : 'Notes'}</span>
                  <p className="text-neutral-700 leading-relaxed mt-0.5">{selectedBooking.details}</p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  {lang === 'ar' ? 'تحديث حالة الطلب' : 'Update Request Status'}
                </label>
                <select
                  value={statusDraft}
                  onChange={(e) => setStatusDraft(e.target.value as BookingStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                >
                  {BOOKING_STATUS_ORDER.map((st) => (
                    <option key={st} value={st}>
                      {lang === 'ar' ? BOOKING_STATUS_META[st].ar : BOOKING_STATUS_META[st].en}
                    </option>
                  ))}
                  {!BOOKING_STATUS_ORDER.includes(statusDraft) && BOOKING_STATUS_META[statusDraft] && (
                    <option value={statusDraft}>
                      {lang === 'ar'
                        ? BOOKING_STATUS_META[statusDraft].ar
                        : BOOKING_STATUS_META[statusDraft].en}
                    </option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  {lang === 'ar'
                    ? 'توضيح الحالة للعميل (يظهر في صفحة تتبع الطلب — اختياري)'
                    : 'Customer-Facing Status Note / Reason (Shown in Track Order)'}
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={statusReasonDraft}
                  onChange={(e) => setStatusReasonDraft(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'مثال: بانتظار صورة صفحة الجواز أو تم حجز التذكرة المبدئي...'
                      : 'e.g., Awaiting passport bio page copy or provisional ticket reserved...'
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  {lang === 'ar' ? 'ملاحظات الإدارة الداخلية (سرية للموظفين فقط)' : 'Internal Admin Note (Private)'}
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={async () => {
                  if (!selectedBooking.id) return;
                  await adminDeleteBooking(selectedBooking.id, {
                    referenceCode: selectedBooking.referenceCode,
                    phone: selectedBooking.phone,
                  });
                  void logSecurityEvent({
                    eventType: 'admin_action',
                    severity: 'warning',
                    actorEmail: user.email || undefined,
                    summaryAr: `حذف طلب الحجز ${selectedBooking.referenceCode}`,
                    summaryEn: `Deleted booking request ${selectedBooking.referenceCode}`,
                    targetPath: `bookings/${selectedBooking.id}`,
                  });
                  setSelectedBooking(null);
                  await loadAdminData();
                  onToast('success', lang === 'ar' ? 'تم حذف الطلب.' : 'Booking deleted.');
                }}
                className="text-xs text-red-600 hover:underline"
              >
                {lang === 'ar' ? 'حذف الطلب' : 'Delete Request'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!selectedBooking.id) return;
                  await adminUpdateBooking(
                    selectedBooking.id,
                    {
                      status: statusDraft,
                      statusReason: statusReasonDraft,
                      adminNote: noteDraft,
                    },
                    {
                      referenceCode: selectedBooking.referenceCode,
                      phone: selectedBooking.phone,
                      serviceType: selectedBooking.serviceType,
                      destination: selectedBooking.destination,
                    }
                  );
                  void logSecurityEvent({
                    eventType: 'admin_action',
                    severity: 'info',
                    actorEmail: user.email || undefined,
                    summaryAr: `تحديث حالة الطلب ${selectedBooking.referenceCode} إلى ${BOOKING_STATUS_META[statusDraft]?.ar || statusDraft}`,
                    summaryEn: `Updated booking ${selectedBooking.referenceCode} to ${statusDraft}`,
                    targetPath: `bookings/${selectedBooking.id}`,
                  });
                  setSelectedBooking(null);
                  await loadAdminData();
                  onToast('success', lang === 'ar' ? 'تم تحديث حالة الطلب بنجاح.' : 'Booking updated.');
                }}
                className="px-6 py-2.5 bg-[#050505] border border-[#C9982D] hover:bg-[#141414] hover:border-[#E0B85A] text-[#EDD5A4] hover:text-white text-xs font-bold rounded-lg transition-colors"
              >
                {lang === 'ar' ? 'حفظ التحديث' : 'Save Update'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
