import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BlurFadeText,
  FadeUpSection,
  LUXURY_EASE,
  MagneticButton,
  SplitWordReveal,
} from '../components/MotionPrimitives';
import { FAQ_ITEMS } from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import type { FaqCategory, FaqItem, Language } from '../types';

const FAQ_CATEGORIES: { key: 'all' | FaqCategory; ar: string; en: string }[] = [
  { key: 'all', ar: 'الكل', en: 'All' },
  { key: 'general', ar: 'استفسارات عامة', en: 'General' },
  { key: 'hajj_umrah', ar: 'الحج والعمرة', en: 'Hajj & Umrah' },
  { key: 'flights', ar: 'الطيران', en: 'Flights' },
  { key: 'visas', ar: 'التأشيرات والموافقات', en: 'Visas & Clearances' },
  { key: 'transport', ar: 'النقل الدولي', en: 'Transport' },
];

export const FaqPage: React.FC<{
  lang: Language;
  faqs?: FaqItem[];
  onNavigate: (path: string) => void;
}> = ({ lang, faqs, onNavigate }) => {
  const t = TRANSLATIONS[lang];
  const activeList = faqs && faqs.length > 0 ? faqs : FAQ_ITEMS;
  const [selectedCat, setSelectedCat] = useState<'all' | FaqCategory>('all');
  const [openId, setOpenId] = useState<string>(activeList[0]?.id || '');
  const prefersReduced = useReducedMotion();

  const filteredFaqs = useMemo(() => {
    if (selectedCat === 'all') return activeList;
    return activeList.filter((item) => (item.category || 'general') === selectedCat);
  }, [activeList, selectedCat]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="space-y-4 mb-10">
        <div className="inline-flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#C9982D]" />
          <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
            {lang === 'ar' ? 'إجابات وافية لاستفساراتك' : 'TRAVELER KNOWLEDGE BASE'}
          </span>
        </div>

        <SplitWordReveal
          as="h1"
          text={t.sections.faqTitle}
          immediate
          className="font-display text-3xl sm:text-5xl font-bold text-[#050505] leading-tight"
        />

        <BlurFadeText immediate delay={0.12}>
          <p className="text-base sm:text-lg text-neutral-600">{t.sections.faqSubtitle}</p>
        </BlurFadeText>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {FAQ_CATEGORIES.map((cat) => {
          const active = selectedCat === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedCat(cat.key)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                active
                  ? 'bg-[#050505] border-[#C9982D] text-[#EDD5A4]'
                  : 'bg-white border-neutral-200 text-neutral-700 hover:border-[#C9982D]/60'
              }`}
            >
              {lang === 'ar' ? cat.ar : cat.en}
            </button>
          );
        })}
      </div>

      <FadeUpSection delay={0.1} className="space-y-3.5 mb-14">
        {filteredFaqs.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className={`bg-white border rounded-2xl overflow-hidden transition-colors duration-200 ${
                isOpen ? 'border-[#C9982D]/70 shadow-sm' : 'border-neutral-200 hover:border-neutral-300'
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? '' : item.id)}
                className="w-full px-6 py-4.5 text-start flex items-center justify-between gap-4 font-display text-base font-bold text-[#050505]"
                aria-expanded={isOpen}
              >
                <span>{lang === 'ar' ? item.questionAr : item.questionEn}</span>
                <ChevronDown
                  className={`w-5 h-5 text-[#A37C28] shrink-0 transition-transform duration-300 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: LUXURY_EASE }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-5 text-sm sm:text-base text-neutral-600 leading-relaxed border-t border-neutral-100 pt-3.5">
                      {lang === 'ar' ? item.answerAr : item.answerEn}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </FadeUpSection>

      <FadeUpSection>
        <div className="bg-[#050505] text-white rounded-3xl p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#C9982D]/30">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold mb-1.5">
              {lang === 'ar' ? 'هل لديك استفسار إضافي؟' : 'Still Have Questions?'}
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              {lang === 'ar'
                ? 'فريق مستشاري المسار يسعد بتقديم الإجابة والمساعدة.'
                : 'Our advisors are happy to answer any specific inquiries.'}
            </p>
          </div>
          <MagneticButton
            onClick={() => onNavigate('/contact')}
            className="px-7 py-3 bg-[#050505] border border-[#C9982D] hover:bg-[#C9982D] text-[#EDD5A4] hover:text-[#050505] text-sm font-bold rounded-xl shrink-0 shadow-[0_8px_22px_-8px_rgba(201,152,45,0.4)] transition-all"
          >
            {t.nav.contact}
          </MagneticButton>
        </div>
      </FadeUpSection>
    </div>
  );
};

export const PrivacyPage: React.FC<{ lang: Language }> = ({ lang }) => {
  const t = TRANSLATIONS[lang];
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-6">
      <div className="space-y-3 mb-4">
        <div className="inline-flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#C9982D]" />
          <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
            {lang === 'ar' ? 'الالتزام القانوني والخصوصية' : 'LEGAL & COMPLIANCE'}
          </span>
        </div>
        <SplitWordReveal
          as="h1"
          text={t.footer.privacy}
          immediate
          className="font-display text-3xl sm:text-4xl font-bold text-[#050505]"
        />
      </div>

      <FadeUpSection>
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-9 space-y-5 text-sm sm:text-base text-neutral-700 leading-relaxed shadow-sm">
          {lang === 'ar' ? (
            <>
              <p>
                تلتزم شركة <strong>المسار للسفريات وخدمات الحج والعمرة</strong> بحماية خصوصية بيانات عملائها وزوار موقعها الإلكتروني.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">1. البيانات التي نجمعها</h2>
              <p>
                عند إرسال طلب حجز أو رسالة تواصل، نقوم بجمع البيانات الضرورية فقط لمعالجة طلبك، وتشمل الاسم الكامل، رقم الهاتف، تفاصيل الوجهة، وتواريخ السفر المفضلة.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">2. استخدام وحماية البيانات وتتبع الطلبات</h2>
              <p>
                تُستخدم بياناتك حصرياً للتواصل معك بخصوص طلبات السفر أو الحج والعمرة، ولا يتم عرضها للعامة أو بيعها لأي طرف ثالث، كما يعمل نظام تتبع الطلبات عبر مفتاح مشفّر يربط الرقم المرجعي برقم الهاتف دون كشف أي بيانات لمستخدمين آخرين.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">3. حقوق العميل</h2>
              <p>
                يمكنك التواصل معنا في أي وقت عبر صفحة «تواصل معنا» لطلب تحديث بياناتك أو حذف سجل استفسارك.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">4. خصوصية مساعد المسار الذكي والمحادثات الصوتية</h2>
              <p>
                يعتمد «مساعد المسار الذكي» حصراً على بيانات الخدمات والعروض العامة المنشورة في الموقع، ولا يملك أي صلاحية للاطلاع على حجوزات العملاء الآخرين أو بيانات الإدارة. عند استخدام الميكروفون أو الاستماع الصوتي (حسب اختيارك الصريح)، يُعالج الصوت آنياً لتحويله إلى نص أو نطق دون تخزين أي تسجيلات صوتية أو استخدامها في تدريب نماذج خارجية، كما لا يتم حفظ أي طلب حجز عبر المساعد إلا بعد مراجعتك للملخص والضغط على زر التأكيد والإرسال.
              </p>
            </>
          ) : (
            <>
              <p>
                <strong>Al Masar Travel &amp; Hajj Services</strong> is committed to safeguarding the privacy of every client and website visitor.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">1. Information Collected</h2>
              <p>
                When you submit a booking request or contact inquiry, we collect only the details required to coordinate your request, including your full name, phone number, travel dates, and destination preferences.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">2. Security &amp; Order Tracking Privacy</h2>
              <p>
                Your personal records are restricted strictly to authorized travel administrators. Public order status lookups use a cryptographic reference-phone hash returning status updates with zero personal contact data exposed.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">3. Data Updates &amp; Deletion</h2>
              <p>
                You may contact us at any time via our Contact page to update or remove your inquiry details.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">4. Al Masar Smart Assistant &amp; Voice Privacy</h2>
              <p>
                Our Smart Assistant operates strictly on published public service and offer catalog records and has zero access to other travelers’ bookings or private administrative records. When you explicitly tap the microphone or audio-playback control, voice audio is processed transiently without saving raw recordings or training external models. Booking requests prepared inside chat are submitted only after you explicitly review the summary and click confirm.
              </p>
            </>
          )}
        </div>
      </FadeUpSection>
    </div>
  );
};

export const TermsPage: React.FC<{ lang: Language }> = ({ lang }) => {
  const t = TRANSLATIONS[lang];
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-6">
      <div className="space-y-3 mb-4">
        <div className="inline-flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#C9982D]" />
          <span className="text-xs font-semibold tracking-wider text-[#A37C28]">
            {lang === 'ar' ? 'الضوابط والشروط المعتمدة' : 'TERMS & SERVICE POLICY'}
          </span>
        </div>
        <SplitWordReveal
          as="h1"
          text={t.footer.terms}
          immediate
          className="font-display text-3xl sm:text-4xl font-bold text-[#050505]"
        />
      </div>

      <FadeUpSection>
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-9 space-y-5 text-sm sm:text-base text-neutral-700 leading-relaxed shadow-sm">
          {lang === 'ar' ? (
            <>
              <h2 className="font-display text-lg font-bold text-[#050505]">1. طبيعة طلبات الحجز الإلكترونية</h2>
              <p>
                يُعد إرسال نموذج الحجز عبر الموقع طلباً رسمياً للدراسة والتنسيق. لا يترتب على إرسال الطلب إصدار تذاكر نهائية أو تأكيد أسعار إلا بعد مراجعة التوافر الفعلي مع مزودي الخدمة وإبلاغ العميل وموافقته.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">2. التأشيرات والموافقات الأمنية والأسعار</h2>
              <p>
                تخضع قرارات إصدار التأشيرات والموافقات الأمنية للجهات الرسمية المختصة دون وعود مسبقة، كما تخضع برامج الحج والعمرة وعروض السفر للتوافر الموسمي وتُعتمد تكلفتها عند التأكيد الفعلي.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">3. مسؤولية المسافر</h2>
              <p>
                يتحمل المسافر مسؤولية التأكد من صلاحية جواز السفر ودقة البيانات المقدمة ومطابقتها للوثائق الرسمية.
              </p>
            </>
          ) : (
            <>
              <h2 className="font-display text-lg font-bold text-[#050505]">1. Booking Inquiry Policy</h2>
              <p>
                Submitting a booking form constitutes an official inquiry for advisor review. Final ticket issuance, confirmed hotel allocations, and binding prices occur only after live availability verification and client approval.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">2. Clearances, Visas &amp; Pricing</h2>
              <p>
                Visa and security clearance decisions remain strictly with the relevant official authorities. Final package and ticket pricing is confirmed only after live availability checks.
              </p>
              <h2 className="font-display text-lg font-bold text-[#050505]">3. Traveler Documentation</h2>
              <p>
                Travelers are responsible for ensuring passport validity and accuracy of personal details matching official travel documents.
              </p>
            </>
          )}
        </div>
      </FadeUpSection>
    </div>
  );
};
