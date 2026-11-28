import { FinancialNewsItem } from '../types';

export const FINANCIAL_NEWS: FinancialNewsItem[] = [
  {
    id: 'btc-institutional-etf-liquidity',
    category: 'bitcoin',
    source: 'CoinMarketCap Research',
    publishedAt: '2026-11-28',
    readMinutes: 4,
    impact: 'high',
    title: {
      fa: 'جریان ورودی صندوق‌های اسپات بیت‌کوین و کاهش موجودی صرافی‌های متمرکز',
      en: 'Spot Bitcoin ETF Net Inflows Tighten Centralized Exchange Liquidity Reserves',
    },
    summary: {
      fa: 'تداوم انباشت نهادی در صندوق‌های اسپات همزمان با خروج بیت‌کوین از کیف‌پول صرافی‌های بزرگ، عرضه قابل معامله در دفتر سفارشات را محدودتر کرده است.',
      en: 'Sustained institutional allocation into spot ETFs paired with steady BTC withdrawals from major exchanges continues to compress liquid orderbook supply.',
    },
    body: {
      fa: [
        'بررسی داده‌های آن‌چین و جریان نقدینگی صرافی‌های مرجع نشان می‌دهد نسبت ذخیره بیت‌کوین در صرافی‌های اسپات به سطوح پایین چندساله نزدیک شده است. این روند در شرایطی رخ می‌دهد که سفارش‌های خرید بلوکی در تایم‌فریم روزانه از کف‌های حمایتی دفاع می‌کنند.',
        'از منظر ساختار بازار مشتقات، ثبات نسبی فاندینگ ریت در بازه‌های مثبت متعادل بیانگر آن است که تقاضای فعلی بیش از آنکه ناشی از اهرم‌های پرریسک کوتاه‌مدت باشد، از خرید اسپات و جریان سرمایه‌گذاری میان‌مدت تغذیه می‌شود.',
        'تحلیلگران تکنیکال تأکید دارند هم‌راستایی میانگین متحرک‌های ۵۰ و ۲۰۰ روزه در کنار حفظ حجم معاملات بالاتر از میانگین ۲۰ روزه، کلیدی‌ترین شرط برای ادامه حرکت روندی بدون اصلاح‌های فرسایشی عمیق است.',
      ],
      en: [
        'Orderbook depth and on-chain custody metrics across major spot venues indicate that centralized exchange BTC reserves remain near multi-year lows, reinforcing structural bid support during intraday pullbacks.',
        'In derivatives markets, balanced perpetual funding rates suggest current price discovery is primarily spot-driven rather than fueled by excessive speculative leverage.',
        'Quantitative desks highlight that maintaining alignment above the 50-period and 200-period exponential moving averages with steady volume participation remains essential for trend continuation.',
      ],
    },
    keyTakeaway: {
      fa: 'رصد همزمان فاندینگ ریت و حجم اسپات بایننس نشان می‌دهد فشار خرید واقعی بر سفته‌بازی کوتاه‌مدت غلبه دارد.',
      en: 'Spot absorption combined with moderate funding signals constructive structural demand.',
    },
  },
  {
    id: 'usdt-toman-five-exchange-liquidity',
    category: 'tether',
    source: 'Tehran Liquidity Desk',
    publishedAt: '2026-11-28',
    readMinutes: 3,
    impact: 'high',
    title: {
      fa: 'تحلیل همبستگی نرخ تتر در ۵ صرافی برتر ایران (نوبیتکس، والکس، بیت‌پین، تبدیل و اوام‌پی فینکس)',
      en: 'Analyzing Live USDT/Toman Spread & Liquidity Across Top 5 Iranian Exchanges',
    },
    summary: {
      fa: 'مقایسه عمق دفتر سفارشات تتر/تومان در صرافی‌های نوبیتکس، والکس، بیت‌پین، تبدیل و اوام‌پی فینکس نشان می‌دهد آربیتراژ میان بازارها در زمان نوسانات سریع افزایش می‌یابد.',
      en: 'Comparing live USDT/IRR orderbooks across Nobitex, Wallex, Bitpin, Tabdeal, and OMPFinex reveals how inter-exchange spreads expand during volatile macro windows before converging.',
    },
    body: {
      fa: [
        'بازار تتر به تومان و ریال به عنوان مهم‌ترین لنگر نقدینگی ارزی در اکوسیستم دیجیتال ایران، واکنش سریعی به تغییرات تقاضای حواله‌ای و نوسانات شدید بیت‌کوین نشان می‌دهد.',
        'در ساعات اوج معاملات، اختلاف قیمت در صرافی‌های نوبیتکس، والکس، بیت‌پین، تبدیل و اوام‌پی فینکس می‌تواند فرصت‌های آربیتراژی قابل توجهی بسازد. پایش همزمان هر ۵ مرجع به معامله‌گران کمک می‌کند سفارش‌های خود را با لغزش قیمتی کمتر اجرا کنند.',
        'استفاده از میانگین وزنی قیمت ۵ صرافی متصل در محاسبه ارزش تومانی سبد بیت‌کوین، تصویری دقیق‌تر و واقعی‌تر از نرخ تک‌صرافی ارائه می‌دهد.',
      ],
      en: [
        'The Iranian USDT/Toman & Rial market serves as the primary liquidity bridge for domestic crypto participants, reacting swiftly to both local FX demand and sharp Bitcoin volatility.',
        'During peak trading sessions, temporary price dispersion across Nobitex, Wallex, Bitpin, Tabdeal, and OMPFinex creates measurable arbitrage bands. Tracking all 5 venues side by side reduces execution slippage.',
        'Calculating Toman-denominated BTC exposure via a 5-exchange averaged benchmark yields cleaner valuation parity than relying on a single venue.',
      ],
    },
    keyTakeaway: {
      fa: 'مقایسه لحظه‌ای ۵ صرافی نوبیتکس، والکس، بیت‌پین، تبدیل و اوام‌پی فینکس پیش از ثبت سفارش تومانی هزینه اسپرد را به شکل محسوسی کاهش می‌دهد.',
      en: 'Monitoring live dispersion across Nobitex, Wallex, Bitpin, Tabdeal, and OMPFinex optimizes entry and exit pricing.',
    },
  },
  {
    id: 'macro-fed-liquidity-yields',
    category: 'macro',
    source: 'Global Macro Wire',
    publishedAt: '2026-11-27',
    readMinutes: 5,
    impact: 'high',
    title: {
      fa: 'تاثیر سیاست‌های نرخ بهره و بازده اوراق خزانه بر دارایی‌های پرریسک و بیت‌کوین',
      en: 'Central Bank Liquidity Guidance & Treasury Yields Shape Bitcoin Risk Appetite',
    },
    summary: {
      fa: 'کاهش نوسانات شاخص دلار (DXY) و بازنگری بازارها در مسیر نرخ بهره فدرال رزرو، همبستگی بیت‌کوین با نقدینگی کلان جهانی را پررنگ‌تر کرده است.',
      en: 'Cooling US Dollar Index momentum and shifting rate-cut expectations continue to drive Bitcoin sensitivity to global dollar liquidity.',
    },
    body: {
      fa: [
        'بیت‌کوین طی فصل‌های اخیر بیش از پیش به عنوان شاخص حساس به نقدینگی کلان (Global M2) عمل کرده است. هرگونه نشانه از کاهش فشار انقباضی بانک‌های مرکزی، به سرعت در جریان سرمایه صندوق‌های دیجیتال منعکس می‌شود.',
        'در مقابل، جهش ناگهانی بازده اوراق ۱۰ ساله خزانه‌داری آمریکا معمولاً با احتیاط کوتاه‌مدت در بازار مشتقات و کاهش موقت اشتهای ریسک همراه است.',
        'ترکیب داده‌های اقتصاد کلان با اندیکاتورهای مومنتوم نظیر RSI و MACD به تریدرها اجازه می‌دهد بین اصلاح‌های موقت کلان و تغییر روند ساختاری تمایز قائل شوند.',
      ],
      en: [
        'Bitcoin continues to trade as a high-beta barometer of global dollar liquidity (M2), responding rapidly to shifts in central bank balance-sheet expectations.',
        'Sudden spikes in 10-year Treasury yields tend to trigger short-term deleveraging across crypto perpetual contracts before spot buyers step back in.',
        'Blending macro yield awareness with momentum indicators such as RSI and MACD helps separate temporary macro pullbacks from structural reversals.',
      ],
    },
    keyTakeaway: {
      fa: 'شاخص دلار و انتظارات نرخ بهره همچنان مهم‌ترین متغیر فاندامنتال بیرونی برای تایم‌فریم‌های روزانه و هفتگی بیت‌کوین هستند.',
      en: 'Dollar liquidity and real yields remain the primary external macro drivers on daily and weekly BTC timeframes.',
    },
  },
  {
    id: 'tradingview-volatility-compression',
    category: 'bitcoin',
    source: 'Quantitative Desk',
    publishedAt: '2026-11-26',
    readMinutes: 4,
    impact: 'medium',
    title: {
      fa: 'فشردگی باند بولینگر در نمودار ۴ ساعته و اهمیت تایید حجم در شکست‌ها',
      en: 'Bollinger Band Compression & Volume Confirmation in Breakout Setups',
    },
    summary: {
      fa: 'بررسی رفتار تاریخی بیت‌کوین نشان می‌دهد دوره‌های افت شدید نوسان (ATR پایین) معمولاً پیش‌درآمد حرکات جهت‌دار پرقدرت هستند.',
      en: 'Historical BTC volatility regimes show that tight Bollinger bandwidth and compressed ATR frequently precede high-momentum directional expansions.',
    },
    body: {
      fa: [
        'زمانی که پهنای باند بولینگر کاهش می‌یابد و اندیکاتور ATR به کف‌های دوره‌ای می‌رسد، بازار در حال تجمیع سفارش‌های بزرگ در محدوده رنج است.',
        'برای جلوگیری از افتادن در تله شکست‌های جعلی (Fakeout)، مدل‌های کوانتیتیو عبور همزمان حجم معاملات از ۱.۲ برابر میانگین متحرک حجم را به عنوان فیلتر تایید اجباری در نظر می‌گیرند.',
        'تنظیم حد ضرر پویا بر مبنای ۱.۲ برابر ATR کمک می‌کند نوسانات طبیعی کندل‌ها باعث فعال شدن زودهنگام استاپ‌لاس نشود.',
      ],
      en: [
        'Periods of Bollinger Band squeeze alongside declining Average True Range (ATR) reflect tight institutional accumulation or distribution ranges.',
        'To filter false breakouts, systematic strategies require volume expansion above 1.2x the 20-period baseline alongside MACD histogram alignment.',
        'Calibrating stop-loss distances as a multiple of ATR(14) prevents premature stop-outs from routine intraday wicks.',
      ],
    },
    keyTakeaway: {
      fa: 'همراهی شکست قیمتی با جهش حجم و تنظیم حد ضرر بر پایه ATR دقت معاملات را به شکل چشمگیری افزایش می‌دهد.',
      en: 'Pairing breakouts with volume expansion and ATR-scaled stops materially improves risk-adjusted execution.',
    },
  },
  {
    id: 'regulation-stablecoin-frameworks',
    category: 'regulation',
    source: 'Policy Watch',
    publishedAt: '2026-11-25',
    readMinutes: 3,
    impact: 'medium',
    title: {
      fa: 'استانداردهای جدید شفافیت ذخایر استیبل‌کوین‌ها در بازارهای بین‌المللی',
      en: 'Global Stablecoin Reserve Transparency Rules Strengthen Market Confidence',
    },
    summary: {
      fa: 'گزارش‌های حسابرسی فصلی و الزامات نگهداری دارایی‌های نقدشونده برای ناشران تتر و استیبل‌کوین‌ها، ریسک سیستماتیک بازار اسپات را کاهش داده است.',
      en: 'Quarterly reserve attestations and liquid Treasury backing mandates continue to reinforce confidence in major stablecoin settlement rails.',
    },
    body: {
      fa: [
        'چارچوب‌های نظارتی جدید در مراکز مالی بزرگ جهان، ناشران استیبل‌کوین‌ها را ملزم به انتشار گزارش‌های دوره‌ای پشتوانه اوراق خزانه کوتاه‌مدت و نقدینگی بانکی کرده است.',
        'این شفافیت باعث شده حجم تسویه روزانه بر بستر تتر (USDT) به عنوان جفت‌ارز اصلی معاملات بیت‌کوین در بایننس و سایر صرافی‌های بین‌المللی و داخلی همچنان در صدر باقی بماند.',
      ],
      en: [
        'Updated digital-asset frameworks across major financial hubs enforce strict short-term Treasury backing and regular attestation disclosures for major stablecoin issuers.',
        'Enhanced reserve clarity sustains USDT as the dominant quote currency across global and regional Bitcoin orderbooks.',
      ],
    },
    keyTakeaway: {
      fa: 'شفافیت ذخایر استیبل‌کوین‌ها ثبات جفت‌ارز BTC/USDT را در دوره‌های نوسانی تقویت می‌کند.',
      en: 'Stronger reserve reporting reduces systemic friction across BTC/USDT settlement venues.',
    },
  },
];
