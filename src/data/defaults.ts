import type {
  AiAssistantSettings,
  BookingStatus,
  Destination,
  FaqItem,
  HajjUmrahProgram,
  ServiceBookingType,
  ServiceCategoryKey,
  ServiceCategoryMeta,
  ServiceOfferCategory,
  SiteImage,
  SiteSettings,
  TravelOffer,
  TravelService,
} from '../types.js';

export const GENERATED_IMAGES = {
  heroMakkah: '/src/assets/images/hero_makkah_haram_1796555503914.jpg',
  luxuryAviation: '/src/assets/images/luxury_aviation_flight_1796555504717.jpg',
  madinahNabawi: '/src/assets/images/madinah_nabawi_mosque_1796555504660.jpg',
  luxuryHotelSuite: '/src/assets/images/luxury_hotel_suite_1796555505366.jpg',
  destinationBosphorus: '/src/assets/images/destination_bosphorus_view_1796555505254.jpg',
  vipTransfer: '/src/assets/images/vip_executive_transfer_1796555505621.jpg',
  passportsVisasDesk: '/src/assets/images/passports_visas_desk_1796561458154.jpg',
  internationalAirportHub: '/src/assets/images/international_airport_hub_1796561458957.jpg',
  yemeniaAirliner: '/src/assets/images/yemenia_airliner_flight_1796561458548.jpg',
  internationalCoachBus: '/src/assets/images/international_coach_bus_1796561458558.jpg',
  egyptJordanTravel: '/src/assets/images/egypt_jordan_travel_1796561460535.jpg',
} as const;

export const OFFICIAL_CONTACTS = {
  saudiPhone: '+966556053502',
  saudiWhatsapp: '+966556053502',
  yemenPhone: '+967771892469',
  yemenWhatsapp: '+967771892469',
} as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  companyNameAr: 'المسار للسفريات وخدمات الحج والعمرة',
  companyNameEn: 'AL MASAR TRAVEL & HAJJ SERVICES',
  heroTitleAr: 'أهلاً وسهلاً بك في المسار',
  heroTitleEn: 'Welcome to Al Masar',
  heroSubtitleAr:
    'نسعد بخدمتك، ونرافقك في رحلتك نحو تجربة سفر أكثر سهولة وراحة',
  heroSubtitleEn:
    'We are delighted to serve you and accompany your journey toward a smoother, more comfortable travel experience.',
  heroImageUrl: GENERATED_IMAGES.internationalAirportHub,
  aboutTextAr:
    'المسار للسفريات وخدمات الحج والعمرة؛ شريكك الموثوق لخدمات السفر المتكاملة. نعمل على تيسير طلبات الحج والعمرة والتأشيرات وحجوزات الطيران والنقل الدولي والموافقات الخاصة بوضوح واهتمام شخصي في كل خطوة.',
  aboutTextEn:
    'Al Masar Travel & Hajj Services is your trusted destination for integrated travel care. We facilitate Hajj and Umrah programs, visas, air ticketing, international coach transport, and specialized clearances with transparency and dedicated personal support.',
  visionAr: 'أن نكون الخيار الأكثر موثوقية ووضوحاً لخدمات السفر والحج والعمرة والنقل الدولي.',
  visionEn: 'To be the most trusted and transparent partner for travel, Hajj, Umrah, and international transport.',
  missionAr:
    'تقديم خدمات سفر منظمة وتجربة تقديم طلبات سهلة تقوم على العناية بالعميل والدقة وسرعة التواصل.',
  missionEn:
    'To provide well-organized travel services and an effortless request experience centered on client care, accuracy, and responsive communication.',
  valuesAr: 'المصداقية، الشفافية، جودة المتابعة، الاهتمام بالمسافر، والالتزام.',
  valuesEn: 'Credibility, Transparency, Attentive Follow-up, Traveler Care, and Commitment.',
  phone: OFFICIAL_CONTACTS.saudiPhone,
  whatsapp: OFFICIAL_CONTACTS.saudiWhatsapp,
  phoneSaudi: OFFICIAL_CONTACTS.saudiPhone,
  whatsappSaudi: OFFICIAL_CONTACTS.saudiWhatsapp,
  phoneYemen: OFFICIAL_CONTACTS.yemenPhone,
  whatsappYemen: OFFICIAL_CONTACTS.yemenWhatsapp,
  email: '',
  addressAr: 'المملكة العربية السعودية · الجمهورية اليمنية',
  addressEn: 'Saudi Arabia · Yemen',
  workingHoursAr: 'خدمة متابعة الطلبات والاستفسارات يومياً',
  workingHoursEn: 'Daily request coordination and customer support',
  socialInstagram: '',
  socialX: '',
  socialFacebook: '',
  socialSnapchat: '',
  timezone: 'Asia/Riyadh',
  clockFormat: '12h',
};

export const SERVICE_CATEGORIES: ServiceCategoryMeta[] = [
  {
    key: 'hajj-umrah-visas',
    titleAr: 'الحج والعمرة والتأشيرات',
    titleEn: 'Hajj, Umrah & Visas',
    subtitleAr: 'القسم الأول',
    subtitleEn: 'Division 01',
    descriptionAr:
      'تأشيرات وبرامج الحج والعمرة، وتأشيرات العمل، وتأشيرات الزيارات العائلية مع تنظيم دقيق للمستندات ومتابعة الطلبات خطوة بخطوة.',
    descriptionEn:
      'Hajj & Umrah visas and programs, employment visas, and family visit visas supported by structured documentation and attentive follow-up.',
    imageUrl: GENERATED_IMAGES.heroMakkah,
    secondaryImageUrl: GENERATED_IMAGES.passportsVisasDesk,
    defaultBookingType: 'umrah',
  },
  {
    key: 'flight-tickets',
    titleAr: 'تذاكر الطيران',
    titleEn: 'Flight Tickets',
    subtitleAr: 'القسم الثاني',
    subtitleEn: 'Division 02',
    descriptionAr:
      'حجز وتنسيق تذاكر الخطوط الجوية اليمنية ومبيعات تذاكر الطيران حول العالم عبر مختلف شركات الطيران والوجهات الدولية.',
    descriptionEn:
      'Issuing and coordinating Yemenia Airways tickets alongside global airline reservations across regional and international destinations.',
    imageUrl: GENERATED_IMAGES.internationalAirportHub,
    secondaryImageUrl: GENERATED_IMAGES.yemeniaAirliner,
    defaultBookingType: 'flight',
  },
  {
    key: 'international-transport',
    titleAr: 'النقل الدولي',
    titleEn: 'International Transport',
    subtitleAr: 'القسم الثالث',
    subtitleEn: 'Division 03',
    descriptionAr:
      'حجز باصات النقل الدولية والاستعلام عن مواعيد الرحلات البرية والمسارات الإقليمية بمقاعد مريحة ومتابعة منظمة.',
    descriptionEn:
      'International coach bus reservations, overland route coordination, and departure schedule inquiries with responsive support.',
    imageUrl: GENERATED_IMAGES.internationalCoachBus,
    defaultBookingType: 'transport',
  },
  {
    key: 'special-approvals',
    titleAr: 'الموافقات والخدمات الخاصة',
    titleEn: 'Security Clearances & Special Services',
    subtitleAr: 'القسم الرابع',
    subtitleEn: 'Division 04',
    descriptionAr:
      'تنسيق وتقديم استفسارات الموافقات الأمنية الخاصة بالسفر إلى جمهورية مصر العربية والمملكة الأردنية الهاشمية وفق الضوابط المعتمدة.',
    descriptionEn:
      'Dedicated coordination and inquiry intake for travel security clearances to the Arab Republic of Egypt and the Hashemite Kingdom of Jordan.',
    imageUrl: GENERATED_IMAGES.egyptJordanTravel,
    defaultBookingType: 'security_approval',
  },
];

export const DEFAULT_SERVICES: TravelService[] = [
  {
    id: 'hajj-umrah-visas-programs',
    slug: 'hajj-umrah-visas-programs',
    category: 'hajj-umrah-visas',
    titleAr: 'تأشيرات وبرامج الحج والعمرة',
    titleEn: 'Hajj & Umrah Visas & Programs',
    shortDescAr:
      'تنسيق تأشيرات وبرامج الحج والعمرة في مكة المكرمة والمدينة المنورة بخيارات إقامة وتنقل مصممة لراحة ضيوف الرحمن.',
    shortDescEn:
      'Coordination of Hajj and Umrah visas and programs in Makkah and Madinah with curated stays and organized transport.',
    fullDescAr:
      'نتولى تنسيق متطلبات تأشيرات وبرامج الحج والعمرة للأفراد والعائلات والمجموعات، مع ترتيب خيارات السكن القريبة من المسجد الحرام والمسجد النبوي والتنقلات المنظمة، مع متابعة الإجراءات الرسمية وفق الضوابط المعتمدة.',
    fullDescEn:
      'We coordinate Hajj and Umrah visas and full pilgrimage programs for individuals, families, and groups, matching your preferred travel window with accommodations near the Two Holy Mosques and organized transfers.',
    imageUrl: GENERATED_IMAGES.heroMakkah,
    bookingType: 'umrah',
    featuresAr: [
      'متابعة إجراءات تأشيرات وبرامج العمرة والحج وفق الأنظمة المعتمدة',
      'خيارات إقامة متنوعة في مكة المكرمة والمدينة المنورة',
      'تنسيق الاستقبال والتنقلات الداخلية والموسمية',
      'متابعة مستمرة للطلب من لحظة التقديم حتى السفر',
    ],
    featuresEn: [
      'Structured coordination of Umrah and Hajj program requirements',
      'Curated hospitality choices in Makkah and Madinah',
      'Airport meet-and-greet and organized ground transport',
      'Continuous advisor follow-up from inquiry through departure',
    ],
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'work-visas',
    slug: 'work-visas',
    category: 'hajj-umrah-visas',
    titleAr: 'تأشيرات العمل',
    titleEn: 'Work Visas',
    shortDescAr:
      'مساعدة مهنية في مراجعة وتجهيز ملفات تأشيرات العمل وترتيب المستندات المطلوبة وفق متطلبات الجهات المختصة.',
    shortDescEn:
      'Professional assistance preparing employment visa documentation and organizing submission requirements in line with official regulations.',
    fullDescAr:
      'نساعد المتقدمين في تدقيق المستندات المطلوبة لملفات تأشيرات العمل وتنظيم خطوات التقديم والمواعيد بوضوح وشفافية، دون أي وعود غير موثقة بالإصدار حيث تخضع الموافقات النهائية للجهات الرسمية المختصة.',
    fullDescEn:
      'We guide applicants through verifying required paperwork and organizing employment visa application files cleanly and transparently. Final visa decisions remain strictly subject to the issuing authorities.',
    imageUrl: GENERATED_IMAGES.passportsVisasDesk,
    bookingType: 'visa',
    featuresAr: [
      'مراجعة وتدقيق قائمة المستندات المطلوبة قبل التقديم',
      'تنسيق ملف السفر وتوجيه المتقدم بالخطوات الرسمية الصحيحة',
      'متابعة حالة الطلب وتحديثاتها عبر فريق المكتب',
      'شفافية تامة في توضيح الضوابط والمتطلبات لكل دولة',
    ],
    featuresEn: [
      'Thorough review of required documents before submission',
      'Structured file preparation and procedural orientation',
      'Consistent status updates from our documentation desk',
      'Clear communication of official destination requirements',
    ],
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'family-visit-visas',
    slug: 'family-visit-visas',
    category: 'hajj-umrah-visas',
    titleAr: 'تأشيرات الزيارات العائلية',
    titleEn: 'Family Visit Visas',
    shortDescAr:
      'ترتيب ملفات وطلبات تأشيرات الزيارات العائلية للعائلات والأقارب مع متابعة المتطلبات الرسمية وتجهيز السفر.',
    shortDescEn:
      'Coordinating family visit visa files and travel preparations for families with clear documentation guidance.',
    fullDescAr:
      'نقدم خدمة مساندة للعائلات في تجهيز مستندات تأشيرات الزيارات العائلية ومراجعة بيانات الدعوة والجوازات وتنسيق ترتيبات السفر المرافقة، مع التزام كامل بالأنظمة الرسمية المعتمدة في جهات الاختصاص.',
    fullDescEn:
      'We support families in organizing documents, verifying invitation and passport details, and coordinating accompanying travel bookings for family visit visas in accordance with official regulations.',
    imageUrl: GENERATED_IMAGES.madinahNabawi,
    bookingType: 'visa',
    featuresAr: [
      'مراجعة بيانات الدعوة وجوازات السفر بدقة قبل التقديم',
      'توضيح المتطلبات الرسمية اللازمة لملف الزيارة العائلية',
      'إمكانية تنسيق تذاكر الطيران أو النقل المصاحب عند الطلب',
      'تواصل سهل ومباشر مع مستشار الخدمة طوال فترة المعاملة',
    ],
    featuresEn: [
      'Careful verification of invitation details and passport records',
      'Clear checklist of official family visit documentation',
      'Optional coordination of accompanying flights or transport',
      'Direct advisor communication throughout processing',
    ],
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'yemenia-airways-tickets',
    slug: 'yemenia-airways-tickets',
    category: 'flight-tickets',
    titleAr: 'تذاكر الخطوط الجوية اليمنية',
    titleEn: 'Yemenia Airways Tickets',
    shortDescAr:
      'حجز وتنسيق تذاكر رحلات الخطوط الجوية اليمنية مع متابعة الجداول المتاحة وتأكيد المسارات والمقاعد.',
    shortDescEn:
      'Booking and itinerary coordination for Yemenia Airways flights with live schedule checks and reservation support.',
    fullDescAr:
      'نوفر خدمة مخصصة لطلبات حجز تذاكر الخطوط الجوية اليمنية بمختلف مساراتها، مع التحقق المباشر من التوافر الفعلي للرحلات والأوزان والدرجات وتزويد العميل بالخيارات المؤكدة قبل الإصدار.',
    fullDescEn:
      'Dedicated ticketing desk for Yemenia Airways routes, verifying live seat availability, baggage allowances, and confirmed schedules before issuing any ticket.',
    imageUrl: GENERATED_IMAGES.yemeniaAirliner,
    bookingType: 'flight',
    featuresAr: [
      'تغطية مسارات الرحلات المتاحة على الخطوط الجوية اليمنية',
      'فحص مباشر لتوافر المقاعد وتواريخ السفر المطلوبة',
      'دعم ومتابعة تعديلات الحجز والاستفسارات المرتبطة بالرحلة',
      'اعتماد التسعير الفعلي المؤكد عند التواصل دون أسعار تقديرية وهمية',
    ],
    featuresEn: [
      'Coverage across available Yemenia Airways destinations',
      'Live verification of seat inventory and preferred dates',
      'Support for itinerary adjustments and flight inquiries',
      'Transparent live fare confirmation without fabricated estimates',
    ],
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'global-flight-tickets',
    slug: 'global-flight-tickets',
    category: 'flight-tickets',
    titleAr: 'مبيعات تذاكر الطيران حول العالم',
    titleEn: 'Global Flight Ticketing',
    shortDescAr:
      'مبيعات وحجز تذاكر الطيران الدولية على مختلف شركات الطيران حول العالم ذهاباً وعودة أو متعددة الوجهات.',
    shortDescEn:
      'International air ticketing across global carriers for one-way, round-trip, and multi-destination itineraries.',
    fullDescAr:
      'ننسق حجوزات تذاكر الطيران لمختلف العواصم والوجهات العالمية عبر شبكة واسعة من شركات الطيران الإقليمية والدولية، مع موازنة أوقات الترانزيت ودرجات السفر لتناسب الأفراد والعائلات ورجال الأعمال.',
    fullDescEn:
      'We arrange international airline reservations to destinations worldwide across leading regional and global carriers, optimizing connection times and cabin options for solo, family, and corporate travelers.',
    imageUrl: GENERATED_IMAGES.internationalAirportHub,
    bookingType: 'flight',
    featuresAr: [
      'حجوزات دولية على مختلف شركات الطيران العالمية والإقليمية',
      'تخطيط مسارات الترانزيت المريحة والرحلات متعددة المحطات',
      'خيارات الدرجة السياحية ودرجة رجال الأعمال والأولى',
      'تأكيد التوافر الفعلي والأسعار المعتمدة مباشرة مع المسافر',
    ],
    featuresEn: [
      'Worldwide reservations across international and regional airlines',
      'Optimized transit routing and multi-city itinerary planning',
      'Economy, Business, and First Class cabin selections',
      'Direct verification of live fares and schedules prior to issuance',
    ],
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'international-bus-transport',
    slug: 'international-bus-transport',
    category: 'international-transport',
    titleAr: 'حجز باصات النقل الدولية',
    titleEn: 'International Coach Bus Booking',
    shortDescAr:
      'حجز باصات النقل الدولية والاستعلام عن مواعيد الانطلاق ومسارات السفر البري بين المدن والدول.',
    shortDescEn:
      'Booking international overland coach bus trips with schedule inquiries and coordinated departure support.',
    fullDescAr:
      'نوفر خدمة حجز باصات النقل الدولية والاستفسار عن مواعيد الرحلات البرية المتاحة ونقاط الانطلاق والوصول للأفراد والعائلات، مع متابعة تأكيد المقاعد وتوضيح متطلبات السفر البري اللازمة قبل موعد التحرك.',
    fullDescEn:
      'We assist travelers and families in booking international coach bus journeys, checking departure timetables, pickup hubs, and seating availability while clarifying overland travel guidelines prior to departure.',
    imageUrl: GENERATED_IMAGES.internationalCoachBus,
    bookingType: 'transport',
    featuresAr: [
      'تنسيق حجوزات المقاعد على باصات النقل الدولية المجهزة',
      'توضيح مواعيد الانطلاق ونقاط التجمع ومسار الرحلة',
      'إمكانية الحجز للأفراد والعائلات وتنسيق المجموعات',
      'استجابة سريعة للاستفسارات وتأكيدات التوافر عبر الواتساب أو الموقع',
    ],
    featuresEn: [
      'Seat booking coordination on equipped international coaches',
      'Clear departure timetables, pickup points, and route details',
      'Individual, family, and group seating arrangements',
      'Responsive schedule and availability checks via form or WhatsApp',
    ],
    isActive: true,
    sortOrder: 6,
  },
  {
    id: 'security-approvals-egypt-jordan',
    slug: 'security-approvals-egypt-jordan',
    category: 'special-approvals',
    titleAr: 'الموافقات الأمنية لجمهورية مصر العربية والمملكة الأردنية الهاشمية',
    titleEn: 'Security Clearances for Egypt & Jordan',
    shortDescAr:
      'خدمة تنسيق طلبات واستفسارات الموافقات الأمنية الخاصة بالسفر إلى جمهورية مصر العربية والمملكة الأردنية الهاشمية.',
    shortDescEn:
      'Dedicated inquiry intake and documentation coordination for travel security clearances to Egypt and Jordan.',
    fullDescAr:
      'نقدم إرشاداً واضحاً واستقبالاً منظماً لطلبات واستفسارات الموافقات الأمنية الخاصة بالسفر إلى جمهورية مصر العربية والمملكة الأردنية الهاشمية، مع تدقيق البيانات والمستندات المطلوبة للتقديم وتوضيح مسار المتابعة بكل شفافية، مع التأكيد أن قرار الموافقة النهائية يعود حصراً للجهات الرسمية المختصة.',
    fullDescEn:
      'We provide structured intake, document verification, and transparent guidance for security clearance inquiries required for travel to the Arab Republic of Egypt and the Hashemite Kingdom of Jordan. Final clearance approval rests solely with the respective official authorities.',
    imageUrl: GENERATED_IMAGES.egyptJordanTravel,
    bookingType: 'security_approval',
    featuresAr: [
      'استقبال استفسارات الموافقات الأمنية لمصر والأردن وفق نوع المعاملة',
      'مراجعة البيانات والمرفقات المطلوبة لتفادي النواقص الشكلية',
      'تحديثات مباشرة وواضحة للمتقدم بشأن حالة الطلب',
      'توضيح الضوابط الرسمية دون أي وعود مسبقة غير معتمدة',
    ],
    featuresEn: [
      'Structured inquiry intake for Egypt and Jordan clearance requests',
      'Document and application data review to prevent clerical omissions',
      'Clear and direct status communication with the applicant',
      'Honest procedural guidance with no unauthorized approval guarantees',
    ],
    isActive: true,
    sortOrder: 7,
  },
  {
    id: 'hajj-services-coordination',
    slug: 'hajj-services-coordination',
    category: 'hajj-umrah-visas',
    titleAr: 'خدمات الحج وتنسيق المناسك',
    titleEn: 'Hajj Services & Coordination',
    shortDescAr:
      'استقبال طلبات ومعلومات موسم الحج وتنسيق المستندات والترتيبات المعتمدة وفق الأنظمة الرسمية.',
    shortDescEn:
      'Structured Hajj inquiry intake, documentation checks, and official season coordination.',
    fullDescAr:
      'نرافق ضيوف الرحمن في مرحلة التحضير لموسم الحج من خلال توضيح المتطلبات الرسمية وتدقيق المستندات وتنسيق ترتيبات السفر والإقامة والتنقل المعتمدة وفق الضوابط النظامية لكل موسم.',
    fullDescEn:
      'We support Hajj applicants with clear official requirements, document review, and seasonal travel, hospitality, and transport coordination aligned with approved regulations.',
    imageUrl: GENERATED_IMAGES.madinahNabawi,
    bookingType: 'hajj',
    featuresAr: [
      'مراجعة متطلبات ومستندات موسم الحج المعتمدة',
      'متابعة طلبات التسجيل والتنسيق خطوة بخطوة',
      'توضيح الخيارات الفعلية للإقامة والتنقل عند التواصل الرسمي',
      'تواصل مستمر وواضح عبر فروع السعودية واليمن',
    ],
    featuresEn: [
      'Review of official seasonal Hajj documentation requirements',
      'Step-by-step registration and coordination follow-up',
      'Clear communication of live hospitality and transport options',
      'Direct ongoing support via Saudi and Yemen desks',
    ],
    isActive: true,
    sortOrder: 8,
  },
  {
    id: 'customer-inquiries-support',
    slug: 'customer-inquiries-support',
    category: 'special-approvals',
    titleAr: 'الاستفسارات وخدمة العملاء',
    titleEn: 'Customer Inquiries & Support',
    shortDescAr:
      'قسم مخصص للاستفسارات العامة، متابعة الطلبات القائمة، والاستشارات قبل التقديم عبر القنوات الرسمية.',
    shortDescEn:
      'Dedicated channel for general travel inquiries, active request follow-up, and pre-submission guidance.',
    fullDescAr:
      'نوفر قناة واضحة لاستقبال كافة الاستفسارات المتعلقة بإجراءات السفر، المستندات المطلوبة للتأشيرات أو الموافقات، وتحديثات الطلبات المسجلة مسبقاً، مع متابعة مباشرة عبر الهاتف أو الواتساب الرسمي.',
    fullDescEn:
      'A dedicated channel for travel guidance, visa or clearance documentation questions, and follow-up on existing submissions via our online form or official WhatsApp lines.',
    imageUrl: GENERATED_IMAGES.luxuryHotelSuite,
    bookingType: 'consultation',
    featuresAr: [
      'إجابات شفافة على استفسارات السفر والتأشيرات والنقل',
      'متابعة الطلبات الحالية وتحديث بيانات التواصل',
      'توضيح المستندات المطلوبة قبل البدء بالمعاملة',
      'تحويل سريع للمستشار المختص عند الحاجة',
    ],
    featuresEn: [
      'Transparent guidance on travel, visa, and transport rules',
      'Active follow-up and updates for registered requests',
      'Pre-submission document clarification before applying',
      'Prompt routing to the relevant travel advisor',
    ],
    isActive: true,
    sortOrder: 9,
  },
];

export const KNOWN_DEMO_IDS = {
  offers: [
    'offer-yemenia-routes',
    'offer-umrah-sanctuary',
    'offer-global-flights',
    'offer-international-bus',
  ],
  programs: [
    'umrah-haramain-sanctuary',
    'umrah-ramadan-family',
    'hajj-comprehensive-program',
  ],
  destinations: [
    'dest-makkah',
    'dest-madinah',
    'dest-egypt-jordan',
    'dest-global-aviation',
  ],
} as const;

export function inferCategoryForService(service: TravelService): ServiceCategoryKey {
  if (service.category) return service.category;
  if (service.bookingType === 'flight') return 'flight-tickets';
  if (service.bookingType === 'transport') return 'international-transport';
  if (service.bookingType === 'security_approval') return 'special-approvals';
  return 'hajj-umrah-visas';
}

// Clean production catalog: no fabricated/demo Hajj & Umrah programs by default.
// Real programs are managed and published strictly through Admin Console -> Firestore.
export const DEFAULT_HAJJ_UMRAH_PROGRAMS: HajjUmrahProgram[] = [];

export interface OfferCategoryMeta {
  key: ServiceOfferCategory;
  titleAr: string;
  titleEn: string;
  bookingType: ServiceBookingType;
  defaultImageUrl: string;
}

export const OFFER_CATEGORIES_META: OfferCategoryMeta[] = [
  {
    key: 'hajj',
    titleAr: 'عروض الحج',
    titleEn: 'Hajj Offers',
    bookingType: 'hajj',
    defaultImageUrl: GENERATED_IMAGES.madinahNabawi,
  },
  {
    key: 'umrah',
    titleAr: 'عروض العمرة',
    titleEn: 'Umrah Offers',
    bookingType: 'umrah',
    defaultImageUrl: GENERATED_IMAGES.heroMakkah,
  },
  {
    key: 'family_visit',
    titleAr: 'عروض الزيارات العائلية',
    titleEn: 'Family Visit Offers',
    bookingType: 'visa',
    defaultImageUrl: GENERATED_IMAGES.passportsVisasDesk,
  },
  {
    key: 'work_visa',
    titleAr: 'عروض تأشيرات العمل',
    titleEn: 'Work Visa Offers',
    bookingType: 'visa',
    defaultImageUrl: GENERATED_IMAGES.passportsVisasDesk,
  },
  {
    key: 'flight',
    titleAr: 'عروض تذاكر الطيران',
    titleEn: 'Flight Ticket Offers',
    bookingType: 'flight',
    defaultImageUrl: GENERATED_IMAGES.yemeniaAirliner,
  },
  {
    key: 'transport',
    titleAr: 'عروض السفر والنقل الدولي',
    titleEn: 'International Travel & Transport',
    bookingType: 'transport',
    defaultImageUrl: GENERATED_IMAGES.internationalCoachBus,
  },
];

export const OFFER_CATEGORY_LABEL_MAP: Record<ServiceOfferCategory, { ar: string; en: string }> = {
  hajj: { ar: 'عروض الحج', en: 'Hajj Offers' },
  umrah: { ar: 'عروض العمرة', en: 'Umrah Offers' },
  family_visit: { ar: 'عروض الزيارات العائلية', en: 'Family Visit Offers' },
  work_visa: { ar: 'عروض تأشيرات العمل', en: 'Work Visa Offers' },
  flight: { ar: 'عروض تذاكر الطيران', en: 'Flight Ticket Offers' },
  transport: { ar: 'عروض السفر والنقل الدولي', en: 'International Travel & Transport' },
};

const SERVICE_OFFER_KEYS = new Set<ServiceOfferCategory>([
  'hajj',
  'umrah',
  'family_visit',
  'work_visa',
  'flight',
  'transport',
]);

export function inferOfferServiceCategory(offer: TravelOffer): ServiceOfferCategory {
  if (SERVICE_OFFER_KEYS.has(offer.category as ServiceOfferCategory)) {
    return offer.category as ServiceOfferCategory;
  }

  const hay = `${offer.id} ${offer.titleAr} ${offer.titleEn} ${offer.descriptionAr} ${offer.descriptionEn}`.toLowerCase();

  if (hay.includes('حج') || hay.includes('hajj')) return 'hajj';
  if (hay.includes('عمرة') || hay.includes('umrah') || offer.category === 'seasonal' || offer.category === 'hotel') {
    return 'umrah';
  }
  if (hay.includes('زيارة عائلي') || hay.includes('الزيارات') || hay.includes('family visit')) {
    return 'family_visit';
  }
  if (hay.includes('تأشيرات العمل') || hay.includes('تأشيرة عمل') || hay.includes('work visa')) {
    return 'work_visa';
  }
  if (hay.includes('باص') || hay.includes('نقل دولي') || hay.includes('coach') || hay.includes('bus') || hay.includes('transport')) {
    return 'transport';
  }
  if (hay.includes('طيران') || hay.includes('الخطوط') || hay.includes('تذاكر') || hay.includes('flight') || hay.includes('airline') || hay.includes('airways')) {
    return 'flight';
  }

  return offer.category === 'travel' ? 'transport' : 'flight';
}

export function getOfferBookingServiceType(offer: TravelOffer): ServiceBookingType {
  const cat = inferOfferServiceCategory(offer);
  if (cat === 'hajj') return 'hajj';
  if (cat === 'umrah') return 'umrah';
  if (cat === 'family_visit' || cat === 'work_visa') return 'visa';
  if (cat === 'transport') return 'transport';
  return 'flight';
}

export function isOfferCurrentlyValid(offer: TravelOffer, todayIso?: string): boolean {
  if (!offer.isActive) return false;
  const today = todayIso || new Date().toISOString().slice(0, 10);
  if (offer.validFrom && /^\d{4}-\d{2}-\d{2}$/.test(offer.validFrom) && today < offer.validFrom) {
    return false;
  }
  if (offer.validUntil && /^\d{4}-\d{2}-\d{2}$/.test(offer.validUntil) && today > offer.validUntil) {
    return false;
  }
  return true;
}

export function selectFeaturedOffers(offers: TravelOffer[], maxCount = 3): TravelOffer[] {
  const valid = offers
    .filter((o) => isOfferCurrentlyValid(o))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const picked: TravelOffer[] = [];
  const usedIds = new Set<string>();
  const usedCategories = new Set<ServiceOfferCategory>();

  // Pass 1: diversify across distinct service categories first
  for (const offer of valid) {
    if (picked.length >= maxCount) break;
    const cat = inferOfferServiceCategory(offer);
    if (!usedCategories.has(cat)) {
      picked.push(offer);
      usedIds.add(offer.id);
      usedCategories.add(cat);
    }
  }

  // Pass 2: fill remaining slots only if fewer than maxCount distinct categories exist
  if (picked.length < maxCount) {
    for (const offer of valid) {
      if (picked.length >= maxCount) break;
      if (!usedIds.has(offer.id)) {
        picked.push(offer);
        usedIds.add(offer.id);
      }
    }
  }

  return picked;
}

// Clean production catalog: no fabricated/demo offers or destinations by default.
// Published offers and destinations come solely from Firestore via Admin Console.
export const DEFAULT_OFFERS: TravelOffer[] = [];

export const DEFAULT_DESTINATIONS: Destination[] = [];

export const DEFAULT_SITE_IMAGES: SiteImage[] = [
  {
    id: 'img-hero-airport',
    slotKey: 'hero_primary',
    titleAr: 'الواجهة الرئيسية — المطار الدولي والسفر',
    titleEn: 'Hero Banner — International Airport Hub',
    category: 'hero',
    imageUrl: GENERATED_IMAGES.internationalAirportHub,
    altAr: 'صالة مغادرة مطار دولي حديث وقت الغروب',
    altEn: 'Modern international airport departure terminal at golden dusk',
  },
  {
    id: 'img-hero-haram',
    slotKey: 'makkah_sanctuary',
    titleAr: 'المسجد الحرام — مكة المكرمة',
    titleEn: 'Masjid al-Haram — Makkah',
    category: 'hajj_umrah',
    imageUrl: GENERATED_IMAGES.heroMakkah,
    altAr: 'إطلالة مسائية للمسجد الحرام والكعبة المشرفة',
    altEn: 'Evening view of Masjid al-Haram and the Holy Kaaba',
  },
  {
    id: 'img-madinah',
    slotKey: 'madinah_sanctuary',
    titleAr: 'المسجد النبوي الشريف — المدينة المنورة',
    titleEn: 'Al-Masjid an-Nabawi — Madinah',
    category: 'hajj_umrah',
    imageUrl: GENERATED_IMAGES.madinahNabawi,
    altAr: 'المسجد النبوي الشريف في المدينة المنورة',
    altEn: 'Al-Masjid an-Nabawi in Madinah',
  },
  {
    id: 'img-passports-visas',
    slotKey: 'passports_visas',
    titleAr: 'التأشيرات وجوازات السفر',
    titleEn: 'Passports & Visa Services',
    category: 'visas',
    imageUrl: GENERATED_IMAGES.passportsVisasDesk,
    altAr: 'جوازات سفر ووثائق تأشيرات على مكتب السفر الفاخر',
    altEn: 'International passports and boarding folders on luxury desk',
  },
  {
    id: 'img-yemenia-airliner',
    slotKey: 'yemenia_airliner',
    titleAr: 'تذاكر الخطوط الجوية اليمنية',
    titleEn: 'Yemenia Airways & Flights',
    category: 'flights',
    imageUrl: GENERATED_IMAGES.yemeniaAirliner,
    altAr: 'طائرة ركاب تقلع في سماء ذهبية',
    altEn: 'Commercial airliner taking off at golden hour',
  },
  {
    id: 'img-coach-bus',
    slotKey: 'international_coach',
    titleAr: 'باصات النقل الدولية',
    titleEn: 'International Coach Bus',
    category: 'transport',
    imageUrl: GENERATED_IMAGES.internationalCoachBus,
    altAr: 'باص نقل دولي حديث في محطة السفر',
    altEn: 'Modern international luxury touring coach bus at terminal',
  },
  {
    id: 'img-egypt-jordan',
    slotKey: 'egypt_jordan_approvals',
    titleAr: 'الموافقات الأمنية — مصر والأردن',
    titleEn: 'Egypt & Jordan Clearances',
    category: 'special_approvals',
    imageUrl: GENERATED_IMAGES.egyptJordanTravel,
    altAr: 'إطلالة سفر معمارية دافئة لوجهات مصر والأردن',
    altEn: 'Golden hour architectural travel view evoking Cairo and Amman',
  },
  {
    id: 'img-aviation',
    slotKey: 'aviation_global',
    titleAr: 'الطيران والسفر الدولي',
    titleEn: 'Global Aviation',
    category: 'services',
    imageUrl: GENERATED_IMAGES.luxuryAviation,
    altAr: 'طائرة تحلق فوق السحب عند الغروب',
    altEn: 'Wide-body aircraft flying above sunset clouds',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    questionAr: 'كيف أطلب إحدى خدمات المسار للسفريات؟',
    questionEn: 'How can I request one of Al Masar Travel services?',
    answerAr:
      'يمكنك الدخول إلى القسم المطلوب أو اختيار الخدمة مباشرة والضغط على زر «اطلب هذه الخدمة»، فيفتح لك نموذج خطوات منظم مخصص لحقول تلك الخدمة ويُحفظ طلبك برقم مرجعي ليتواصل معك فريق المكتب وتتابعه عبر صفحة تتبع الطلبات.',
    answerEn:
      'Navigate to your desired division or service card and click "Request This Service". The guided multi-step form adapts automatically to that service and saves your inquiry with a tracking reference code.',
    category: 'general',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'faq-2',
    questionAr: 'كيف أتابع حالة طلبي بعد التقديم؟',
    questionEn: 'How do I track my submitted request status?',
    answerAr:
      'من خلال صفحة «تتبع طلبك» يمكنك إدخال الرقم المرجعي الذي ظهر لك عند إتمام الطلب مع رقم الهاتف المرتبط به، لتظهر لك المرحلة الحالية للطلب بشكل فوري وآمن دون كشف أي بيانات لمستخدمين آخرين.',
    answerEn:
      'Visit the "Track Order" page and enter your reference code together with the registered phone number to securely view your real-time request progress.',
    category: 'general',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'faq-3',
    questionAr: 'هل يقدم المكتب تأشيرات أو موافقات أمنية بضمان مسبق؟',
    questionEn: 'Does Al Masar guarantee visa or security clearance approval?',
    answerAr:
      'نلتزم في المسار بالوضوح والمصداقية؛ حيث نقوم بمراجعة وتجهيز الملفات وتقديم الطلبات والاستفسارات ومتابعتها وفق الضوابط المعتمدة، بينما تخضع قرارات القبول والإصدار حصراً للجهات الرسمية المختصة دون وعود مسبقة.',
    answerEn:
      'We operate with full transparency: our team reviews documentation, prepares submission files, and follows up per official regulations, while final visa or security clearance decisions rest solely with the relevant authorities.',
    category: 'visas',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'faq-4',
    questionAr: 'هل يتم عرض أسعار ثابتة أو خصم مبالغ عبر الموقع؟',
    questionEn: 'Are fixed prices displayed or online payments charged on the site?',
    answerAr:
      'لا، لا نعرض أسعاراً تقديرية غير مؤكدة. بعد استلام طلبك يتحقق فريقنا من التوافر الفعلي لتذاكر الطيران أو الباصات أو برامج العمرة والحج ويوافيك بالتفاصيل والتكلفة المعتمدة قبل التأكيد.',
    answerEn:
      'No. We never publish fabricated prices. Once your inquiry is submitted, our specialists check real-time airline, coach bus, or program availability and confirm verified pricing with you directly.',
    category: 'flights',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'faq-5',
    questionAr: 'ما أرقام الواتساب والتواصل الرسمية لشركة المسار؟',
    questionEn: 'What are the official WhatsApp and contact numbers for Al Masar?',
    answerAr:
      'يمكنكم التواصل مباشرة عبر فرع المملكة العربية السعودية (+966556053502) أو فرع الجمهورية اليمنية (+967771892469) عبر أزرار الواتساب المخصصة في الموقع.',
    answerEn:
      'You can reach us directly via our Saudi Arabia line (+966556053502) or Yemen line (+967771892469) using the dedicated WhatsApp buttons across the website.',
    category: 'general',
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'faq-6',
    questionAr: 'ما خدمات تذاكر الطيران والنقل البري المتوفرة لديكم؟',
    questionEn: 'Which flight ticketing and international transport services do you provide?',
    answerAr:
      'نوفر خدمة تذاكر الخطوط الجوية اليمنية، ومبيعات تذاكر الطيران حول العالم على مختلف شركات الطيران، إضافة إلى حجز باصات النقل الدولية والاستعلام عن مواعيد رحلاتها.',
    answerEn:
      'We provide Yemenia Airways ticketing, worldwide airline ticket reservations, and international passenger coach bus bookings and schedule inquiries.',
    category: 'transport',
    isActive: true,
    sortOrder: 6,
  },
];

export const BOOKING_STATUS_ORDER: BookingStatus[] = [
  'new',
  'reviewing',
  'contacted',
  'confirmed',
  'completed',
  'cancelled',
];

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { ar: string; en: string; badgeCls: string; descAr: string; descEn: string }
> = {
  new: {
    ar: 'جديد',
    en: 'New',
    badgeCls: 'text-[#8B691E] bg-[#FAF5E8] border-[#C9982D]/45',
    descAr: 'تم استلام طلبك بنجاح وهو بانتظار المراجعة الأولية من فريق المسار.',
    descEn: 'Your request has been received and is awaiting initial team review.',
  },
  reviewing: {
    ar: 'قيد المراجعة',
    en: 'Under Review',
    badgeCls: 'text-[#050505] bg-amber-50 border-[#C9982D]/60',
    descAr: 'يقوم مستشارونا حالياً بمراجعة تفاصيل الطلب والتحقق من التوافر والمتطلبات.',
    descEn: 'Our advisors are currently reviewing your request details and availability.',
  },
  contacted: {
    ar: 'تم التواصل',
    en: 'Contacted',
    badgeCls: 'text-[#050505] bg-neutral-100 border-[#C9982D]/50',
    descAr: 'تم التواصل مع العميل لمناقشة التفاصيل أو استكمال المستندات وتوضيح الخيارات المتاحة.',
    descEn: 'Our team has contacted the customer regarding options or documentation.',
  },
  confirmed: {
    ar: 'مؤكد',
    en: 'Confirmed',
    badgeCls: 'text-[#EDD5A4] bg-[#141414] border-[#C9982D]',
    descAr: 'تم اعتماد تفاصيل الترتيب والحجز بعد التأكد من التوافر الفعلي والتوافق مع العميل.',
    descEn: 'Request arrangements have been verified and confirmed with the traveler.',
  },
  in_progress: {
    ar: 'قيد التنفيذ',
    en: 'In Progress',
    badgeCls: 'text-[#050505] bg-neutral-100 border-neutral-300',
    descAr: 'الطلب قيد المعالجة والتنسيق الفعلي.',
    descEn: 'Your request is actively being processed.',
  },
  awaiting_info: {
    ar: 'بانتظار استكمال البيانات',
    en: 'Awaiting Info',
    badgeCls: 'text-amber-900 bg-amber-100/80 border-amber-300',
    descAr: 'نحتاج إلى تأكيد أو استكمال بعض البيانات الإضافية لإتمام الإجراء.',
    descEn: 'Additional details or document clarification is needed to proceed.',
  },
  completed: {
    ar: 'مكتمل',
    en: 'Completed',
    badgeCls: 'text-[#EDD5A4] bg-[#050505] border-[#C9982D]',
    descAr: 'تم إتمام الخدمة وإغلاق الطلب بنجاح. نسعد بخدمتك دائماً.',
    descEn: 'Your service has been completed successfully.',
  },
  rejected: {
    ar: 'معتذر عنه',
    en: 'Declined',
    badgeCls: 'text-red-800 bg-red-50 border-red-200',
    descAr: 'تعذر إتمام هذا الطلب، ويمكنك مراجعة الملاحظة أو التواصل معنا عبر الواتساب.',
    descEn: 'This request could not be fulfilled. Please check the note or contact us.',
  },
  cancelled: {
    ar: 'ملغي',
    en: 'Cancelled',
    badgeCls: 'text-neutral-600 bg-neutral-100 border-neutral-200',
    descAr: 'تم إلغاء الطلب بناءً على طلب العميل أو عدم الاستكمال.',
    descEn: 'Request was cancelled.',
  },
};

export const TIMEZONE_OPTIONS = [
  { value: 'Asia/Riyadh', labelAr: 'توقيت السعودية — الرياض ومكة المكرمة (UTC+3)', labelEn: 'Saudi Arabia — Riyadh & Makkah (UTC+3)' },
  { value: 'Asia/Aden', labelAr: 'توقيت اليمن — صنعاء وعدن (UTC+3)', labelEn: 'Yemen — Sanaa & Aden (UTC+3)' },
  { value: 'Asia/Dubai', labelAr: 'توقيت الإمارات — دبي (UTC+4)', labelEn: 'UAE — Dubai (UTC+4)' },
  { value: 'Africa/Cairo', labelAr: 'توقيت مصر — القاهرة (UTC+2/+3)', labelEn: 'Egypt — Cairo (UTC+2/+3)' },
  { value: 'Asia/Amman', labelAr: 'توقيت الأردن — عمّان (UTC+3)', labelEn: 'Jordan — Amman (UTC+3)' },
  { value: 'Europe/Istanbul', labelAr: 'توقيت تركيا — إسطنبول (UTC+3)', labelEn: 'Turkey — Istanbul (UTC+3)' },
];

export const SERVICE_TYPE_LABELS: Record<ServiceBookingType, { ar: string; en: string }> = {
  flight: { ar: 'تذاكر الطيران', en: 'Flight Tickets' },
  umrah: { ar: 'برامج وتأشيرات العمرة', en: 'Umrah Programs & Visas' },
  hajj: { ar: 'برامج وتأشيرات الحج', en: 'Hajj Programs & Visas' },
  visa: { ar: 'التأشيرات (عمل / زيارة عائلية)', en: 'Work & Family Visit Visas' },
  transport: { ar: 'حجز باصات النقل الدولية', en: 'International Coach Transport' },
  security_approval: { ar: 'الموافقات الأمنية (مصر / الأردن)', en: 'Security Clearances (Egypt / Jordan)' },
  hotel: { ar: 'حجز الفنادق (برامج العمرة)', en: 'Hospitality Coordination' },
  package: { ar: 'باقات السفر', en: 'Travel Packages' },
  consultation: { ar: 'استفسار عام', en: 'General Inquiry' },
};

export const PRIMARY_BOOKING_TYPES: ServiceBookingType[] = [
  'flight',
  'umrah',
  'hajj',
  'visa',
  'transport',
  'security_approval',
];

export const COUNTRY_DIAL_CODES = [
  { code: '+966', labelAr: 'السعودية (+966)', labelEn: 'Saudi Arabia (+966)' },
  { code: '+967', labelAr: 'اليمن (+967)', labelEn: 'Yemen (+967)' },
  { code: '+20', labelAr: 'مصر (+20)', labelEn: 'Egypt (+20)' },
  { code: '+962', labelAr: 'الأردن (+962)', labelEn: 'Jordan (+962)' },
  { code: '+971', labelAr: 'الإمارات (+971)', labelEn: 'UAE (+971)' },
  { code: '+965', labelAr: 'الكويت (+965)', labelEn: 'Kuwait (+965)' },
  { code: '+974', labelAr: 'قطر (+974)', labelEn: 'Qatar (+974)' },
  { code: '+973', labelAr: 'البحرين (+973)', labelEn: 'Bahrain (+973)' },
  { code: '+968', labelAr: 'عُمان (+968)', labelEn: 'Oman (+968)' },
  { code: '+964', labelAr: 'العراق (+964)', labelEn: 'Iraq (+964)' },
  { code: '+90', labelAr: 'تركيا (+90)', labelEn: 'Turkey (+90)' },
  { code: '+44', labelAr: 'المملكة المتحدة (+44)', labelEn: 'UK (+44)' },
  { code: '+1', labelAr: 'الولايات المتحدة (+1)', labelEn: 'USA (+1)' },
];

export const DEFAULT_AI_ASSISTANT_SETTINGS: AiAssistantSettings = {
  enabled: true,
  assistantNameAr: 'مساعد المسار الذكي',
  assistantNameEn: 'Al Masar Smart Assistant',
  taglineAr: 'معك في كل خطوة نحو رحلتك.',
  taglineEn: 'With you every step toward your journey.',
  welcomeMessageAr:
    'مرحباً بك في المسار 🤍\nأنا مساعد المسار الذكي، هنا لمساعدتك في اكتشاف خدمات الحج والعمرة والزيارات والرحلات والعروض المتاحة. كيف يمكنني خدمتك اليوم؟',
  welcomeMessageEn:
    'Welcome to Al Masar 🤍\nI am the Al Masar Smart Assistant, here to help you explore our Hajj, Umrah, visa, flight, international transport services, and available offers. How may I assist you today?',
  personaAr:
    'موظف خدمة عملاء سعودي ويمني خبير ولبق في شركة المسار للسفريات وخدمات الحج والعمرة، يجيب بدقة ووضوح واختصار بالاعتماد الحصري على بيانات الموقع الفعلية دون مبالغة أو وعود غير مؤكدة.',
  personaEn:
    'Courteous, clear, and knowledgeable customer care advisor for Al Masar Travel & Hajj Services, grounded strictly in verified live catalog data without unverified promises.',
  approvedNotesAr: '',
  approvedNotesEn: '',
  allowedCategories: [
    'hajj-umrah-visas',
    'flight-tickets',
    'international-transport',
    'special-approvals',
  ],
  voiceEnabled: true,
  ttsEnabled: true,
  ttsVoice: 'Zephyr',
  autoSpeakResponses: false,
  maxTurnsPerSession: 24,
};

export const AI_STARTER_PROMPTS = [
  { ar: 'اكتشف خدماتنا', en: 'Explore Services' },
  { ar: 'عروض العمرة', en: 'Umrah Offers' },
  { ar: 'خدمات الحج', en: 'Hajj Services' },
  { ar: 'الزيارات والرحلات', en: 'Visas & Flights' },
  { ar: 'كيف أحجز؟', en: 'How to Book?' },
  { ar: 'تواصل مع الإدارة', en: 'Contact Team' },
] as const;

