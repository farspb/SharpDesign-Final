export type Language = 'fa' | 'en';
export type Theme = 'dark' | 'light';
export type Timeframe = '15m' | '1H' | '4H' | '1D' | '1W';
export type SignalAction = 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL';
export type FeedStatus = 'live' | 'cached' | 'unavailable';

export type IranianExchangeId = 'nobitex' | 'wallex' | 'bitpin' | 'tabdeal' | 'ompfinex';

export interface IranianExchangeQuote {
  exchange: IranianExchangeId;
  label: string;
  lastToman: number;
  lastRial: number;
  bestBuyToman: number;
  bestSellToman: number;
  high24hToman: number;
  low24hToman: number;
  change24hPct: number;
  volume24h: number;
  status: FeedStatus;
  updatedAt: string;
}

export interface GlobalExchangeQuote {
  source: 'binance' | 'coinbase' | 'cryptocompare' | 'nobitex';
  label: string;
  priceUsd: number;
  change24hPct: number;
  high24hUsd: number;
  low24hUsd: number;
  volume24hUsd: number;
  status: FeedStatus;
}

export interface MacroFundamentals {
  fearGreedValue: number;
  fearGreedLabel: string;
  btcDominancePct: number;
  totalMarketCapUsd: number;
  fundingRatePct: number;
  markPriceUsd: number;
  indexPriceUsd: number;
}

export interface MarketSnapshot {
  btc: {
    consensusUsd: number;
    change24hPct: number;
    high24hUsd: number;
    low24hUsd: number;
    volume24hUsd: number;
    exchanges: GlobalExchangeQuote[];
  };
  tether: {
    averageToman: number;
    averageRial: number;
    spreadToman: number;
    spreadPct: number;
    change24hPct: number;
    activeCount: number;
    exchanges: IranianExchangeQuote[];
  };
  fundamentals: MacroFundamentals;
  timestamp: string;
  cached: boolean;
}

export interface OHLCVCandle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface KlinesResponse {
  timeframe: Timeframe;
  source: string;
  candles: OHLCVCandle[];
  timestamp: string;
}

export type IndicatorCategory = 'trend' | 'momentum' | 'volatility' | 'volume' | 'smart_money';
export type IndicatorPlacement = 'overlay' | 'oscillator';

export interface IndicatorSeriesPoint {
  time: number; // Unix seconds for TradingView Lightweight Charts
  value: number;
}

export interface TimeframeCalibrationProfile {
  timeframe: Timeframe;
  profileName: Record<Language, string>;
  emaFast: number;
  emaMid: number;
  emaSlow: number;
  smaMid: number;
  smaSlow: number;
  rsiLen: number;
  macdFast: number;
  macdSlow: number;
  macdSignal: number;
  bbLen: number;
  bbMult: number;
  atrLen: number;
  stPeriod: number;
  stMult: number;
  cciLen: number;
  mfiLen: number;
  adxLen: number;
  donchianLen: number;
  stochLen: number;
  williamsLen: number;
  rocLen: number;
}

export interface IndicatorMetric {
  id: string;
  name: string;
  shortName: string;
  category: IndicatorCategory;
  placement: IndicatorPlacement;
  calibratedPeriod: string;
  winrateNote: string;
  valueDisplay: string;
  bias: 'bullish' | 'bearish' | 'neutral';
  score: number; // -100 to +100
  weightPct: number;
  detail: string;
  color: string;
  secondaryColor?: string;
  series: IndicatorSeriesPoint[];
  secondarySeries?: IndicatorSeriesPoint[];
  upperSeries?: IndicatorSeriesPoint[];
  lowerSeries?: IndicatorSeriesPoint[];
}

export interface QuantitativeAnalysis {
  timeframe: Timeframe;
  timeframeProfileLabel: string;
  calibration: TimeframeCalibrationProfile;
  action: SignalAction;
  compositeScore: number; // -100 to +100
  confidencePct: number;  // 0 to 100
  currentPrice: number;
  entryZoneLow: number;
  entryZoneHigh: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  takeProfit3: number;
  riskRewardRatio: number;
  supportLevels: [number, number];
  resistanceLevels: [number, number];
  ema20: number;
  ema50: number;
  ema200: number;
  rsi14: number;
  macdLine: number;
  macdSignal: number;
  macdHist: number;
  bbUpper: number;
  bbMiddle: number;
  bbLower: number;
  bbPercentB: number;
  stochK: number;
  stochD: number;
  atr14: number;
  atrPct: number;
  technicalScore: number;
  fundamentalScore: number;
  bullishCount: number;
  neutralCount: number;
  bearishCount: number;
  categoryScores: Record<IndicatorCategory, number>;
  indicators: IndicatorMetric[];
}

export interface AISignalReasoning {
  verdict: SignalAction;
  headline: string;
  executiveSummary: string;
  technicalFactors: string[];
  fundamentalFactors: string[];
  riskAndInvalidation: string;
  horizonNote: string;
  generatedAt: string;
  model: string;
}

// --- Cosmic Bitcoin & NASA Observatory Types ---

export type PlanetId =
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto';

export type ZodiacSignId =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export type AspectType = 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition';

export interface PlanetaryPosition {
  id: PlanetId;
  longitude: number; // 0 - 360 ecliptic degrees
  latitude: number;
  distanceAu: number;
  speedDegPerDay: number;
  retrograde: boolean;
  sign: ZodiacSignId;
  degreeInSign: number; // 0 - 30
  element: 'fire' | 'earth' | 'air' | 'water';
}

export interface CosmicAspect {
  id: string;
  planetA: PlanetId;
  planetB: PlanetId;
  target: 'transit' | 'genesis';
  aspectType: AspectType;
  exactAngle: number;
  orb: number;
  polarity: 'harmonic' | 'tense' | 'neutral';
  weight: number;
}

export interface NasaFlareEvent {
  id: string;
  classType: string;
  beginTime: string;
  peakTime: string;
  sourceLocation: string;
  activeRegionNum: number | null;
  link: string;
}

export interface NasaGeomagneticStorm {
  id: string;
  startTime: string;
  maxKp: number;
  link: string;
}

export interface NasaSpaceWeather {
  kpIndex: number;
  kpTimestamp: string;
  solarWindKms: number;
  geomagneticStatus: 'quiet' | 'unsettled' | 'storm';
  flareCount7d: number;
  peakFlareClass: string;
  cmeCount7d: number;
  stormCount7d: number;
  recentFlares: NasaFlareEvent[];
  recentStorms: NasaGeomagneticStorm[];
  sourceStatus: FeedStatus;
  updatedAt: string;
}

export type MoonPhaseKey =
  | 'new_moon'
  | 'waxing_crescent'
  | 'first_quarter'
  | 'waxing_gibbous'
  | 'full_moon'
  | 'waning_gibbous'
  | 'last_quarter'
  | 'waning_crescent';

export interface CosmicObservatorySnapshot {
  timestamp: string;
  moonPhaseAngle: number;
  moonIlluminationPct: number;
  moonPhaseKey: MoonPhaseKey;
  planets: PlanetaryPosition[];
  genesisPlanets: PlanetaryPosition[];
  aspects: CosmicAspect[];
  nasa: NasaSpaceWeather;
  cached?: boolean;
}

export interface CosmicFactorBreakdown {
  id: string;
  name: string;
  reading: string;
  bias: 'bullish' | 'bearish' | 'neutral';
  weightPct: number;
  detail: string;
}

export interface CosmicQuantitativeSignal {
  timeframe: Timeframe;
  action: SignalAction;
  compositeScore: number; // -100 to +100
  cosmicScore: number;    // -100 to +100
  priceActionScore: number; // -100 to +100
  nasaVolatilityRisk: 'low' | 'moderate' | 'elevated';
  confidencePct: number;
  currentPrice: number;
  entryZoneLow: number;
  entryZoneHigh: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  riskRewardRatio: number;
  harmonicCount: number;
  tenseCount: number;
  retrogradeCount: number;
  factors: CosmicFactorBreakdown[];
}

export interface AICosmicReasoning {
  verdict: SignalAction;
  headline: string;
  executiveSummary: string;
  planetaryDrivers: string[];
  nasaSpaceWeatherImpact: string;
  riskAndInvalidation: string;
  timeframeOutlook: string;
  generatedAt: string;
  model: string;
}

// --- Upgraded Financial News Types ---

export interface NewsRelatedLink {
  label: string;
  url: string;
}

export interface FinancialNewsItem {
  id: string;
  category: 'bitcoin' | 'tether' | 'macro' | 'regulation';
  source: string;
  publishedAt: string;
  readMinutes: number;
  impact: 'high' | 'medium' | 'low';
  title: Record<Language, string>;
  summary: Record<Language, string>;
  body: Record<Language, string[]>;
  keyTakeaway: Record<Language, string>;
  imageUrl?: string;
  videoUrl?: string;
  sourceUrl?: string;
  relatedLinks?: NewsRelatedLink[];
  isLiveRss?: boolean;
}

export interface LiveNewsResponse {
  items: FinancialNewsItem[];
  sourcesActive: string[];
  totalCount: number;
  timestamp: string;
  cached: boolean;
}

export interface AINewsBrief {
  headline: string;
  summary: string;
  paragraphs: string[];
  marketImpact: string;
  keyTakeaway: string;
  model: string;
  generatedAt: string;
}
