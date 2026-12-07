import type { Language } from '../types';

export const TRANSLATIONS: Record<
  Language,
  {
    brandShort: string;
    brandFull: string;
    nav: {
      home: string;
      about: string;
      services: string;
      hajjUmrah: string;
      offers: string;
      destinations: string;
      trackOrder: string;
      assistant: string;
      contact: string;
      bookNow: string;
    };
    hero: {
      discoverServices: string;
      bookNow: string;
      quickBookingTitle: string;
      serviceLabel: string;
      originLabel: string;
      destinationLabel: string;
      dateLabel: string;
      travelersLabel: string;
      proceedBooking: string;
    };
    sections: {
      servicesTitle: string;
      servicesSubtitle: string;
      discoverMore: string;
      exploreDivision: string;
      requestService: string;
      hajjUmrahTitle: string;
      hajjUmrahSubtitle: string;
      viewAllPrograms: string;
      offersTitle: string;
      offersSubtitle: string;
      destinationsTitle: string;
      destinationsSubtitle: string;
      whyTitle: string;
      whySubtitle: string;
      aboutTitle: string;
      visionTitle: string;
      missionTitle: string;
      valuesTitle: string;
      faqTitle: string;
      faqSubtitle: string;
      viewAllFaq: string;
      readyToTravelTitle: string;
      readyToTravelDesc: string;
      quickHubTitle: string;
      quickHubSubtitle: string;
      workflowTitle: string;
      workflowSubtitle: string;
      trackingOverviewTitle: string;
      trackingOverviewDesc: string;
    };
    whyAlMasar: {
      items: { title: string; desc: string }[];
    };
    booking: {
      pageTitle: string;
      pageSubtitle: string;
      step1Title: string;
      step2Title: string;
      step3Title: string;
      nextStepBtn: string;
      prevStepBtn: string;
      reviewHeading: string;
      antiSpamLabel: string;
      antiSpamPlaceholder: string;
      refreshChallenge: string;
      fullName: string;
      fullNamePlaceholder: string;
      countryCode: string;
      phone: string;
      phonePlaceholder: string;
      serviceType: string;
      originCountry: string;
      originCity: string;
      pickupPoint: string;
      originPlaceholder: string;
      destination: string;
      targetCountry: string;
      destinationPlaceholder: string;
      travelDate: string;
      expectedTravelDate: string;
      tripDate: string;
      adultsCount: string;
      travelersCount: string;
      childrenCount: string;
      visaType: string;
      programType: string;
      clearanceCountry: string;
      transactionType: string;
      details: string;
      detailsPlaceholder: string;
      inquiryDetailsPlaceholder: string;
      relatedItem: string;
      submitBtn: string;
      submitting: string;
      disclaimer: string;
      officialDecisionDisclaimer: string;
      successTitle: string;
      successSubtitle: string;
      refLabel: string;
      trackThisOrderBtn: string;
      newRequestBtn: string;
      backHomeBtn: string;
      whatsappDirectHeading: string;
    };
    trackOrder: {
      pageTitle: string;
      pageSubtitle: string;
      refCodeLabel: string;
      refCodePlaceholder: string;
      phoneLabel: string;
      phonePlaceholder: string;
      searchBtn: string;
      searching: string;
      notFoundTitle: string;
      notFoundDesc: string;
      privacyBadge: string;
      statusReasonLabel: string;
      submittedAtLabel: string;
      updatedAtLabel: string;
      destinationLabel: string;
      serviceLabel: string;
      escalationHeading: string;
    };
    offers: {
      pageTitle: string;
      pageSubtitle: string;
      all: string;
      hajj: string;
      umrah: string;
      family_visit: string;
      work_visa: string;
      flight: string;
      transport: string;
      viewAllOffers: string;
      bookNow: string;
      inquireOffer: string;
      requestOffer: string;
      shareOffer: string;
      copiedToast: string;
      priceUponRequest: string;
      previousPriceLabel: string;
      validUntilLabel: string;
      validRangeLabel: string;
      emptyCategory: string;
      requestCustomOffer: string;
    };
    hajjUmrah: {
      allTab: string;
      umrahTab: string;
      hajjTab: string;
      accommodation: string;
      transport: string;
      duration: string;
      requestProgram: string;
      priceConfigurableNote: string;
    };
    contact: {
      pageTitle: string;
      pageSubtitle: string;
      saudiBranch: string;
      yemenBranch: string;
      phoneLabel: string;
      whatsappLabel: string;
      emailLabel: string;
      addressLabel: string;
      hoursLabel: string;
      notConfiguredYet: string;
      formTitle: string;
      subjectLabel: string;
      messageLabel: string;
      sendBtn: string;
      sending: string;
      successToast: string;
      socialTitle: string;
    };
    search: {
      placeholder: string;
      title: string;
      noResults: string;
      servicesGroup: string;
      programsGroup: string;
      offersGroup: string;
      destinationsGroup: string;
      faqGroup: string;
    };
    footer: {
      quickLinks: string;
      legalLinks: string;
      privacy: string;
      terms: string;
      faq: string;
      contactInfo: string;
      rights: string;
      backToTop: string;
    };
    common: {
      close: string;
      loading: string;
      errorGeneric: string;
      whatsappHelp: string;
      whatsappNotConfigured: string;
      planTrip: string;
      backToServices: string;
    };
  }
> = {
  ar: {
    brandShort: 'المسار',
    brandFull: 'المسار للسفريات وخدمات الحج والعمرة',
    nav: {
      home: 'الرئيسية',
      about: 'من نحن',
      services: 'خدماتنا',
      hajjUmrah: 'الحج والعمرة',
      offers: 'عروضنا',
      destinations: 'الوجهات',
      trackOrder: 'تتبع طلبك',
      assistant: 'مساعد المسار الذكي',
      contact: 'تواصل معنا',
      bookNow: 'اطلب خدمتك الآن',
    },
    hero: {
      discoverServices: 'اكتشف خدماتنا',
      bookNow: 'اطلب خدمتك الآن',
      quickBookingTitle: 'تقديم طلب خدمة سريع',
      serviceLabel: 'نوع الخدمة',
      originLabel: 'مدينة الانطلاق',
      destinationLabel: 'الوجهة / الدولة',
      dateLabel: 'موعد السفر',
      travelersLabel: 'المسافرون',
      proceedBooking: 'متابعة الطلب',
    },
    sections: {
      servicesTitle: 'خدماتنا',
      servicesSubtitle:
        'منظومة سفر متكاملة مقسمة إلى أربعة أقسام تخصصية تغطي الحج والعمرة والتأشيرات، وتذاكر الطيران، والنقل الدولي، والموافقات الخاصة.',
      discoverMore: 'عرض التفاصيل',
      exploreDivision: 'استعراض القسم',
      requestService: 'اطلب هذه الخدمة',
      hajjUmrahTitle: 'برامج الحج والعمرة',
      hajjUmrahSubtitle:
        'تنسيق متكامل لتأشيرات وبرامج الحج والعمرة مع خيارات سكن قريبة من الحرمين الشريفين وتنقلات منظمة.',
      viewAllPrograms: 'استعراض كافة البرامج',
      offersTitle: 'عروضنا المختارة',
      offersSubtitle:
        'مختارات متنوعة من خدمات المسار للحج والعمرة والطيران والنقل الدولي — استعرض كافة العروض المصنفة حسب الخدمة.',
      destinationsTitle: 'الوجهات والمحطات الدولية',
      destinationsSubtitle:
        'مكة المكرمة والمدينة المنورة، القاهرة وعمّان، وشبكة رحلات الخطوط الجوية اليمنية والطيران العالمي.',
      whyTitle: 'لماذا المسار؟',
      whySubtitle:
        'نركز على وضوح الإجراءات والاهتمام الشخصي بكل مسافر لتقديم تجربة طلب وتنسيق موثوقة ومريحة.',
      aboutTitle: 'من نحن',
      visionTitle: 'رؤيتنا',
      missionTitle: 'رسالتنا',
      valuesTitle: 'قيمنا',
      faqTitle: 'الأسئلة الشائعة',
      faqSubtitle: 'إجابات شفافة حول آلية تقديم الطلبات والخدمات المتوفرة والتواصل المباشر.',
      viewAllFaq: 'كافة الأسئلة الشائعة',
      readyToTravelTitle: 'جاهز لترتيب رحلتك أو الاستفسار عن خدمتك؟',
      readyToTravelDesc:
        'قدّم طلبك إلكترونياً عبر النموذج الذكي أو تواصل مباشرة عبر أرقام الواتساب المعتمدة للسعودية واليمن.',
      quickHubTitle: 'مركز الخدمات السريع',
      quickHubSubtitle: 'وصول فوري إلى أكثر الخدمات طلباً لتبدأ معاملتك خلال ثوانٍ.',
      workflowTitle: 'خطوات تقديم الطلب بوضوح',
      workflowSubtitle: 'مسار عملي منظم يضمن مراجعة دقيقة وتواصلاً مستمراً دون خطوات معقدة.',
      trackingOverviewTitle: 'كيف تتم متابعة الطلب؟',
      trackingOverviewDesc:
        'كل طلب يحصل على رقم مرجعي خاص يمكنك من خلاله متابعة حالته عبر صفحة تتبع الطلبات أو التواصل عبر الواتساب.',
    },
    whyAlMasar: {
      items: [
        {
          title: 'تنوع الخدمات',
          desc: 'تغطية شاملة للحج والعمرة، التأشيرات، الخطوط الجوية اليمنية والطيران العالمي، النقل الدولي بالباصات، والموافقات الخاصة.',
        },
        {
          title: 'سهولة تقديم الطلبات',
          desc: 'نماذج طلب ذكية متعددة الخطوات تتكيف مع نوع الخدمة المطلوبة لتسجيل كافة التفاصيل بدقة ويسر.',
        },
        {
          title: 'الاهتمام بالعملاء',
          desc: 'متابعة شخصية لملف كل مسافر والتحقق المباشر من المواعيد والتوافر قبل أي اعتماد نهائي.',
        },
        {
          title: 'خدمات السفر والحج والعمرة',
          desc: 'تنظيم متكامل لرحلات ضيوف الرحمن مع تنسيق السكن والتنقلات وتأشيرات الزيارة والعمل.',
        },
        {
          title: 'سهولة التواصل والاستفسار',
          desc: 'قنوات تواصل مباشرة وواضحة لخدمة المسافرين عبر فروعنا في المملكة العربية السعودية والجمهورية اليمنية.',
        },
      ],
    },
    booking: {
      pageTitle: 'اطلب خدمتك الآن',
      pageSubtitle:
        'اتبع الخطوات المنظمة أدناه لإرسال طلبك، وسيتم تسجيله برقم مرجعي لمتابعته إلكترونياً ومع مستشاري المسار.',
      step1Title: 'اختيار الخدمة',
      step2Title: 'بيانات المسافر والرحلة',
      step3Title: 'المراجعة والتحقق الأمني',
      nextStepBtn: 'التالي',
      prevStepBtn: 'العودة للخطوة السابقة',
      reviewHeading: 'مراجعة ملخص الطلب قبل الإرسال',
      antiSpamLabel: 'تحقق أمني لمنع الطلبات الآلية',
      antiSpamPlaceholder: 'أدخل الناتج الرقمي',
      refreshChallenge: 'تحديث السؤال',
      fullName: 'الاسم الكامل',
      fullNamePlaceholder: 'أدخل الاسم الثلاثي أو الكامل',
      countryCode: 'مفتاح الدولة',
      phone: 'رقم الهاتف',
      phonePlaceholder: 'مثال: 556053502',
      serviceType: 'نوع الخدمة المطلوبة',
      originCountry: 'بلد الانطلاق',
      originCity: 'مدينة المغادرة',
      pickupPoint: 'نقطة الانطلاق',
      originPlaceholder: 'مثال: الرياض / عدن / صنعاء / جدة',
      destination: 'الوجهة',
      targetCountry: 'الدولة المطلوبة',
      destinationPlaceholder: 'مثال: القاهرة / عمّان / مكة المكرمة / إسطنبول',
      travelDate: 'تاريخ السفر',
      expectedTravelDate: 'موعد الرحلة المتوقع',
      tripDate: 'موعد الرحلة',
      adultsCount: 'عدد المسافرين',
      travelersCount: 'عدد الأشخاص',
      childrenCount: 'عدد الأطفال (اختياري)',
      visaType: 'نوع التأشيرة',
      programType: 'نوع البرنامج',
      clearanceCountry: 'الدولة المطلوبة للموافقة الأمنية',
      transactionType: 'نوع المعاملة',
      details: 'تفاصيل إضافية',
      detailsPlaceholder: 'اذكر أي متطلبات إضافية مثل درجة السفر أو تفاصيل المرافقين...',
      inquiryDetailsPlaceholder: 'اكتب تفاصيل الاستفسار أو حالة الجواز أو الملاحظات المطلوبة...',
      relatedItem: 'الخدمة أو البرنامج المختار',
      submitBtn: 'تأكيد وإرسال الطلب',
      submitting: 'جاري التحقق وإرسال الطلب...',
      disclaimer:
        'ملاحظة مهمة: إرسال الطلب يسجل استفساراً رسمياً للمراجعة. لا تُعتمد التذاكر أو الحجوزات أو التكلفة إلا بعد التحقق الفعلي من التوافر والتواصل معك.',
      officialDecisionDisclaimer:
        'تنويه رسمي: يتولى المكتب تدقيق المستندات وتقديم ومتابعة الطلبات وفق الأنظمة المعتمدة، بينما يخضع قرار القبول والإصدار حصراً للجهات الرسمية المختصة دون وعود مسبقة.',
      successTitle: 'تم استلام طلبك بنجاح وهو قيد المراجعة',
      successSubtitle:
        'شكراً لتواصلك مع المسار للسفريات وخدمات الحج والعمرة. تم تسجيل طلبك برقم مرجعي خاص وهو الآن قيد المراجعة الأولية، وسيتواصل معك فريقنا بعد التحقق من التوافر والتفاصيل.',
      refLabel: 'الرقم المرجعي للطلب',
      trackThisOrderBtn: 'متابعة حالة هذا الطلب',
      newRequestBtn: 'تقديم طلب جديد',
      backHomeBtn: 'العودة إلى الرئيسية',
      whatsappDirectHeading: 'أو تواصل مباشرة عبر الواتساب الرسمي',
    },
    trackOrder: {
      pageTitle: 'تتبع حالة طلبك',
      pageSubtitle:
        'أدخل الرقم المرجعي للطلب ورقم الهاتف المرتبط به للاطلاع على المرحلة الحالية لمعاملتك بأمان وخصوصية.',
      refCodeLabel: 'الرقم المرجعي للطلب',
      refCodePlaceholder: 'مثال: MAS-2026-4812AB',
      phoneLabel: 'رقم الهاتف المسجل بالطلب',
      phonePlaceholder: 'مثال: 556053502',
      searchBtn: 'التحقق من حالة الطلب',
      searching: 'جاري التحقق الآمن...',
      notFoundTitle: 'لم يتم العثور على طلب مطابق',
      notFoundDesc:
        'يرجى التأكد من تطابق الرقم المرجعي ورقم الهاتف المدخل، أو التواصل المباشر مع فرع السعودية أو اليمن عبر الواتساب.',
      privacyBadge: 'استعلام مشفّر وخاص — لا يعرض بيانات العملاء الآخرين',
      statusReasonLabel: 'ملاحظة الإدارة / توضيح الحالة',
      submittedAtLabel: 'تاريخ تقديم الطلب',
      updatedAtLabel: 'آخر تحديث للحالة',
      destinationLabel: 'الوجهة / المسار',
      serviceLabel: 'الخدمة',
      escalationHeading: 'هل ترغب بالمتابعة المباشرة مع مستشارينا؟',
    },
    offers: {
      pageTitle: 'عروضنا',
      pageSubtitle:
        'تصفح جميع عروض المسار المصنفة حسب نوع الخدمة، مع تأكيد التوافر الفعلي والتفاصيل المعتمدة عند الطلب.',
      all: 'جميع العروض',
      hajj: 'عروض الحج',
      umrah: 'عروض العمرة',
      family_visit: 'عروض الزيارات العائلية',
      work_visa: 'عروض تأشيرات العمل',
      flight: 'عروض تذاكر الطيران',
      transport: 'عروض السفر والنقل الدولي',
      viewAllOffers: 'عرض جميع العروض',
      bookNow: 'احجز الآن',
      inquireOffer: 'استفسر عن العرض',
      requestOffer: 'اطلب هذا العرض',
      shareOffer: 'مشاركة العرض',
      copiedToast: 'تم نسخ رابط العرض للمشاركة.',
      priceUponRequest: 'يُعتمد السعر حسب التوافر عند الطلب',
      previousPriceLabel: 'السعر السابق',
      validUntilLabel: 'صالح حتى',
      validRangeLabel: 'صلاحية العرض',
      emptyCategory: 'ستُعلن العروض قريباً — يمكنك تقديم طلب خدمة مخصص وسيتواصل معك فريقنا بالتفاصيل المعتمدة.',
      requestCustomOffer: 'اطلب خدمة مخصصة',
    },
    hajjUmrah: {
      allTab: 'جميع البرامج',
      umrahTab: 'برامج العمرة',
      hajjTab: 'برامج الحج',
      accommodation: 'خيارات الإقامة',
      transport: 'خدمات النقل',
      duration: 'المدة',
      requestProgram: 'طلب هذا البرنامج',
      priceConfigurableNote: 'يُحدَّد السعر النهائي عند التواصل وفق التوافر الفعلي والموسم',
    },
    contact: {
      pageTitle: 'تواصل معنا',
      pageSubtitle:
        'يسعد فريق المسار للسفريات بخدمتكم والإجابة عن جميع استفساراتكم عبر فروعنا في السعودية واليمن.',
      saudiBranch: 'فرع المملكة العربية السعودية',
      yemenBranch: 'فرع الجمهورية اليمنية',
      phoneLabel: 'أرقام الهاتف المعتمدة',
      whatsappLabel: 'الواتساب المباشر',
      emailLabel: 'البريد الإلكتروني',
      addressLabel: 'نطاق الخدمة',
      hoursLabel: 'ساعات العمل',
      notConfiguredYet: 'يمكنك التواصل عبر الواتساب أو نموذج المراسلة أدناه',
      formTitle: 'أرسل استفسارك مباشرة',
      subjectLabel: 'موضوع الرسالة',
      messageLabel: 'نص الرسالة',
      sendBtn: 'إرسال الرسالة',
      sending: 'جاري التحقق والإرسال...',
      successToast: 'تم إرسال رسالتك بنجاح، وسيتواصل معك فريقنا قريباً.',
      socialTitle: 'حسابات التواصل الاجتماعي',
    },
    search: {
      placeholder: 'ابحث عن خدمة، تأشيرة، تذاكر طيران، نقل دولي، أو برنامج حج وعمرة...',
      title: 'البحث داخل الموقع',
      noResults: 'لم يتم العثور على نتائج مطابقة لبحثك.',
      servicesGroup: 'الخدمات',
      programsGroup: 'برامج الحج والعمرة',
      offersGroup: 'عروض السفر',
      destinationsGroup: 'الوجهات',
      faqGroup: 'الأسئلة الشائعة',
    },
    footer: {
      quickLinks: 'روابط سريعة',
      legalLinks: 'المعلومات والسياسات',
      privacy: 'سياسة الخصوصية',
      terms: 'الشروط والأحكام',
      faq: 'الأسئلة الشائعة',
      contactInfo: 'التواصل والفروع',
      rights: 'جميع الحقوق محفوظة — المسار للسفريات وخدمات الحج والعمرة',
      backToTop: 'العودة للأعلى',
    },
    common: {
      close: 'إغلاق',
      loading: 'جاري التحميل...',
      errorGeneric: 'حدث خطأ أثناء معالجة الطلب. يرجى المحاولة مجدداً.',
      whatsappHelp: 'تواصل عبر واتساب',
      whatsappNotConfigured: 'تواصل معنا عبر أزرار الواتساب أو نموذج الطلب',
      planTrip: 'اطلب ترتيب الرحلة',
      backToServices: 'العودة إلى أقسام الخدمات',
    },
  },
  en: {
    brandShort: 'AL MASAR',
    brandFull: 'AL MASAR TRAVEL & HAJJ SERVICES',
    nav: {
      home: 'Home',
      about: 'About Us',
      services: 'Services',
      hajjUmrah: 'Hajj & Umrah',
      offers: 'Offers',
      destinations: 'Destinations',
      trackOrder: 'Track Order',
      assistant: 'Al Masar AI',
      contact: 'Contact',
      bookNow: 'Request Service',
    },
    hero: {
      discoverServices: 'Discover Services',
      bookNow: 'Request Service Now',
      quickBookingTitle: 'Quick Service Inquiry',
      serviceLabel: 'Service Type',
      originLabel: 'Departure City',
      destinationLabel: 'Destination',
      dateLabel: 'Travel Date',
      travelersLabel: 'Travelers',
      proceedBooking: 'Continue Request',
    },
    sections: {
      servicesTitle: 'Our Services',
      servicesSubtitle:
        'An integrated travel portfolio organized into four dedicated divisions: Hajj & Umrah & Visas, Flight Tickets, International Transport, and Security Clearances.',
      discoverMore: 'View Details',
      exploreDivision: 'Explore Division',
      requestService: 'Request This Service',
      hajjUmrahTitle: 'Hajj & Umrah Programs',
      hajjUmrahSubtitle:
        'Dedicated coordination for Hajj and Umrah visas, nearby Haramain accommodations, and organized transport.',
      viewAllPrograms: 'View All Programs',
      offersTitle: 'Featured Offers',
      offersSubtitle:
        'Selected highlights across Hajj, Umrah, flights, and international transport — explore all categorized offers on our dedicated page.',
      destinationsTitle: 'Key Routes & Destinations',
      destinationsSubtitle:
        'Makkah & Madinah, Cairo & Amman, Yemenia Airways routes, and international global destinations.',
      whyTitle: 'Why Al Masar?',
      whySubtitle:
        'Built around transparent procedures, diverse travel coverage, and attentive human coordination.',
      aboutTitle: 'About Us',
      visionTitle: 'Our Vision',
      missionTitle: 'Our Mission',
      valuesTitle: 'Our Values',
      faqTitle: 'Frequently Asked Questions',
      faqSubtitle: 'Clear answers on service requests, documentation rules, and direct WhatsApp channels.',
      viewAllFaq: 'View All FAQs',
      readyToTravelTitle: 'Ready to Plan Your Journey or Submit an Inquiry?',
      readyToTravelDesc:
        'Submit your service request online using our dynamic form or reach our Saudi and Yemen desks directly on WhatsApp.',
      quickHubTitle: 'Quick Services Hub',
      quickHubSubtitle: 'Direct one-click access to our core services to start your request in seconds.',
      workflowTitle: 'How Service Requests Work',
      workflowSubtitle: 'A transparent 4-step workflow from request intake to confirmed coordination.',
      trackingOverviewTitle: 'How Request Tracking Works',
      trackingOverviewDesc:
        'Every request receives a private reference code you can enter on the Track Order page or share via WhatsApp.',
    },
    whyAlMasar: {
      items: [
        {
          title: 'Diverse Service Portfolio',
          desc: 'Comprehensive coverage across Hajj & Umrah, visas, Yemenia & global aviation, international coaches, and special clearances.',
        },
        {
          title: 'Effortless Multi-Step Requests',
          desc: 'Guided request forms adapt automatically to your chosen service so every necessary detail is captured cleanly.',
        },
        {
          title: 'Dedicated Client Care',
          desc: 'Personal follow-up for every inquiry with direct verification of live schedules and requirements.',
        },
        {
          title: 'Travel, Hajj & Umrah Expertise',
          desc: 'Organized itineraries for Guests of the Two Holy Mosques alongside work and family visit visa guidance.',
        },
        {
          title: 'Accessible Direct Communication',
          desc: 'Direct, responsive support through our dedicated WhatsApp and phone lines in Saudi Arabia and Yemen.',
        },
      ],
    },
    booking: {
      pageTitle: 'Request Your Service',
      pageSubtitle:
        'Complete the guided steps below—your request is recorded with a tracking reference for online status lookup.',
      step1Title: 'Select Service',
      step2Title: 'Traveler & Trip Details',
      step3Title: 'Review & Security Check',
      nextStepBtn: 'Continue',
      prevStepBtn: 'Previous Step',
      reviewHeading: 'Review Request Summary Before Submitting',
      antiSpamLabel: 'Security Check Against Automated Spam',
      antiSpamPlaceholder: 'Enter numeric answer',
      refreshChallenge: 'Refresh question',
      fullName: 'Full Name',
      fullNamePlaceholder: 'Enter your full name',
      countryCode: 'Country Code',
      phone: 'Phone Number',
      phonePlaceholder: 'e.g. 556053502',
      serviceType: 'Requested Service',
      originCountry: 'Departure Country',
      originCity: 'Departure City',
      pickupPoint: 'Departure Hub / Point',
      originPlaceholder: 'e.g. Riyadh / Aden / Sanaa / Jeddah',
      destination: 'Destination',
      targetCountry: 'Target Country',
      destinationPlaceholder: 'e.g. Cairo / Amman / Makkah / Istanbul',
      travelDate: 'Travel Date',
      expectedTravelDate: 'Expected Travel Window',
      tripDate: 'Departure Date',
      adultsCount: 'Travelers',
      travelersCount: 'Number of Persons',
      childrenCount: 'Children (optional)',
      visaType: 'Visa Type',
      programType: 'Program Type',
      clearanceCountry: 'Target Country for Clearance',
      transactionType: 'Transaction Type',
      details: 'Additional Details',
      detailsPlaceholder: 'Specify cabin preference, companions, or special requests...',
      inquiryDetailsPlaceholder: 'Provide your inquiry details, passport context, or questions...',
      relatedItem: 'Selected Service or Program',
      submitBtn: 'Confirm & Submit Request',
      submitting: 'Verifying & Submitting Request...',
      disclaimer:
        'Important Notice: Submitting this form registers an official inquiry. Tickets, bookings, and final pricing are only confirmed after live availability verification.',
      officialDecisionDisclaimer:
        'Transparency Notice: Our office assists with documentation review and submission follow-up in line with regulations; final visa or clearance approvals rest strictly with official authorities without guarantees.',
      successTitle: 'Request Received — Under Review',
      successSubtitle:
        'Thank you for contacting Al Masar Travel & Hajj Services. Your request has been logged for review and is not finalized until our advisors verify availability and contact you.',
      refLabel: 'Tracking Reference',
      trackThisOrderBtn: 'Track This Request',
      newRequestBtn: 'Submit Another Request',
      backHomeBtn: 'Return Home',
      whatsappDirectHeading: 'Or contact our branches directly on WhatsApp',
    },
    trackOrder: {
      pageTitle: 'Track Your Request',
      pageSubtitle:
        'Enter your request reference code together with the registered phone number to securely check your current progress.',
      refCodeLabel: 'Reference Code',
      refCodePlaceholder: 'e.g. MAS-2026-4812AB',
      phoneLabel: 'Registered Phone Number',
      phonePlaceholder: 'e.g. 556053502',
      searchBtn: 'Check Request Status',
      searching: 'Checking securely...',
      notFoundTitle: 'No Matching Request Found',
      notFoundDesc:
        'Please double-check your reference code and phone number, or contact our Saudi or Yemen advisors directly via WhatsApp.',
      privacyBadge: 'Hash-verified lookup — zero exposure of other customers’ records',
      statusReasonLabel: 'Status Note / Clarification',
      submittedAtLabel: 'Submitted On',
      updatedAtLabel: 'Last Updated',
      destinationLabel: 'Destination / Route',
      serviceLabel: 'Service',
      escalationHeading: 'Need direct follow-up with our advisors?',
    },
    offers: {
      pageTitle: 'Our Offers',
      pageSubtitle:
        'Browse all Al Masar offers organized by service category with verified details and live availability confirmation.',
      all: 'All Offers',
      hajj: 'Hajj Offers',
      umrah: 'Umrah Offers',
      family_visit: 'Family Visit Offers',
      work_visa: 'Work Visa Offers',
      flight: 'Flight Ticket Offers',
      transport: 'International Travel & Transport',
      viewAllOffers: 'View All Offers',
      bookNow: 'Book Now',
      inquireOffer: 'Inquire About Offer',
      requestOffer: 'Request This Offer',
      shareOffer: 'Share Offer',
      copiedToast: 'Offer link copied for sharing.',
      priceUponRequest: 'Confirmed upon live availability check',
      previousPriceLabel: 'Previously',
      validUntilLabel: 'Valid until',
      validRangeLabel: 'Offer Validity',
      emptyCategory: 'New verified offers will be announced soon — you can still request this service directly.',
      requestCustomOffer: 'Request Custom Service',
    },
    hajjUmrah: {
      allTab: 'All Programs',
      umrahTab: 'Umrah Programs',
      hajjTab: 'Hajj Programs',
      accommodation: 'Accommodation Options',
      transport: 'Transport Services',
      duration: 'Duration',
      requestProgram: 'Request This Program',
      priceConfigurableNote: 'Final pricing depends on season and live hotel availability',
    },
    contact: {
      pageTitle: 'Contact Us',
      pageSubtitle:
        'Our travel specialists across Saudi Arabia and Yemen are ready to assist with your bookings and inquiries.',
      saudiBranch: 'Saudi Arabia Line',
      yemenBranch: 'Yemen Line',
      phoneLabel: 'Official Phone Lines',
      whatsappLabel: 'Direct WhatsApp',
      emailLabel: 'Email Address',
      addressLabel: 'Regional Coverage',
      hoursLabel: 'Service Availability',
      notConfiguredYet: 'Reach us directly via WhatsApp or the inquiry form below',
      formTitle: 'Send a Direct Inquiry',
      subjectLabel: 'Subject',
      messageLabel: 'Your Message',
      sendBtn: 'Send Message',
      sending: 'Verifying & Sending...',
      successToast: 'Your message has been sent successfully. We will reply shortly.',
      socialTitle: 'Social Channels',
    },
    search: {
      placeholder: 'Search services, visas, flights, coach buses, or Hajj & Umrah...',
      title: 'Site Search',
      noResults: 'No matching results found.',
      servicesGroup: 'Services',
      programsGroup: 'Hajj & Umrah Programs',
      offersGroup: 'Travel Offers',
      destinationsGroup: 'Destinations',
      faqGroup: 'FAQ',
    },
    footer: {
      quickLinks: 'Quick Links',
      legalLinks: 'Information & Policies',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      faq: 'FAQ',
      contactInfo: 'Branches & Contact',
      rights: 'All Rights Reserved — Al Masar Travel & Hajj Services',
      backToTop: 'Back to Top',
    },
    common: {
      close: 'Close',
      loading: 'Loading...',
      errorGeneric: 'An error occurred while processing your request. Please try again.',
      whatsappHelp: 'Chat on WhatsApp',
      whatsappNotConfigured: 'Reach us directly via WhatsApp or the booking form',
      planTrip: 'Request Travel Arrangement',
      backToServices: 'Back to Service Divisions',
    },
  },
};
