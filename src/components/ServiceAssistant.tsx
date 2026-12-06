import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  Compass,
  FileCheck2,
  Plane,
  RotateCcw,
  Stamp,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { FadeUpSection, LUXURY_EASE } from './MotionPrimitives';
import type { BookingPrefill, Language, ServiceBookingType } from '../types';

interface ServiceAssistantProps {
  lang: Language;
  onBookWithPrefill: (prefill: BookingPrefill) => void;
  onNavigate: (path: string) => void;
}

type GoalKey = 'pilgrimage' | 'flight' | 'visa' | 'transport' | 'clearance';

interface Recommendation {
  serviceType: ServiceBookingType;
  servicePath: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  relatedItemTitleAr: string;
  relatedItemTitleEn: string;
  destinationAr?: string;
  destinationEn?: string;
}

const GOALS: {
  key: GoalKey;
  labelAr: string;
  labelEn: string;
  subAr: string;
  subEn: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    key: 'pilgrimage',
    labelAr: 'رحلة حج أو عمرة',
    labelEn: 'Hajj or Umrah Journey',
    subAr: 'تأشيرات، سكن الحرمين، تنقلات',
    subEn: 'Visas, Haramain stays & transfers',
    icon: Compass,
  },
  {
    key: 'flight',
    labelAr: 'تذاكر طيران',
    labelEn: 'Airline Tickets',
    subAr: 'الخطوط اليمنية أو الطيران العالمي',
    subEn: 'Yemenia Airways & global flights',
    icon: Plane,
  },
  {
    key: 'visa',
    labelAr: 'تأشيرة عمل أو زيارة عائلية',
    labelEn: 'Work or Family Visit Visa',
    subAr: 'تجهيز ومراجعة ملف التأشيرة',
    subEn: 'Document review & file submission',
    icon: Stamp,
  },
  {
    key: 'transport',
    labelAr: 'حجز باص نقل دولي',
    labelEn: 'International Coach Bus',
    subAr: 'رحلات برية ومواعيد الانطلاق',
    subEn: 'Overland routes & schedules',
    icon: Bus,
  },
  {
    key: 'clearance',
    labelAr: 'موافقة أمنية (مصر / الأردن)',
    labelEn: 'Security Clearance (Egypt / Jordan)',
    subAr: 'استفسار وتنسيق الموافقات الخاصة',
    subEn: 'Special travel clearance inquiries',
    icon: FileCheck2,
  },
];

const SUB_CHOICES: Record<
  GoalKey,
  { id: string; labelAr: string; labelEn: string; rec: Recommendation }[]
> = {
  pilgrimage: [
    {
      id: 'umrah-program',
      labelAr: 'برنامج عمرة شامل التأشيرة والسكن',
      labelEn: 'Full Umrah program (visa & hotel)',
      rec: {
        serviceType: 'umrah',
        servicePath: '/hajj-umrah',
        titleAr: 'القسم الأنسب: تأشيرات وبرامج العمرة المتكاملة',
        titleEn: 'Recommended: Integrated Umrah Programs & Visas',
        descAr: 'يتيح لك هذا المسار تحديد موعد سفرك المتوقع وعدد المرافقين لنرتب لك خيارات الفنادق القريبة من الحرمين والتنقلات.',
        descEn: 'Choose your travel window and group size so our advisors align Haramain hotels and transfers.',
        relatedItemTitleAr: 'تأشيرات وبرامج الحج والعمرة',
        relatedItemTitleEn: 'Hajj & Umrah Visas & Programs',
        destinationAr: 'مكة المكرمة والمدينة المنورة',
        destinationEn: 'Makkah & Madinah',
      },
    },
    {
      id: 'hajj-program',
      labelAr: 'تسجيل واستفسار برامج الحج',
      labelEn: 'Hajj program coordination & inquiry',
      rec: {
        serviceType: 'hajj',
        servicePath: '/hajj-umrah',
        titleAr: 'القسم الأنسب: برامج الحج وتنسيق المناسك',
        titleEn: 'Recommended: Official Hajj Coordination',
        descAr: 'توثيق بيانات الراغبين في الحج لمتابعة الاشتراطات الرسمية ومواعيد التسجيل والترتيبات السكنية.',
        descEn: 'Record pilgrim inquiries to coordinate official seasonal schedules, hospitality, and transport.',
        relatedItemTitleAr: 'برنامج الحج وتنسيق المناسك',
        relatedItemTitleEn: 'Hajj Coordination Program',
        destinationAr: 'مكة المكرمة والمشاعر المقدسة',
        destinationEn: 'Makkah & Holy Sites',
      },
    },
  ],
  flight: [
    {
      id: 'yemenia-flight',
      labelAr: 'تذاكر الخطوط الجوية اليمنية',
      labelEn: 'Yemenia Airways flights',
      rec: {
        serviceType: 'flight',
        servicePath: '/services/yemenia-airways-tickets',
        titleAr: 'القسم الأنسب: تذاكر الخطوط الجوية اليمنية',
        titleEn: 'Recommended: Yemenia Airways Ticketing Desk',
        descAr: 'التحقق المباشر من التوافر الفعلي للمقاعد على مسارات الخطوط الجوية اليمنية وتأكيد السعر المعتمد.',
        descEn: 'Live seat verification across Yemenia Airways destinations with confirmed schedule options.',
        relatedItemTitleAr: 'تذاكر الخطوط الجوية اليمنية',
        relatedItemTitleEn: 'Yemenia Airways Tickets',
      },
    },
    {
      id: 'global-flight',
      labelAr: 'مبيعات تذاكر الطيران حول العالم',
      labelEn: 'Worldwide airline tickets',
      rec: {
        serviceType: 'flight',
        servicePath: '/services/global-flight-tickets',
        titleAr: 'القسم الأنسب: مبيعات تذاكر الطيران الدولية',
        titleEn: 'Recommended: Worldwide Flight Reservations',
        descAr: 'ترتيب رحلات الذهاب والعودة والوجهات المتعددة عبر مختلف شركات الطيران الإقليمية والدولية.',
        descEn: 'Global one-way, round-trip, and multi-city airfares tailored to your schedule.',
        relatedItemTitleAr: 'مبيعات تذاكر الطيران حول العالم',
        relatedItemTitleEn: 'Global Flight Ticketing',
      },
    },
  ],
  visa: [
    {
      id: 'work-visa',
      labelAr: 'تأشيرة عمل',
      labelEn: 'Employment / Work Visa',
      rec: {
        serviceType: 'visa',
        servicePath: '/services/work-visas',
        titleAr: 'القسم الأنسب: قسم تأشيرات العمل',
        titleEn: 'Recommended: Employment Visa Documentation Desk',
        descAr: 'تدقيق الأوراق والمستندات المطلوبة وتجهيز ملف تأشيرة العمل وفق متطلبات الجهات المختصة.',
        descEn: 'Thorough verification of employment visa documents and submission preparation.',
        relatedItemTitleAr: 'تأشيرات العمل',
        relatedItemTitleEn: 'Work Visas',
      },
    },
    {
      id: 'family-visit',
      labelAr: 'تأشيرة زيارة عائلية',
      labelEn: 'Family Visit Visa',
      rec: {
        serviceType: 'visa',
        servicePath: '/services/family-visit-visas',
        titleAr: 'القسم الأنسب: قسم تأشيرات الزيارات العائلية',
        titleEn: 'Recommended: Family Visit Visa Coordination',
        descAr: 'مراجعة بيانات الدعوة والجوازات وترتيب متطلبات ملف الزيارة العائلية مع إمكانية تنسيق السفر.',
        descEn: 'Structured check of family invitation records and accompanying travel arrangements.',
        relatedItemTitleAr: 'تأشيرات الزيارات العائلية',
        relatedItemTitleEn: 'Family Visit Visas',
      },
    },
  ],
  transport: [
    {
      id: 'bus-booking',
      labelAr: 'حجز مقاعد أو الاستعلام عن مواعيد الرحلات',
      labelEn: 'Reserve coach seats or check departure schedules',
      rec: {
        serviceType: 'transport',
        servicePath: '/services/international-bus-transport',
        titleAr: 'القسم الأنسب: حجز باصات النقل الدولية',
        titleEn: 'Recommended: International Coach Bus Reservations',
        descAr: 'حجز باصات النقل الدولية للأفراد والعائلات وتأكيد مواعيد التحرك ونقاط التجمع المتاحة.',
        descEn: 'Confirm overland coach timetables, pickup points, and seat availability for individuals or families.',
        relatedItemTitleAr: 'حجز باصات النقل الدولية',
        relatedItemTitleEn: 'International Coach Bus Booking',
      },
    },
  ],
  clearance: [
    {
      id: 'egypt-jordan-clearance',
      labelAr: 'السفر إلى جمهورية مصر العربية أو المملكة الأردنية الهاشمية',
      labelEn: 'Clearance inquiry for Egypt or Jordan travel',
      rec: {
        serviceType: 'security_approval',
        servicePath: '/services/security-approvals-egypt-jordan',
        titleAr: 'القسم الأنسب: الموافقات الأمنية (مصر والأردن)',
        titleEn: 'Recommended: Egypt & Jordan Security Clearances',
        descAr: 'استقبال استفسارات الموافقات الأمنية لمصر والأردن وتدقيق المستندات وفق الأنظمة المعتمدة دون وعود مسبقة.',
        descEn: 'Structured documentation intake and follow-up for Egypt and Jordan travel clearances.',
        relatedItemTitleAr: 'الموافقات الأمنية لجمهورية مصر العربية والمملكة الأردنية الهاشمية',
        relatedItemTitleEn: 'Security Clearances for Egypt & Jordan',
      },
    },
  ],
};

export const ServiceAssistant: React.FC<ServiceAssistantProps> = ({
  lang,
  onBookWithPrefill,
  onNavigate,
}) => {
  const [selectedGoal, setSelectedGoal] = useState<GoalKey | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const prefersReduced = useReducedMotion();
  const ArrowDir = lang === 'ar' ? ArrowLeft : ArrowRight;

  const activeSubs = selectedGoal ? SUB_CHOICES[selectedGoal] : [];
  const chosenOption = activeSubs.find((s) => s.id === selectedSubId) || null;

  const handleSelectGoal = (key: GoalKey) => {
    setSelectedGoal(key);
    const subs = SUB_CHOICES[key];
    setSelectedSubId(subs.length === 1 ? subs[0].id : null);
  };

  return (
    <FadeUpSection className="bg-[#050505] text-white border border-[#C9982D]/30 rounded-3xl p-6 sm:p-10 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 w-72 h-72 rounded-full bg-[#C9982D]/10 blur-3xl"
      />

      <div className="relative z-10 max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-[#E0B85A]">
              <span className="h-[1px] w-6 bg-[#C9982D]" />
              <span>{lang === 'ar' ? 'مرشد الخدمات الذكي' : 'SMART SERVICE GUIDE'}</span>
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {lang === 'ar' ? 'ما الخدمة التي تبحث عنها؟' : 'Which Service Are You Looking For?'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300">
              {lang === 'ar'
                ? 'اختر وجهتك أو معاملتك في خطوتين لنوجّهك مباشرة إلى القسم المناسب ونجهّز نموذج طلبك.'
                : 'Select your travel goal below to be guided straight to the right service division and pre-configured request form.'}
            </p>
          </div>

          {selectedGoal && (
            <button
              type="button"
              onClick={() => {
                setSelectedGoal(null);
                setSelectedSubId(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EDD5A4] hover:text-white self-start sm:self-auto shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'إعادة الاختيار' : 'Start Over'}</span>
            </button>
          )}
        </div>

        {/* Step 1: Primary Goal Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {GOALS.map((g) => {
            const Icon = g.icon;
            const active = selectedGoal === g.key;
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => handleSelectGoal(g.key)}
                className={`p-4 rounded-2xl border text-start transition-all duration-200 flex flex-col gap-2.5 ${
                  active
                    ? 'bg-[#141414] border-[#C9982D] shadow-[0_8px_24px_-10px_rgba(201,152,45,0.45)]'
                    : 'bg-white/[0.03] border-white/10 hover:border-[#C9982D]/50 hover:bg-white/[0.06]'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                    active
                      ? 'bg-[#C9982D] border-[#C9982D] text-[#050505]'
                      : 'bg-[#0A0A0A] border-[#C9982D]/30 text-[#EDD5A4]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-white leading-snug">
                    {lang === 'ar' ? g.labelAr : g.labelEn}
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                    {lang === 'ar' ? g.subAr : g.subEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Step 2: Sub-question if multiple choices */}
        {selectedGoal && activeSubs.length > 1 && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            className="pt-2 space-y-2.5"
          >
            <p className="text-xs font-semibold text-[#EDD5A4]">
              {lang === 'ar' ? 'حدّد الخيار الأدق لاحتياجك:' : 'Select the closest option:'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeSubs.map((sub) => {
                const active = selectedSubId === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubId(sub.id)}
                    className={`px-4 py-3 rounded-xl border text-start text-sm font-semibold transition-all ${
                      active
                        ? 'bg-[#C9982D] border-[#C9982D] text-[#050505]'
                        : 'bg-white/[0.04] border-white/15 text-neutral-200 hover:border-[#C9982D]/60'
                    }`}
                  >
                    {lang === 'ar' ? sub.labelAr : sub.labelEn}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Result Recommendation Card */}
        {chosenOption && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
            className="p-5 sm:p-6 rounded-2xl bg-[#111111] border border-[#C9982D]/50 flex flex-col md:flex-row md:items-center justify-between gap-5"
          >
            <div className="space-y-1.5 max-w-2xl">
              <h3 className="font-display text-lg font-bold text-[#EDD5A4]">
                {lang === 'ar' ? chosenOption.rec.titleAr : chosenOption.rec.titleEn}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {lang === 'ar' ? chosenOption.rec.descAr : chosenOption.rec.descEn}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onBookWithPrefill({
                    serviceType: chosenOption.rec.serviceType,
                    relatedItemTitle:
                      lang === 'ar'
                        ? chosenOption.rec.relatedItemTitleAr
                        : chosenOption.rec.relatedItemTitleEn,
                    destination:
                      lang === 'ar'
                        ? chosenOption.rec.destinationAr || ''
                        : chosenOption.rec.destinationEn || '',
                  })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C9982D] hover:bg-[#E0B85A] text-[#050505] text-xs sm:text-sm font-bold rounded-xl transition-colors"
              >
                <span>{lang === 'ar' ? 'ابدأ الطلب الآن' : 'Start Request'}</span>
                <ArrowDir className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(chosenOption.rec.servicePath)}
                className="px-4 py-2.5 border border-white/25 hover:border-[#C9982D] text-xs font-semibold text-white rounded-xl transition-colors"
              >
                {lang === 'ar' ? 'عرض تفاصيل القسم' : 'View Division'}
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </FadeUpSection>
  );
};
