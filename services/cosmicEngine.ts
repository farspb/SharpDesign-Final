import * as Astronomy from 'astronomy-engine';
import {
  CosmicAspect,
  CosmicFactorBreakdown,
  CosmicObservatorySnapshot,
  CosmicQuantitativeSignal,
  Language,
  MarketSnapshot,
  MoonPhaseKey,
  NasaSpaceWeather,
  OHLCVCandle,
  PlanetaryPosition,
  PlanetId,
  SignalAction,
  Timeframe,
  ZodiacSignId,
} from '../types';
import { calculateEMASeries, calculateRSISeries, calculateATR } from './quantEngine';

export const BITCOIN_GENESIS_DATE = new Date('2009-01-03T18:15:05Z');

const ZODIAC_SIGNS: ZodiacSignId[] = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
];

const SIGN_ELEMENTS: Record<ZodiacSignId, 'fire' | 'earth' | 'air' | 'water'> = {
  aries: 'fire',
  taurus: 'earth',
  gemini: 'air',
  cancer: 'water',
  leo: 'fire',
  virgo: 'earth',
  libra: 'air',
  scorpio: 'water',
  sagittarius: 'fire',
  capricorn: 'earth',
  aquarius: 'air',
  pisces: 'water',
};

const PLANET_BODY_MAP: { id: PlanetId; body: Astronomy.Body }[] = [
  { id: 'sun', body: Astronomy.Body.Sun },
  { id: 'moon', body: Astronomy.Body.Moon },
  { id: 'mercury', body: Astronomy.Body.Mercury },
  { id: 'venus', body: Astronomy.Body.Venus },
  { id: 'mars', body: Astronomy.Body.Mars },
  { id: 'jupiter', body: Astronomy.Body.Jupiter },
  { id: 'saturn', body: Astronomy.Body.Saturn },
  { id: 'uranus', body: Astronomy.Body.Uranus },
  { id: 'neptune', body: Astronomy.Body.Neptune },
  { id: 'pluto', body: Astronomy.Body.Pluto },
];

function normalizeDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function shortestAngleDiff(a: number, b: number): number {
  const diff = Math.abs(normalizeDeg(a) - normalizeDeg(b));
  return diff > 180 ? 360 - diff : diff;
}

function computeBodyEcliptic(body: Astronomy.Body, date: Date) {
  const vec = Astronomy.GeoVector(body, date, true);
  const ecl = Astronomy.Ecliptic(vec);
  return {
    elon: normalizeDeg(ecl.elon),
    elat: ecl.elat,
    dist: vec.Length(),
  };
}

export function computePlanetaryPositions(date: Date): PlanetaryPosition[] {
  const prevDate = new Date(date.getTime() - 6 * 3600 * 1000);
  const nextDate = new Date(date.getTime() + 6 * 3600 * 1000);

  return PLANET_BODY_MAP.map(({ id, body }) => {
    const cur = computeBodyEcliptic(body, date);
    const prev = computeBodyEcliptic(body, prevDate);
    const next = computeBodyEcliptic(body, nextDate);

    // Wrapped angular difference over 12 hours -> deg/day
    let delta = next.elon - prev.elon;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const speedDegPerDay = Number((delta * 2).toFixed(4));
    const retrograde = id !== 'sun' && id !== 'moon' && speedDegPerDay < 0;

    const signIndex = Math.floor(cur.elon / 30) % 12;
    const sign = ZODIAC_SIGNS[signIndex];
    const degreeInSign = Number((cur.elon % 30).toFixed(2));

    return {
      id,
      longitude: Number(cur.elon.toFixed(2)),
      latitude: Number(cur.elat.toFixed(2)),
      distanceAu: Number(cur.dist.toFixed(4)),
      speedDegPerDay,
      retrograde,
      sign,
      degreeInSign,
      element: SIGN_ELEMENTS[sign],
    };
  });
}

function resolveMoonPhaseKey(angle: number): MoonPhaseKey {
  const a = normalizeDeg(angle);
  if (a < 22.5 || a >= 337.5) return 'new_moon';
  if (a < 67.5) return 'waxing_crescent';
  if (a < 112.5) return 'first_quarter';
  if (a < 157.5) return 'waxing_gibbous';
  if (a < 202.5) return 'full_moon';
  if (a < 247.5) return 'waning_gibbous';
  if (a < 292.5) return 'last_quarter';
  return 'waning_crescent';
}

const ASPECT_DEFINITIONS: {
  type: CosmicAspect['aspectType'];
  angle: number;
  polarity: CosmicAspect['polarity'];
  weight: number;
}[] = [
  { type: 'conjunction', angle: 0, polarity: 'neutral', weight: 1.0 },
  { type: 'sextile', angle: 60, polarity: 'harmonic', weight: 0.7 },
  { type: 'square', angle: 90, polarity: 'tense', weight: 0.95 },
  { type: 'trine', angle: 120, polarity: 'harmonic', weight: 1.0 },
  { type: 'opposition', angle: 180, polarity: 'tense', weight: 0.9 },
];

export function computeCosmicAspects(
  transitPlanets: PlanetaryPosition[],
  genesisPlanets: PlanetaryPosition[]
): CosmicAspect[] {
  const aspects: CosmicAspect[] = [];

  // 1. Live Transit-to-Transit aspects
  for (let i = 0; i < transitPlanets.length; i++) {
    for (let j = i + 1; j < transitPlanets.length; j++) {
      const a = transitPlanets[i];
      const b = transitPlanets[j];
      const sep = shortestAngleDiff(a.longitude, b.longitude);
      const maxOrb =
        a.id === 'sun' || a.id === 'moon' || b.id === 'sun' || b.id === 'moon' ? 5.5 : 3.8;

      for (const def of ASPECT_DEFINITIONS) {
        const orb = Math.abs(sep - def.angle);
        if (orb <= maxOrb) {
          let polarity = def.polarity;
          if (def.type === 'conjunction') {
            const benefics = new Set<PlanetId>(['venus', 'jupiter', 'sun']);
            const malefics = new Set<PlanetId>(['saturn', 'mars', 'pluto']);
            if (benefics.has(a.id) || benefics.has(b.id)) polarity = 'harmonic';
            if (malefics.has(a.id) && malefics.has(b.id)) polarity = 'tense';
          }
          aspects.push({
            id: `tr-${a.id}-${b.id}-${def.type}`,
            planetA: a.id,
            planetB: b.id,
            target: 'transit',
            aspectType: def.type,
            exactAngle: def.angle,
            orb: Number(orb.toFixed(2)),
            polarity,
            weight: def.weight,
          });
        }
      }
    }
  }

  // 2. Transit-to-Bitcoin Genesis Natal (Sun, Moon, Jupiter, Saturn, Pluto of 2009-01-03)
  const keyGenesisIds = new Set<PlanetId>(['sun', 'moon', 'jupiter', 'saturn', 'pluto']);
  const keyGenesis = genesisPlanets.filter((g) => keyGenesisIds.has(g.id));

  for (const tr of transitPlanets) {
    for (const nat of keyGenesis) {
      const sep = shortestAngleDiff(tr.longitude, nat.longitude);
      const maxOrb = tr.id === 'moon' ? 3.5 : 3.0;
      for (const def of ASPECT_DEFINITIONS) {
        const orb = Math.abs(sep - def.angle);
        if (orb <= maxOrb) {
          let polarity = def.polarity;
          if (def.type === 'conjunction') {
            polarity =
              tr.id === 'jupiter' || tr.id === 'venus' || tr.id === 'sun'
                ? 'harmonic'
                : tr.id === 'saturn' || tr.id === 'mars'
                ? 'tense'
                : 'neutral';
          }
          aspects.push({
            id: `gn-${tr.id}-${nat.id}-${def.type}`,
            planetA: tr.id,
            planetB: nat.id,
            target: 'genesis',
            aspectType: def.type,
            exactAngle: def.angle,
            orb: Number(orb.toFixed(2)),
            polarity,
            weight: def.weight * 1.15,
          });
        }
      }
    }
  }

  return aspects.sort((x, y) => x.orb - y.orb).slice(0, 24);
}

export function buildObservatorySnapshot(
  nasa: NasaSpaceWeather,
  now = new Date()
): CosmicObservatorySnapshot {
  const planets = computePlanetaryPositions(now);
  const genesisPlanets = computePlanetaryPositions(BITCOIN_GENESIS_DATE);
  const aspects = computeCosmicAspects(planets, genesisPlanets);
  const moonPhaseAngle = Number(normalizeDeg(Astronomy.MoonPhase(now)).toFixed(1));
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, now);
  const moonIlluminationPct = Number((illum.phase_fraction * 100).toFixed(1));

  return {
    timestamp: now.toISOString(),
    moonPhaseAngle,
    moonIlluminationPct,
    moonPhaseKey: resolveMoonPhaseKey(moonPhaseAngle),
    planets,
    genesisPlanets,
    aspects,
    nasa,
  };
}

export function computeCosmicSignal(
  observatory: CosmicObservatorySnapshot | null,
  candles: OHLCVCandle[],
  snapshot: MarketSnapshot | null,
  timeframe: Timeframe,
  language: Language
): CosmicQuantitativeSignal {
  const isFa = language === 'fa';
  const closes = candles.map((c) => c.close);
  const currentPrice =
    snapshot?.btc.consensusUsd && snapshot.btc.consensusUsd > 0
      ? snapshot.btc.consensusUsd
      : closes[closes.length - 1] || 0;

  if (!observatory || currentPrice <= 0) {
    return {
      timeframe,
      action: 'NEUTRAL',
      compositeScore: 0,
      cosmicScore: 0,
      priceActionScore: 0,
      nasaVolatilityRisk: 'low',
      confidencePct: 50,
      currentPrice,
      entryZoneLow: currentPrice,
      entryZoneHigh: currentPrice,
      stopLoss: currentPrice * 0.98,
      takeProfit1: currentPrice * 1.02,
      takeProfit2: currentPrice * 1.04,
      riskRewardRatio: 1.5,
      harmonicCount: 0,
      tenseCount: 0,
      retrogradeCount: 0,
      factors: [],
    };
  }

  // Timeframe sensitivity weights: shorter timeframes emphasize Moon, Mercury, Venus & Kp; longer emphasize Sun, Mars, Jupiter, Saturn & Genesis
  const fastPlanets = new Set<PlanetId>(['moon', 'mercury', 'venus']);
  const midPlanets = new Set<PlanetId>(['sun', 'mars', 'mercury', 'moon']);
  const macroPlanets = new Set<PlanetId>(['jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'sun']);

  const tfWeights =
    timeframe === '15m' || timeframe === '1H'
      ? { fast: 1.35, mid: 1.0, macro: 0.65, priceWeight: 0.45 }
      : timeframe === '4H'
      ? { fast: 1.05, mid: 1.25, macro: 0.95, priceWeight: 0.42 }
      : { fast: 0.75, mid: 1.05, macro: 1.4, priceWeight: 0.38 };

  let aspectNet = 0;
  let harmonicCount = 0;
  let tenseCount = 0;

  for (const asp of observatory.aspects) {
    const involvesFast = fastPlanets.has(asp.planetA) || fastPlanets.has(asp.planetB);
    const involvesMid = midPlanets.has(asp.planetA) || midPlanets.has(asp.planetB);
    const involvesMacro = macroPlanets.has(asp.planetA) || macroPlanets.has(asp.planetB);

    let mult = 1;
    if (involvesFast) mult *= tfWeights.fast;
    if (involvesMid) mult *= tfWeights.mid;
    if (involvesMacro) mult *= tfWeights.macro;
    if (asp.target === 'genesis') mult *= 1.2;

    const tightness = Math.max(0.3, 1 - asp.orb / 6);
    if (asp.polarity === 'harmonic') {
      harmonicCount++;
      aspectNet += 14 * asp.weight * tightness * mult;
    } else if (asp.polarity === 'tense') {
      tenseCount++;
      aspectNet -= 14 * asp.weight * tightness * mult;
    }
  }

  // Lunar Phase Cycle (Waxing 0->180 favors expansion; Waning 180->360 favors consolidation/distribution)
  const phase = observatory.moonPhaseAngle;
  let lunarScore = 0;
  if (phase >= 15 && phase <= 165) {
    lunarScore = 35; // Waxing cycle accumulation
  } else if (phase >= 195 && phase <= 345) {
    lunarScore = -25; // Waning cycle profit-taking
  } else {
    lunarScore = phase < 15 || phase > 345 ? 15 : -10; // New Moon reversal / Full Moon climax
  }
  const lunarTFMultiplier = timeframe === '15m' || timeframe === '1H' ? 1.25 : 0.9;
  lunarScore = Math.round(lunarScore * lunarTFMultiplier);

  // Retrograde Friction (Mercury/Venus/Mars retrogrades dampen breakouts)
  const retroPlanets = observatory.planets.filter((p) => p.retrograde);
  const innerRetroPenalty = retroPlanets.reduce((acc, p) => {
    if (p.id === 'mercury' || p.id === 'venus' || p.id === 'mars') return acc - 16;
    return acc - 5;
  }, 0);

  // Bitcoin Genesis Sun Resonance (Capricorn ~283 deg)
  const genesisSun = observatory.genesisPlanets.find((p) => p.id === 'sun');
  const transitJupiter = observatory.planets.find((p) => p.id === 'jupiter');
  const genesisAspects = observatory.aspects.filter((a) => a.target === 'genesis');
  let genesisScore = 0;
  genesisAspects.forEach((a) => {
    genesisScore += a.polarity === 'harmonic' ? 18 : a.polarity === 'tense' ? -16 : 4;
  });
  if (genesisSun && transitJupiter && shortestAngleDiff(transitJupiter.longitude, genesisSun.longitude) <= 8) {
    genesisScore += 22;
  }

  // NASA Space Weather Volatility Assessment (Kp Index + Solar Flares + CMEs)
  const kp = observatory.nasa.kpIndex;
  const peakClass = observatory.nasa.peakFlareClass || 'None';
  const isStrongFlare = peakClass.startsWith('X') || peakClass.startsWith('M');
  let nasaVolatilityRisk: 'low' | 'moderate' | 'elevated' = 'low';
  let nasaScore = 8; // calm solar wind supports clean trend follow-through

  if (kp >= 5 || peakClass.startsWith('X') || observatory.nasa.stormCount7d > 0) {
    nasaVolatilityRisk = 'elevated';
    nasaScore = -32; // geomagnetic storm induces whipsaw liquidity spikes
  } else if (kp >= 3.6 || isStrongFlare || observatory.nasa.cmeCount7d >= 2) {
    nasaVolatilityRisk = 'moderate';
    nasaScore = -10;
  }

  const cosmicScore = Math.max(
    -100,
    Math.min(
      100,
      Math.round(aspectNet * 0.48 + lunarScore * 0.22 + genesisScore * 0.2 + innerRetroPenalty * 0.1 + nasaScore * 0.15)
    )
  );

  // Live Bitcoin Price Action & Momentum for the exact Timeframe
  let priceActionScore = 0;
  let rsi14 = 50;
  let atr14 = currentPrice * 0.014;
  let ema20 = currentPrice;
  let ema50 = currentPrice;

  if (candles.length >= 20) {
    const rsiSeries = calculateRSISeries(closes, 14);
    rsi14 = rsiSeries[rsiSeries.length - 1];
    const ema20S = calculateEMASeries(closes, 20);
    const ema50S = calculateEMASeries(closes, 50);
    ema20 = ema20S[ema20S.length - 1];
    ema50 = ema50S[ema50S.length - 1];
    atr14 = calculateATR(candles, 14) || currentPrice * 0.014;

    if (currentPrice > ema20) priceActionScore += 28;
    else priceActionScore -= 28;
    if (ema20 > ema50) priceActionScore += 24;
    else priceActionScore -= 24;
    if (rsi14 <= 34) priceActionScore += 32;
    else if (rsi14 >= 68) priceActionScore -= 32;
    else priceActionScore += (rsi14 - 50) * 0.8;
  } else if (snapshot) {
    priceActionScore = Math.max(-60, Math.min(60, snapshot.btc.change24hPct * 10));
  }
  priceActionScore = Math.max(-100, Math.min(100, Math.round(priceActionScore)));

  const compositeScore = Math.max(
    -100,
    Math.min(
      100,
      Math.round(cosmicScore * (1 - tfWeights.priceWeight) + priceActionScore * tfWeights.priceWeight)
    )
  );

  let action: SignalAction = 'NEUTRAL';
  if (compositeScore >= 42) action = 'STRONG_BUY';
  else if (compositeScore >= 14) action = 'BUY';
  else if (compositeScore <= -42) action = 'STRONG_SELL';
  else if (compositeScore <= -14) action = 'SELL';

  const confidencePct = Math.min(
    94,
    Math.max(46, Math.round(52 + Math.abs(compositeScore) * 0.42 - (nasaVolatilityRisk === 'elevated' ? 6 : 0)))
  );

  // Calibrate ATR risk distance (widen buffer slightly during NASA geomagnetic storms)
  const nasaVolBuffer = nasaVolatilityRisk === 'elevated' ? 1.25 : nasaVolatilityRisk === 'moderate' ? 1.1 : 1.0;
  const riskUnit = Math.max(atr14 * 1.25 * nasaVolBuffer, currentPrice * 0.0075);
  const isSell = action === 'SELL' || action === 'STRONG_SELL';

  const entryZoneLow = isSell ? currentPrice * 0.999 : currentPrice - riskUnit * 0.25;
  const entryZoneHigh = isSell ? currentPrice + riskUnit * 0.25 : currentPrice * 1.001;
  const stopLoss = isSell ? currentPrice + riskUnit * 1.2 : currentPrice - riskUnit * 1.2;
  const takeProfit1 = isSell ? currentPrice - riskUnit * 1.8 : currentPrice + riskUnit * 1.8;
  const takeProfit2 = isSell ? currentPrice - riskUnit * 3.0 : currentPrice + riskUnit * 3.0;
  const riskRewardRatio = Number((Math.abs(takeProfit1 - currentPrice) / Math.abs(currentPrice - stopLoss)).toFixed(2));

  const factors: CosmicFactorBreakdown[] = [
    {
      id: 'aspects',
      name: isFa ? 'تراز زوایای سیاره‌ای (Aspects)' : 'Planetary Aspect Geometry',
      reading: `${harmonicCount} ${isFa ? 'هماهنگ' : 'Harmonic'} / ${tenseCount} ${isFa ? 'تنش‌زا' : 'Tense'}`,
      bias: harmonicCount > tenseCount ? 'bullish' : tenseCount > harmonicCount ? 'bearish' : 'neutral',
      weightPct: 30,
      detail: isFa
        ? `مجموعه زوایای دقیق کواکب در تایم‌فریم ${timeframe} با وزن‌دهی سیارات سریع و کند.`
        : `Precision aspect harmonics weighted for the ${timeframe} horizon.`,
    },
    {
      id: 'lunar',
      name: isFa ? 'چرخه و فاز ماه (Lunar Cycle)' : 'Lunar Phase & Illumination',
      reading: `${observatory.moonIlluminationPct}% (${Math.round(observatory.moonPhaseAngle)}°)`,
      bias: lunarScore >= 12 ? 'bullish' : lunarScore <= -12 ? 'bearish' : 'neutral',
      weightPct: 18,
      detail:
        phase <= 180
          ? isFa
            ? 'ماه در فاز افزایشی قرار دارد که از مومنتوم انباشت حمایت می‌کند.'
            : 'Waxing lunar arc historically aligns with constructive expansion.'
          : isFa
          ? 'ماه در فاز کاهشی قرار دارد؛ احتیاط در برابر اصلاح یا تخلیه هیجانی.'
          : 'Waning lunar arc suggests consolidation or mean-reversion.',
    },
    {
      id: 'genesis',
      name: isFa ? 'هم‌ترازی با چارت پیدایش بیت‌کوین' : 'Bitcoin Genesis Natal Transits',
      reading: `${genesisAspects.length} ${isFa ? 'زاویه فعال' : 'Active Hits'}`,
      bias: genesisScore >= 12 ? 'bullish' : genesisScore <= -12 ? 'bearish' : 'neutral',
      weightPct: 18,
      detail: isFa
        ? 'عبور کواکب فعلی نسبت به موقعیت نجومی بلاک جنسیس (۳ ژانویه ۲۰۰۹).'
        : 'Live transits against Bitcoin Genesis chart (2009-01-03 18:15 UTC).',
    },
    {
      id: 'nasa',
      name: isFa ? 'رصدخانه ناسا (طوفان خورشیدی و Kp)' : 'NASA Solar & Kp Telemetry',
      reading: `Kp ${kp.toFixed(2)} · ${observatory.nasa.solarWindKms} km/s`,
      bias: nasaVolatilityRisk === 'elevated' ? 'bearish' : nasaVolatilityRisk === 'low' ? 'bullish' : 'neutral',
      weightPct: 14,
      detail:
        nasaVolatilityRisk === 'elevated'
          ? isFa
            ? 'افزایش فعالیت ژئومغناطیسی ناسا/NOAA؛ احتمال نوسانات ناگهانی قیمت بالاست.'
            : 'Elevated geomagnetic Kp or flare activity; wider stop buffer applied.'
          : isFa
          ? 'وضعیت آرام باد خورشیدی و میدان ژئومغناطیسی؛ شرایط باثبات برای پایبندی به روند.'
          : 'Nominal solar wind and geomagnetic field supporting orderly price action.',
    },
    {
      id: 'price_sync',
      name: isFa ? `همگرایی قیمت بیت‌کوین (${timeframe})` : `Live BTC Price Sync (${timeframe})`,
      reading: `$${Math.round(currentPrice).toLocaleString('en-US')} · RSI ${rsi14.toFixed(1)}`,
      bias: priceActionScore >= 15 ? 'bullish' : priceActionScore <= -15 ? 'bearish' : 'neutral',
      weightPct: Math.round(tfWeights.priceWeight * 100),
      detail: isFa
        ? 'تاییدیه مومنتوم و میانگین‌های متحرک قیمت لحظه‌ای بیت‌کوین بر روی تایم‌فریم انتخابی.'
        : 'Real-time EMA/RSI confirmation from live Bitcoin OHLCV structure.',
    },
  ];

  return {
    timeframe,
    action,
    compositeScore,
    cosmicScore,
    priceActionScore,
    nasaVolatilityRisk,
    confidencePct,
    currentPrice,
    entryZoneLow,
    entryZoneHigh,
    stopLoss,
    takeProfit1,
    takeProfit2,
    riskRewardRatio,
    harmonicCount,
    tenseCount,
    retrogradeCount: retroPlanets.length,
    factors,
  };
}
