import { AspectType, IranianExchangeId, Language, MoonPhaseKey, PlanetId, ZodiacSignId } from './types';

export interface AppDictionary {
  brand: {
    name: string;
    studio: string;
    studioLogo: string;
    studioUrl: string;
    designedBy: string;
  };
  nav: {
    terminal: string;
    cosmic: string;
    news: string;
    refreshBtn: string;
    refreshing: string;
    liveOn: string;
    livePaused: string;
    toggleTheme: string;
    switchLanguage: string;
  };
  terminal: {
    pageTitle: string;
    pageSubtitle: string;
    btcSpotTitle: string;
    consensusLabel: string;
    high24h: string;
    low24h: string;
    vol24h: string;
    tetherHubTitle: string;
    tetherAverage: string;
    spreadLabel: string;
    iranianExchanges: Record<IranianExchangeId, string>;
    activeVenuesLabel: string;
    bestBuy: string;
    bestSell: string;
    lastTrade: string;
    toman: string;
    rial: string;
    converterTitle: string;
    converterSource: string;
    weightedAvg: string;
    amountUsdt: string;
    amountToman: string;
    chartTitle: string;
    tvQuantMode: string;
    tvWidgetMode: string;
    candleMode: string;
    areaMode: string;
    emaOverlay: string;
    bbOverlay: string;
    volumeOverlay: string;
    indicatorsBtn: string;
    indicatorSearchPlaceholder: string;
    clearIndicatorsBtn: string;
    calibratedForLabel: string;
    overlayTag: string;
    oscillatorTag: string;
    activeOnChartTag: string;
    presetLabel: string;
    presetInstitutional: string;
    presetMomentum: string;
    presetSmartMoney: string;
    presetMinimal: string;
    catAll: string;
    catTrend: string;
    catMomentum: string;
    catVolatility: string;
    catVolume: string;
    catSmartMoney: string;
    open: string;
    high: string;
    low: string;
    close: string;
    volume: string;
    signalVerdictTitle: string;
    confidenceLabel: string;
    compositeScoreLabel: string;
    voteTallyLabel: string;
    bullishVotes: string;
    neutralVotes: string;
    bearishVotes: string;
    calibratedProfileLabel: string;
    entryZone: string;
    stopLoss: string;
    takeProfit1: string;
    takeProfit2: string;
    takeProfit3: string;
    riskReward: string;
    supportLevels: string;
    resistanceLevels: string;
    technicalWeight: string;
    fundamentalWeight: string;
    aiReasoningTitle: string;
    aiGenerateBtn: string;
    aiRegenerateBtn: string;
    aiLoading: string;
    aiEmptyHint: string;
    aiErrorPrefix: string;
    aiTechnicalHeading: string;
    aiFundamentalHeading: string;
    aiRiskHeading: string;
    aiHorizonHeading: string;
    indicatorMatrixTitle: string;
    indicatorMatrixSubtitle: string;
    matrixClickHint: string;
    biasAll: string;
    colIndicator: string;
    colCategory: string;
    colPeriod: string;
    colValue: string;
    colBias: string;
    colWeight: string;
    colPlot: string;
    colInterpretation: string;
    fundamentalsTitle: string;
    fearGreed: string;
    btcDominance: string;
    fundingRate: string;
    marketCap: string;
    exchangesTitle: string;
    colSource: string;
    colPriceUsd: string;
    colChange24h: string;
    colRange24h: string;
    colStatus: string;
    lastSync: string;
    statusLive: string;
    statusCached: string;
    statusUnavailable: string;
    biasBullish: string;
    biasBearish: string;
    biasNeutral: string;
    actions: {
      STRONG_BUY: string;
      BUY: string;
      NEUTRAL: string;
      SELL: string;
      STRONG_SELL: string;
    };
  };
  news: {
    pageTitle: string;
    pageSubtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    categories: {
      bitcoin: string;
      tether: string;
      macro: string;
      regulation: string;
    };
    impactLabel: string;
    impacts: {
      high: string;
      medium: string;
      low: string;
    };
    minRead: string;
    readArticle: string;
    closeArticle: string;
    keyTakeaway: string;
    emptyTitle: string;
    emptyReset: string;
    refreshNewsBtn: string;
    refreshingNews: string;
    lastSyncLabel: string;
    activeSourcesLabel: string;
    readSourceBtn: string;
    videoAvailableLabel: string;
    aiBriefBtn: string;
    aiBriefLoading: string;
    aiBriefRetryBtn: string;
    aiBriefHeading: string;
    aiMarketImpactHeading: string;
    relatedLinksHeading: string;
  };
  cosmic: {
    pageTitle: string;
    pageSubtitle: string;
    wheelTitle: string;
    wheelSubtitle: string;
    showGenesisLabel: string;
    transitOnlyLabel: string;
    allPlanetsLabel: string;
    selectedPlanetLabel: string;
    retrogradeTag: string;
    directTag: string;
    signalTitle: string;
    cosmicScoreLabel: string;
    priceScoreLabel: string;
    nasaRiskLabel: string;
    riskLevels: {
      low: string;
      moderate: string;
      elevated: string;
    };
    aiCosmicTitle: string;
    aiCosmicGenerate: string;
    aiCosmicRegenerate: string;
    aiCosmicLoading: string;
    aiCosmicHint: string;
    aiPlanetaryHeading: string;
    aiNasaHeading: string;
    aiRiskHeading: string;
    aiOutlookHeading: string;
    nasaSectionTitle: string;
    nasaKpLabel: string;
    nasaWindLabel: string;
    nasaFlaresLabel: string;
    nasaCmeLabel: string;
    nasaMoonLabel: string;
    nasaStatusQuiet: string;
    nasaStatusUnsettled: string;
    nasaStatusStorm: string;
    nasaRecentEventsTitle: string;
    nasaViewReport: string;
    nasaNoStorms: string;
    ephemerisTitle: string;
    ephemerisSubtitle: string;
    colPlanet: string;
    colSign: string;
    colLongitude: string;
    colSpeed: string;
    colMotion: string;
    colElement: string;
    aspectsTitle: string;
    colAspectPair: string;
    colAspectType: string;
    colTarget: string;
    colOrb: string;
    colPolarity: string;
    targetTransit: string;
    targetGenesis: string;
    polarityHarmonic: string;
    polarityTense: string;
    polarityNeutral: string;
    factorsTitle: string;
    planets: Record<PlanetId, string>;
    signs: Record<ZodiacSignId, string>;
    aspects: Record<AspectType, string>;
    moonPhases: Record<MoonPhaseKey, string>;
    elements: Record<'fire' | 'earth' | 'air' | 'water', string>;
  };
  footer: {
    description: string;
    sourcesTitle: string;
    sourcesList: string;
    stabilityNote: string;
    rights: string;
  };
}

export const DICTIONARY: Record<Language, AppDictionary> = {
  fa: {
    brand: {
      name: 'SharpSignal',
      studio: 'استودیو شارپ دیزاین',
      studioLogo: '#Design',
      studioUrl: 'https://SharpDesign.ir',
      designedBy: 'طراحی و مهندسی توسط',
    },
    nav: {
      terminal: 'ترمینال سیگنال و تتر',
      cosmic: 'تحلیل کیهانی بیت‌کوین',
      news: 'اخبار مالی و جهانی',
      refreshBtn: 'بروزرسانی',
      refreshing: 'در حال دریافت...',
      liveOn: 'بروزرسانی زنده فعال',
      livePaused: 'حالت کاملاً ایستا',
      toggleTheme: 'تغییر تم روشن / تیره',
      switchLanguage: 'تغییر زبان',
    },
    terminal: {
      pageTitle: 'ترمینال هوشمند بیت‌کوین و رصد لحظه‌ای تتر',
      pageSubtitle: 'محاسبات چندجانبه تکنیکال و فاندامنتال با تجمیع نرخ زنده بایننس، تریدینگ‌ویو، کوین‌مارکت‌کپ و ۵ صرافی برتر ایرانی',
      btcSpotTitle: 'نرخ جهانی بیت‌کوین (BTC/USDT)',
      consensusLabel: 'میانگین اجماع صرافی‌های معتبر',
      high24h: 'سقف ۲۴ساعت',
      low24h: 'کف ۲۴ساعت',
      vol24h: 'حجم ۲۴ساعت',
      tetherHubTitle: 'مرجع زنده تتر به تومان و ریال (۵ صرافی برتر ایرانی)',
      tetherAverage: 'میانگین بازار ۵ صرافی',
      spreadLabel: 'دامنه اختلاف قیمت (اسپرد)',
      iranianExchanges: {
        nobitex: 'نوبیتکس (Nobitex)',
        wallex: 'والکس (Wallex)',
        bitpin: 'بیت‌پین (Bitpin)',
        tabdeal: 'تبدیل (Tabdeal)',
        ompfinex: 'اوام‌پی فینکس (OMPFinex)',
      },
      activeVenuesLabel: 'صرافی‌های متصل زنده',
      bestBuy: 'کف ۲۴ساعت / خرید',
      bestSell: 'سقف ۲۴ساعت / فروش',
      lastTrade: 'آخرین معامله',
      toman: 'تومان',
      rial: 'ریال',
      converterTitle: 'مبدل سریع تتر و تومان',
      converterSource: 'مرجع محاسبه',
      weightedAvg: 'میانگین ۵ صرافی برتر',
      amountUsdt: 'مقدار تتر (USDT)',
      amountToman: 'معادل تومان',
      chartTitle: 'چارت تریدینگ‌ویو بیت‌کوین (BTC/USDT)',
      tvQuantMode: 'چارت کوانت + ۵۰ اندیکاتور',
      tvWidgetMode: 'تریدینگ‌ویو رسمی (Pro)',
      candleMode: 'کندل‌استیک',
      areaMode: 'خطی',
      emaOverlay: 'EMA',
      bbOverlay: 'بولینگر',
      volumeOverlay: 'حجم',
      indicatorsBtn: '۵۰ اندیکاتور برتر',
      indicatorSearchPlaceholder: 'جستجوی اندیکاتور (مثلاً Supertrend, RSI, VWAP)...',
      clearIndicatorsBtn: 'پاک‌سازی همه',
      calibratedForLabel: 'کالیبره‌شده برای تایم‌فریم',
      overlayTag: 'روی چارت قیمت',
      oscillatorTag: 'پنجره اسیلاتور',
      activeOnChartTag: 'فعال روی چارت',
      presetLabel: 'چیدمان‌های تریدرهای حرفه‌ای:',
      presetInstitutional: 'روند نهادی (EMA + Supertrend)',
      presetMomentum: 'اسکلپ و مومنتوم',
      presetSmartMoney: 'اسمارت‌مانی و نوسان',
      presetMinimal: 'پاک (پرایس‌اکشن)',
      catAll: 'همه (۵۰)',
      catTrend: 'روند (۱۴)',
      catMomentum: 'مومنتوم (۱۳)',
      catVolatility: 'نوسان و کانال (۸)',
      catVolume: 'حجم و نقدینگی (۸)',
      catSmartMoney: 'اسمارت‌مانی و ماکرو (۷)',
      open: 'باز',
      high: 'بیشترین',
      low: 'کمترین',
      close: 'بسته',
      volume: 'حجم',
      signalVerdictTitle: 'خروجی سیگنال عملیاتی ۵۰ اندیکاتور',
      confidenceLabel: 'ضریب اطمینان مدل',
      compositeScoreLabel: 'امتیاز ترکیبی',
      voteTallyLabel: 'اجماع ۵۰ اندیکاتور',
      bullishVotes: 'صعودی',
      neutralVotes: 'خنثی',
      bearishVotes: 'نزولی',
      calibratedProfileLabel: 'پروفایل کالیبراسیون',
      entryZone: 'ناحیه ورود بهینه',
      stopLoss: 'حد ضرر (SL)',
      takeProfit1: 'حد سود اول (TP1)',
      takeProfit2: 'حد سود دوم (TP2)',
      takeProfit3: 'حد سود سوم (TP3)',
      riskReward: 'نسبت ریسک به ریوارد',
      supportLevels: 'حمایت‌های کلیدی',
      resistanceLevels: 'مقاومت‌های کلیدی',
      technicalWeight: 'امتیاز ۵۰ اندیکاتور',
      fundamentalWeight: 'ساختار ماکرو',
      aiReasoningTitle: 'استدلال هوشمند هوش مصنوعی',
      aiGenerateBtn: 'تولید تحلیل هوشمند',
      aiRegenerateBtn: 'بروزرسانی تحلیل',
      aiLoading: 'در حال استنتاج بر اساس ۵۰ اندیکاتور و داده‌های زنده...',
      aiEmptyHint: 'برای دریافت استدلال هوشمند مبتنی بر اجماع ۵۰ اندیکاتور زنده و داده‌های فاندامنتال کلیک کنید.',
      aiErrorPrefix: 'خطا در تحلیل هوش مصنوعی:',
      aiTechnicalHeading: 'محرک‌های تکنیکال',
      aiFundamentalHeading: 'محرک‌های فاندامنتال و نقدینگی',
      aiRiskHeading: 'شرط ابطال و مدیریت ریسک',
      aiHorizonHeading: 'چشم‌انداز تایم‌فریم',
      indicatorMatrixTitle: 'ماتریس کامل ۵۰ اندیکاتور برتر جهان (کالیبره تایم‌فریم)',
      indicatorMatrixSubtitle: 'با کلیک روی هر اندیکاتور، به صورت مستقیم روی چارت تریدینگ‌ویو رسم یا پنهان می‌شود',
      matrixClickHint: 'کلیک = نمایش روی چارت',
      biasAll: 'همه جهات',
      colIndicator: 'اندیکاتور',
      colCategory: 'دسته',
      colPeriod: 'تنظیم تایم‌فریم',
      colValue: 'مقدار فعلی',
      colBias: 'جهت سیگنال',
      colWeight: 'وزن',
      colPlot: 'چارت',
      colInterpretation: 'تفسیر تحلیلی',
      fundamentalsTitle: 'شاخص‌های فاندامنتال و ساختار بازار',
      fearGreed: 'شاخص ترس و طمع',
      btcDominance: 'دامیننس بیت‌کوین',
      fundingRate: 'فاندینگ ریت آتی',
      marketCap: 'ارزش کل بازار کریپتو',
      exchangesTitle: 'جدول مقایسه منابع معتبر جهانی و داخلی',
      colSource: 'منبع / صرافی',
      colPriceUsd: 'قیمت (دلار)',
      colChange24h: 'تغییر ۲۴ساعت',
      colRange24h: 'بازه ۲۴ساعت',
      colStatus: 'وضعیت فید',
      lastSync: 'آخرین همگام‌سازی',
      statusLive: 'متصل و زنده',
      statusCached: 'کش پایدار',
      statusUnavailable: 'در دسترس نیست',
      biasBullish: 'صعودی (خرید)',
      biasBearish: 'نزولی (فروش)',
      biasNeutral: 'خنثی / انتظار',
      actions: {
        STRONG_BUY: 'خرید قوی',
        BUY: 'خرید',
        NEUTRAL: 'خنثی (نگهداری)',
        SELL: 'فروش',
        STRONG_SELL: 'فروش قوی',
      },
    },
    news: {
      pageTitle: 'دیده‌بان اخبار مالی، بیت‌کوین و بازار تتر',
      pageSubtitle: 'گزارش‌های تحلیلی اقتصاد کلان، جریان نقدینگی ETFها و تحولات بازار ارزهای دیجیتال',
      searchPlaceholder: 'جستجو در عنوان یا خلاصه خبر...',
      allCategories: 'همه موضوعات',
      categories: {
        bitcoin: 'بیت‌کوین و شبکه',
        tether: 'تتر و بازار ایران',
        macro: 'اقتصاد کلان',
        regulation: 'مقررات و ETF',
      },
      impactLabel: 'درجه اهمیت:',
      impacts: {
        high: 'اثرگذاری بالا',
        medium: 'اثرگذاری متوسط',
        low: 'اطلاع‌رسانی',
      },
      minRead: 'دقیقه مطالعه',
      readArticle: 'مطالعه گزارش کامل',
      closeArticle: 'بستن گزارش',
      keyTakeaway: 'جمع‌بندی تحلیلی',
      emptyTitle: 'خبری مطابق فیلتر انتخابی یافت نشد.',
      emptyReset: 'نمایش همه اخبار',
      refreshNewsBtn: 'بروزرسانی دستی اخبار',
      refreshingNews: 'در حال دریافت از خبرگزاری‌ها...',
      lastSyncLabel: 'آخرین بروزرسانی',
      activeSourcesLabel: 'منابع فعال',
      readSourceBtn: 'مشاهده خبر در منبع اصلی',
      videoAvailableLabel: 'دارای ویدیو / رسانه',
      aiBriefBtn: 'ترجمه فارسی و تحلیل کامل هوشمند',
      aiBriefLoading: 'در حال ترجمه و استخراج تاثیر اقتصادی...',
      aiBriefRetryBtn: 'تلاش مجدد تحلیل',
      aiBriefHeading: 'گزارش جامع فارسی و تحلیل اقتصادی',
      aiMarketImpactHeading: 'تاثیر مستقیم بر بیت‌کوین و بازارهای مالی',
      relatedLinksHeading: 'منابع و پیوندهای مرتبط',
    },
    cosmic: {
      pageTitle: 'تحلیل کیهانی بیت‌کوین و رصدخانه زنده ناسا',
      pageSubtitle: 'محاسبه دقیق زوایای کواکب، چرخه ماه، هم‌ترازی با چارت پیدایش بیت‌کوین (۲۰۰۹) و پایش زنده فعالیت خورشیدی ناسا و NOAA برای سیگنال‌دهی تایم‌فریم',
      wheelTitle: 'چرخ زنده دایره‌البروج و مدار کواکب',
      wheelSubtitle: 'موقعیت لحظه‌ای خورشید، ماه و سیارات منظومه شمسی بر روی محور ۱۲ برج فلکی',
      showGenesisLabel: 'نمایش چارت جنسیس بیت‌کوین',
      transitOnlyLabel: 'فقط گذر لحظه‌ای آسمان',
      allPlanetsLabel: 'نمایش همه کواکب',
      selectedPlanetLabel: 'کوکب انتخاب‌شده',
      retrogradeTag: 'بازگشتی (Retrograde)',
      directTag: 'حرکت مستقیم',
      signalTitle: 'سیگنال کیهانی تایم‌فریم',
      cosmicScoreLabel: 'امتیاز نجومی و ناسا',
      priceScoreLabel: 'همگرایی قیمت بیت‌کوین',
      nasaRiskLabel: 'ریسک طوفان خورشیدی',
      riskLevels: {
        low: 'پایدار (کم)',
        moderate: 'متوسط',
        elevated: 'بالا (هشدار نوسان)',
      },
      aiCosmicTitle: 'استدلال هوشمند کیهانی و مالی',
      aiCosmicGenerate: 'تولید استدلال کیهانی',
      aiCosmicRegenerate: 'بروزرسانی تحلیل',
      aiCosmicLoading: 'در حال تلفیق داده‌های رصدخانه ناسا، کواکب و قیمت زنده...',
      aiCosmicHint: 'برای دریافت تحلیل هوشمند ترکیبی از وضعیت کواکب، داده‌های زنده ناسا و قیمت لحظه‌ای بیت‌کوین در این تایم‌فریم کلیک کنید.',
      aiPlanetaryHeading: 'تحلیل زوایای کواکب و چرخه ماه',
      aiNasaHeading: 'اثر رصدخانه ناسا و میدان ژئومغناطیسی',
      aiRiskHeading: 'شرط ابطال و مدیریت ریسک کیهانی',
      aiOutlookHeading: 'چشم‌انداز تایم‌فریم انتخابی',
      nasaSectionTitle: 'تله‌متری زنده رصدخانه ناسا (DONKI) و NOAA',
      nasaKpLabel: 'شاخص ژئومغناطیسی Kp',
      nasaWindLabel: 'سرعت باد خورشیدی',
      nasaFlaresLabel: 'شراره‌های خورشیدی (۷ روز)',
      nasaCmeLabel: 'خروج جرم تاجی (CME)',
      nasaMoonLabel: 'فاز و روشنایی ماه',
      nasaStatusQuiet: 'آرام / عادی',
      nasaStatusUnsettled: 'ناآرام',
      nasaStatusStorm: 'طوفان ژئومغناطیسی',
      nasaRecentEventsTitle: 'رخدادهای ثبت‌شده رصدخانه ناسا',
      nasaViewReport: 'گزارش رسمی ناسا',
      nasaNoStorms: 'طوفان خورشیدی حادی در ۷ روز اخیر ثبت نشده است.',
      ephemerisTitle: 'جدول دقیق تقویم نجومی کواکب (JPL Ephemeris)',
      ephemerisSubtitle: 'محاسبه لحظه‌ای طول دایره‌البروجی، سرعت زاویه‌ای و وضعیت بازگشتی سیارات',
      colPlanet: 'کوکب / جرم',
      colSign: 'برج فلکی',
      colLongitude: 'طول نجومی',
      colSpeed: 'سرعت روزانه',
      colMotion: 'جهت حرکت',
      colElement: 'عنصر',
      aspectsTitle: 'زوایای هندسی فعال (Aspects)',
      colAspectPair: 'جفت کواکب',
      colAspectType: 'نوع زاویه',
      colTarget: 'مرجع سنجش',
      colOrb: 'انحراف (Orb)',
      colPolarity: 'قطبیت مالی',
      targetTransit: 'آسمان زنده',
      targetGenesis: 'جنسیس بیت‌کوین',
      polarityHarmonic: 'هماهنگ (حمایت رشد)',
      polarityTense: 'تنش‌زا (فشار یا شکست)',
      polarityNeutral: 'انطباق / هم‌ترازی',
      factorsTitle: 'ماتریس عوامل سازنده سیگنال کیهانی',
      planets: {
        sun: 'خورشید (Sun)',
        moon: 'ماه (Moon)',
        mercury: 'عطارد (Mercury)',
        venus: 'زهره (Venus)',
        mars: 'مریخ (Mars)',
        jupiter: 'مشتری (Jupiter)',
        saturn: 'زحل (Saturn)',
        uranus: 'اورانوس (Uranus)',
        neptune: 'نپتون (Neptune)',
        pluto: 'پلوتو (Pluto)',
      },
      signs: {
        aries: 'حمل (Aries)',
        taurus: 'ثور (Taurus)',
        gemini: 'جوزا (Gemini)',
        cancer: 'سرطان (Cancer)',
        leo: 'اسد (Leo)',
        virgo: 'سنبله (Virgo)',
        libra: 'میزان (Libra)',
        scorpio: 'عقرب (Scorpio)',
        sagittarius: 'قوس (Sagittarius)',
        capricorn: 'جدی (Capricorn)',
        aquarius: 'دلو (Aquarius)',
        pisces: 'حوت (Pisces)',
      },
      aspects: {
        conjunction: 'مقارنه (۰°)',
        sextile: 'تسدیس (۶۰°)',
        square: 'تربیع (۹۰°)',
        trine: 'تثلیث (۱۲۰°)',
        opposition: 'مقابله (۱۸۰°)',
      },
      moonPhases: {
        new_moon: 'ماه نو (New Moon)',
        waxing_crescent: 'هلال افزایشی',
        first_quarter: 'تربیع اول',
        waxing_gibbous: 'محدب افزایشی',
        full_moon: 'ماه کامل (Full Moon)',
        waning_gibbous: 'محدب کاهشی',
        last_quarter: 'تربیع آخر',
        waning_crescent: 'هلال کاهشی',
      },
      elements: {
        fire: 'آتش',
        earth: 'خاک',
        air: 'هوا',
        water: 'آب',
      },
    },
    footer: {
      description: 'پلتفرم تخصصی پایش زنده بیت‌کوین، تحلیل کیهانی ناسا، قیمت واقعی تتر به تومان و ریال از ۵ صرافی برتر ایرانی و سیگنال‌دهی چندجانبه تکنیکال و فاندامنتال.',
      sourcesTitle: 'منابع داده و شاخص‌ها',
      sourcesList: 'نوبیتکس · والکس · بیت‌پین · تبدیل · اوام‌پی فینکس · بایننس · تریدینگ‌ویو · ناسا',
      stabilityNote: 'بروزرسانی آرام بدون ریلود صفحه · مناسب پایش مداوم',
      rights: 'تمامی حقوق برای SharpSignal محفوظ است.',
    },
  },
  en: {
    brand: {
      name: 'SharpSignal',
      studio: 'Sharp Design Studio',
      studioLogo: '#Design',
      studioUrl: 'https://SharpDesign.ir',
      designedBy: 'Designed & Engineered by',
    },
    nav: {
      terminal: 'Bitcoin & Tether Terminal',
      cosmic: 'Cosmic Analysis',
      news: 'Financial News',
      refreshBtn: 'Refresh',
      refreshing: 'Syncing...',
      liveOn: 'Live Stream On',
      livePaused: 'Static Mode',
      toggleTheme: 'Toggle Light / Dark Theme',
      switchLanguage: 'Switch Language',
    },
    terminal: {
      pageTitle: 'Bitcoin Quantitative Terminal & Live Tether Monitor',
      pageSubtitle: 'Multi-factor technical and fundamental signals backed by Binance, TradingView, CoinMarketCap, and 5 live Iranian exchanges.',
      btcSpotTitle: 'Global Bitcoin Spot (BTC/USDT)',
      consensusLabel: 'Multi-Exchange Consensus Price',
      high24h: '24h High',
      low24h: '24h Low',
      vol24h: '24h Volume',
      tetherHubTitle: 'Live Tether to Toman & Rial (5 Top Iranian Exchanges)',
      tetherAverage: '5-Exchange Average USDT',
      spreadLabel: 'Inter-Exchange Spread',
      iranianExchanges: {
        nobitex: 'Nobitex',
        wallex: 'Wallex',
        bitpin: 'Bitpin',
        tabdeal: 'Tabdeal',
        ompfinex: 'OMPFinex',
      },
      activeVenuesLabel: 'Live Connected Venues',
      bestBuy: '24h Low / Bid',
      bestSell: '24h High / Ask',
      lastTrade: 'Last Trade',
      toman: 'Toman',
      rial: 'Rial',
      converterTitle: 'USDT / Toman Quick Converter',
      converterSource: 'Rate Source',
      weightedAvg: '5-Exchange Average',
      amountUsdt: 'Amount (USDT)',
      amountToman: 'Equivalent (Toman)',
      chartTitle: 'TradingView Bitcoin Chart (BTC/USDT)',
      tvQuantMode: '50-Indicator Quant Chart',
      tvWidgetMode: 'TradingView Pro Widget',
      candleMode: 'Candles',
      areaMode: 'Area',
      emaOverlay: 'EMA',
      bbOverlay: 'Bollinger',
      volumeOverlay: 'Volume',
      indicatorsBtn: '50 Top Indicators',
      indicatorSearchPlaceholder: 'Search indicator (e.g. Supertrend, RSI, VWAP)...',
      clearIndicatorsBtn: 'Clear All',
      calibratedForLabel: 'Calibrated for',
      overlayTag: 'Price Overlay',
      oscillatorTag: 'Lower Pane',
      activeOnChartTag: 'Active on Chart',
      presetLabel: 'Pro Trader Presets:',
      presetInstitutional: 'Institutional Trend',
      presetMomentum: 'Scalp & Momentum',
      presetSmartMoney: 'Smart Money & Volatility',
      presetMinimal: 'Clean Price Action',
      catAll: 'All (50)',
      catTrend: 'Trend (14)',
      catMomentum: 'Momentum (13)',
      catVolatility: 'Volatility (8)',
      catVolume: 'Volume (8)',
      catSmartMoney: 'Smart Money (7)',
      open: 'O',
      high: 'H',
      low: 'L',
      close: 'C',
      volume: 'Vol',
      signalVerdictTitle: '50-Indicator Actionable Verdict',
      confidenceLabel: 'Model Confidence',
      compositeScoreLabel: 'Composite Score',
      voteTallyLabel: '50-Indicator Consensus',
      bullishVotes: 'Bullish',
      neutralVotes: 'Neutral',
      bearishVotes: 'Bearish',
      calibratedProfileLabel: 'Calibration Profile',
      entryZone: 'Optimal Entry Zone',
      stopLoss: 'Stop Loss (SL)',
      takeProfit1: 'Take Profit 1 (TP1)',
      takeProfit2: 'Take Profit 2 (TP2)',
      takeProfit3: 'Take Profit 3 (TP3)',
      riskReward: 'Risk / Reward',
      supportLevels: 'Key Support',
      resistanceLevels: 'Key Resistance',
      technicalWeight: '50-Ind Technical',
      fundamentalWeight: 'Macro Score',
      aiReasoningTitle: 'Smart AI Signal Reasoning',
      aiGenerateBtn: 'Generate AI Thesis',
      aiRegenerateBtn: 'Update Thesis',
      aiLoading: 'Synthesizing 50 calibrated indicators & live market structure...',
      aiEmptyHint: 'Generate an AI-backed analytical thesis combining all 50 live calibrated indicators and fundamental metrics.',
      aiErrorPrefix: 'AI Reasoning Error:',
      aiTechnicalHeading: 'Technical Drivers',
      aiFundamentalHeading: 'Fundamental & Liquidity Drivers',
      aiRiskHeading: 'Risk & Invalidation',
      aiHorizonHeading: 'Timeframe Horizon',
      indicatorMatrixTitle: '50 Top Global Indicators Matrix (Timeframe-Calibrated)',
      indicatorMatrixSubtitle: 'Click any indicator row to plot or remove it live on the TradingView chart above',
      matrixClickHint: 'Click row to toggle on chart',
      biasAll: 'All Biases',
      colIndicator: 'Indicator',
      colCategory: 'Category',
      colPeriod: 'TF Setting',
      colValue: 'Reading',
      colBias: 'Signal Bias',
      colWeight: 'Weight',
      colPlot: 'Chart',
      colInterpretation: 'Analytical Interpretation',
      fundamentalsTitle: 'Fundamental & Market Structure',
      fearGreed: 'Fear & Greed Index',
      btcDominance: 'BTC Dominance',
      fundingRate: 'Perp Funding Rate',
      marketCap: 'Total Crypto Cap',
      exchangesTitle: 'Trusted Global & Local Price Feeds',
      colSource: 'Exchange / Reference',
      colPriceUsd: 'Price (USD)',
      colChange24h: '24h Change',
      colRange24h: '24h Range',
      colStatus: 'Feed Status',
      lastSync: 'Last Sync',
      statusLive: 'Live',
      statusCached: 'Cached',
      statusUnavailable: 'Unavailable',
      biasBullish: 'Bullish',
      biasBearish: 'Bearish',
      biasNeutral: 'Neutral',
      actions: {
        STRONG_BUY: 'STRONG BUY',
        BUY: 'BUY',
        NEUTRAL: 'NEUTRAL / HOLD',
        SELL: 'SELL',
        STRONG_SELL: 'STRONG SELL',
      },
    },
    news: {
      pageTitle: 'Financial & Crypto Intelligence Feed',
      pageSubtitle: 'Macroeconomic updates, institutional Bitcoin ETF flows, and Tether liquidity coverage',
      searchPlaceholder: 'Search headlines or summaries...',
      allCategories: 'All Topics',
      categories: {
        bitcoin: 'Bitcoin & Network',
        tether: 'Tether & Local Liquidity',
        macro: 'Macroeconomics',
        regulation: 'Regulation & ETFs',
      },
      impactLabel: 'Market Impact:',
      impacts: {
        high: 'High Impact',
        medium: 'Medium Impact',
        low: 'Briefing',
      },
      minRead: 'min read',
      readArticle: 'Read Full Briefing',
      closeArticle: 'Close Briefing',
      keyTakeaway: 'Analytical Takeaway',
      emptyTitle: 'No articles match your current filter.',
      emptyReset: 'Show All News',
      refreshNewsBtn: 'Refresh Global News',
      refreshingNews: 'Fetching live wires...',
      lastSyncLabel: 'Last Updated',
      activeSourcesLabel: 'Live Wires',
      readSourceBtn: 'Read Original Report',
      videoAvailableLabel: 'Video / Rich Media',
      aiBriefBtn: 'Generate AI Full Briefing',
      aiBriefLoading: 'Synthesizing full macro & market briefing...',
      aiBriefRetryBtn: 'Retry AI Briefing',
      aiBriefHeading: 'Comprehensive Macro & Market Briefing',
      aiMarketImpactHeading: 'Direct Bitcoin & Macro Market Impact',
      relatedLinksHeading: 'Source & Related Links',
    },
    cosmic: {
      pageTitle: 'Cosmic Bitcoin Analysis & Live NASA Observatory',
      pageSubtitle: 'JPL-validated planetary longitudes, lunar cycles, Bitcoin Genesis (2009) natal transits, and live NASA DONKI & NOAA space-weather telemetry calibrated to your timeframe.',
      wheelTitle: 'Live Zodiac & Planetary Orbital Wheel',
      wheelSubtitle: 'Real-time ecliptic positions of Sun, Moon, and Solar System planets across the 12 zodiac sectors',
      showGenesisLabel: 'Overlay BTC Genesis Chart',
      transitOnlyLabel: 'Live Sky Transits Only',
      allPlanetsLabel: 'All Celestial Bodies',
      selectedPlanetLabel: 'Selected Body',
      retrogradeTag: 'Retrograde',
      directTag: 'Direct Motion',
      signalTitle: 'Timeframe Cosmic Signal',
      cosmicScoreLabel: 'Cosmic & NASA Score',
      priceScoreLabel: 'Live BTC Price Score',
      nasaRiskLabel: 'Solar Storm Risk',
      riskLevels: {
        low: 'Nominal (Low)',
        moderate: 'Moderate',
        elevated: 'Elevated (Volatility Alert)',
      },
      aiCosmicTitle: 'Smart AI Astro-Financial Reasoning',
      aiCosmicGenerate: 'Generate Cosmic Thesis',
      aiCosmicRegenerate: 'Update Cosmic Thesis',
      aiCosmicLoading: 'Synthesizing NASA observatory data, planetary aspects & live BTC...',
      aiCosmicHint: 'Click to generate an AI-backed financial astrology thesis integrating live NASA solar telemetry, planetary aspects, and real-time BTC price.',
      aiPlanetaryHeading: 'Planetary & Lunar Drivers',
      aiNasaHeading: 'NASA Observatory & Geomagnetic Impact',
      aiRiskHeading: 'Cosmic Risk & Invalidation',
      aiOutlookHeading: 'Selected Timeframe Outlook',
      nasaSectionTitle: 'Live NASA (DONKI) & NOAA Space-Weather Telemetry',
      nasaKpLabel: 'Planetary Kp Index',
      nasaWindLabel: 'Solar Wind Speed',
      nasaFlaresLabel: 'Solar Flares (7d)',
      nasaCmeLabel: 'Coronal Mass Ejections',
      nasaMoonLabel: 'Lunar Phase & Illumination',
      nasaStatusQuiet: 'Quiet / Nominal',
      nasaStatusUnsettled: 'Unsettled',
      nasaStatusStorm: 'Geomagnetic Storm',
      nasaRecentEventsTitle: 'Latest NASA Observatory Logs',
      nasaViewReport: 'NASA Event Report',
      nasaNoStorms: 'No major solar storms recorded over the trailing 7 days.',
      ephemerisTitle: 'Precision Planetary Ephemeris (JPL-Validated)',
      ephemerisSubtitle: 'Real-time geocentric ecliptic longitude, daily angular velocity, and retrograde status',
      colPlanet: 'Celestial Body',
      colSign: 'Zodiac Sign',
      colLongitude: 'Longitude',
      colSpeed: 'Daily Speed',
      colMotion: 'Motion',
      colElement: 'Element',
      aspectsTitle: 'Active Geometric Aspects',
      colAspectPair: 'Planetary Pair',
      colAspectType: 'Aspect',
      colTarget: 'Reference Frame',
      colOrb: 'Orb',
      colPolarity: 'Financial Polarity',
      targetTransit: 'Live Sky',
      targetGenesis: 'BTC Genesis',
      polarityHarmonic: 'Harmonic (Constructive)',
      polarityTense: 'Tense (Breakout / Stress)',
      polarityNeutral: 'Conjunction / Alignment',
      factorsTitle: 'Cosmic Signal Factor Breakdown',
      planets: {
        sun: 'Sun',
        moon: 'Moon',
        mercury: 'Mercury',
        venus: 'Venus',
        mars: 'Mars',
        jupiter: 'Jupiter',
        saturn: 'Saturn',
        uranus: 'Uranus',
        neptune: 'Neptune',
        pluto: 'Pluto',
      },
      signs: {
        aries: 'Aries',
        taurus: 'Taurus',
        gemini: 'Gemini',
        cancer: 'Cancer',
        leo: 'Leo',
        virgo: 'Virgo',
        libra: 'Libra',
        scorpio: 'Scorpio',
        sagittarius: 'Sagittarius',
        capricorn: 'Capricorn',
        aquarius: 'Aquarius',
        pisces: 'Pisces',
      },
      aspects: {
        conjunction: 'Conjunction (0°)',
        sextile: 'Sextile (60°)',
        square: 'Square (90°)',
        trine: 'Trine (120°)',
        opposition: 'Opposition (180°)',
      },
      moonPhases: {
        new_moon: 'New Moon',
        waxing_crescent: 'Waxing Crescent',
        first_quarter: 'First Quarter',
        waxing_gibbous: 'Waxing Gibbous',
        full_moon: 'Full Moon',
        waning_gibbous: 'Waning Gibbous',
        last_quarter: 'Last Quarter',
        waning_crescent: 'Waning Crescent',
      },
      elements: {
        fire: 'Fire',
        earth: 'Earth',
        air: 'Air',
        water: 'Water',
      },
    },
    footer: {
      description: 'Dedicated live Bitcoin quantitative terminal, NASA cosmic observatory analysis, and real-time 5-exchange Iranian Tether-to-Toman & Rial monitor.',
      sourcesTitle: 'Verified Reference Feeds',
      sourcesList: 'Nobitex · Wallex · Bitpin · Tabdeal · OMPFinex · Binance · TradingView · NASA DONKI',
      stabilityNote: 'Zero-reload live updates · Built for continuous monitoring',
      rights: 'All rights reserved by SharpSignal.',
    },
  },
};
