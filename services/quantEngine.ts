import {
  IndicatorCategory,
  IndicatorMetric,
  IndicatorSeriesPoint,
  Language,
  MarketSnapshot,
  OHLCVCandle,
  QuantitativeAnalysis,
  SignalAction,
  Timeframe,
  TimeframeCalibrationProfile,
} from '../types';

export function calculateEMASeries(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const p = Math.max(1, period);
  const k = 2 / (p + 1);
  const result: number[] = [];
  let ema = values[0];
  for (let i = 0; i < values.length; i++) {
    ema = i === 0 ? values[0] : values[i] * k + ema * (1 - k);
    result.push(ema);
  }
  return result;
}

export function calculateSMASeries(values: number[], period: number): number[] {
  const p = Math.max(1, period);
  const result: number[] = [];
  let runningSum = 0;
  for (let i = 0; i < values.length; i++) {
    runningSum += values[i];
    if (i >= p) runningSum -= values[i - p];
    const denom = Math.min(i + 1, p);
    result.push(runningSum / denom);
  }
  return result;
}

export function calculateWMASeries(values: number[], period: number): number[] {
  const p = Math.max(1, period);
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - p + 1);
    let weightedSum = 0;
    let weightTotal = 0;
    for (let j = start; j <= i; j++) {
      const w = j - start + 1;
      weightedSum += values[j] * w;
      weightTotal += w;
    }
    result.push(weightTotal > 0 ? weightedSum / weightTotal : values[i]);
  }
  return result;
}

export function calculateHMASeries(values: number[], period: number): number[] {
  const p = Math.max(2, period);
  const half = Math.max(1, Math.floor(p / 2));
  const sqrtP = Math.max(1, Math.round(Math.sqrt(p)));
  const wmaHalf = calculateWMASeries(values, half);
  const wmaFull = calculateWMASeries(values, p);
  const diff = values.map((_, i) => 2 * wmaHalf[i] - wmaFull[i]);
  return calculateWMASeries(diff, sqrtP);
}

export function calculateRSISeries(closes: number[], period = 14): number[] {
  if (closes.length < 2) return closes.map(() => 50);
  const p = Math.max(2, period);
  const rsi: number[] = [50];
  let avgGain = 0;
  let avgLoss = 0;

  for (let i = 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;

    if (i <= p) {
      avgGain += gain / p;
      avgLoss += loss / p;
      if (i < p) {
        rsi.push(50);
      } else {
        const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
        rsi.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + rs));
      }
    } else {
      avgGain = (avgGain * (p - 1) + gain) / p;
      avgLoss = (avgLoss * (p - 1) + loss) / p;
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      rsi.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + rs));
    }
  }
  return rsi;
}

export function calculateATRSeries(candles: OHLCVCandle[], period = 14): number[] {
  if (candles.length === 0) return [];
  const p = Math.max(1, period);
  const trs: number[] = candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    const prevClose = candles[i - 1].close;
    return Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose));
  });
  return calculateEMASeries(trs, p);
}

export function calculateATR(candles: OHLCVCandle[], period = 14): number {
  if (candles.length < 2) return 0;
  const trueRanges: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevClose = candles[i - 1].close;
    const tr = Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose));
    trueRanges.push(tr);
  }
  const recent = trueRanges.slice(-period);
  return recent.reduce((acc, v) => acc + v, 0) / Math.max(1, recent.length);
}

export function calculateBollingerSeries(
  closes: number[],
  period = 20,
  mult = 2
): { upper: number[]; middle: number[]; lower: number[] } {
  const middle = calculateSMASeries(closes, period);
  const upper: number[] = [];
  const lower: number[] = [];

  for (let i = 0; i < closes.length; i++) {
    const start = Math.max(0, i - period + 1);
    const slice = closes.slice(start, i + 1);
    const mean = middle[i];
    const variance =
      slice.reduce((acc, val) => acc + (val - mean) * (val - mean), 0) / Math.max(1, slice.length);
    const stdDev = Math.sqrt(variance);
    upper.push(mean + mult * stdDev);
    lower.push(mean - mult * stdDev);
  }

  return { upper, middle, lower };
}

export function getTimeframeProfile(timeframe: Timeframe): TimeframeCalibrationProfile {
  switch (timeframe) {
    case '15m':
      return {
        timeframe: '15m',
        profileName: {
          fa: 'اسکلپ سریع (کالیبره ۱۵ دقیقه)',
          en: 'Precision Scalp (15m Calibrated)',
        },
        emaFast: 9,
        emaMid: 21,
        emaSlow: 55,
        smaMid: 50,
        smaSlow: 144,
        rsiLen: 9,
        macdFast: 8,
        macdSlow: 17,
        macdSignal: 9,
        bbLen: 14,
        bbMult: 2.0,
        atrLen: 10,
        stPeriod: 7,
        stMult: 2.5,
        cciLen: 14,
        mfiLen: 10,
        adxLen: 10,
        donchianLen: 14,
        stochLen: 9,
        williamsLen: 10,
        rocLen: 9,
      };
    case '1H':
      return {
        timeframe: '1H',
        profileName: {
          fa: 'مومنتوم درون‌روز (کالیبره ۱ ساعته)',
          en: 'Intraday Momentum (1H Calibrated)',
        },
        emaFast: 12,
        emaMid: 26,
        emaSlow: 100,
        smaMid: 50,
        smaSlow: 200,
        rsiLen: 12,
        macdFast: 12,
        macdSlow: 26,
        macdSignal: 9,
        bbLen: 20,
        bbMult: 2.0,
        atrLen: 14,
        stPeriod: 10,
        stMult: 2.8,
        cciLen: 20,
        mfiLen: 14,
        adxLen: 14,
        donchianLen: 20,
        stochLen: 14,
        williamsLen: 14,
        rocLen: 12,
      };
    case '4H':
      return {
        timeframe: '4H',
        profileName: {
          fa: 'نوسان‌گیری نهادی (کالیبره ۴ ساعته)',
          en: 'Institutional Swing (4H Calibrated)',
        },
        emaFast: 20,
        emaMid: 50,
        emaSlow: 200,
        smaMid: 50,
        smaSlow: 200,
        rsiLen: 14,
        macdFast: 12,
        macdSlow: 26,
        macdSignal: 9,
        bbLen: 20,
        bbMult: 2.1,
        atrLen: 14,
        stPeriod: 10,
        stMult: 3.0,
        cciLen: 20,
        mfiLen: 14,
        adxLen: 14,
        donchianLen: 20,
        stochLen: 14,
        williamsLen: 14,
        rocLen: 14,
      };
    case '1D':
      return {
        timeframe: '1D',
        profileName: {
          fa: 'روند ماکرو روزانه (کالیبره ۱ روزه)',
          en: 'Daily Macro Trend (1D Calibrated)',
        },
        emaFast: 21,
        emaMid: 55,
        emaSlow: 200,
        smaMid: 50,
        smaSlow: 200,
        rsiLen: 14,
        macdFast: 12,
        macdSlow: 26,
        macdSignal: 9,
        bbLen: 20,
        bbMult: 2.2,
        atrLen: 14,
        stPeriod: 14,
        stMult: 3.2,
        cciLen: 20,
        mfiLen: 14,
        adxLen: 14,
        donchianLen: 20,
        stochLen: 14,
        williamsLen: 14,
        rocLen: 21,
      };
    case '1W':
    default:
      return {
        timeframe: '1W',
        profileName: {
          fa: 'چرخه کلان هفتگی (کالیبره ۱ هفته‌ای)',
          en: 'Weekly Cycle Position (1W Calibrated)',
        },
        emaFast: 13,
        emaMid: 34,
        emaSlow: 100,
        smaMid: 50,
        smaSlow: 144,
        rsiLen: 14,
        macdFast: 8,
        macdSlow: 21,
        macdSignal: 9,
        bbLen: 20,
        bbMult: 2.0,
        atrLen: 10,
        stPeriod: 10,
        stMult: 2.8,
        cciLen: 14,
        mfiLen: 10,
        adxLen: 14,
        donchianLen: 14,
        stochLen: 10,
        williamsLen: 14,
        rocLen: 13,
      };
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function toBias(score: number): 'bullish' | 'bearish' | 'neutral' {
  if (score >= 18) return 'bullish';
  if (score <= -18) return 'bearish';
  return 'neutral';
}

function toSeries(times: number[], values: number[]): IndicatorSeriesPoint[] {
  const out: IndicatorSeriesPoint[] = [];
  for (let i = 0; i < times.length; i++) {
    const val = values[i];
    if (Number.isFinite(val)) {
      out.push({ time: times[i], value: Number(val.toFixed(4)) });
    }
  }
  return out;
}

function dedupeSortedCandles(candles: OHLCVCandle[]): OHLCVCandle[] {
  const sorted = [...candles].sort((a, b) => a.timestamp - b.timestamp);
  const out: OHLCVCandle[] = [];
  let lastSec = -1;
  for (const c of sorted) {
    const sec = Math.floor(c.timestamp / 1000);
    if (sec > lastSec && Number.isFinite(c.close) && c.close > 0) {
      out.push(c);
      lastSec = sec;
    }
  }
  return out;
}

export function computeCompositeSignal(
  candles: OHLCVCandle[],
  snapshot: MarketSnapshot | null,
  timeframe: Timeframe,
  language: Language
): QuantitativeAnalysis {
  const isFa = language === 'fa';
  const cal = getTimeframeProfile(timeframe);
  const safeCandles = dedupeSortedCandles(candles);
  const closes = safeCandles.map((c) => c.close);
  const currentPrice =
    snapshot?.btc.consensusUsd && snapshot.btc.consensusUsd > 0
      ? snapshot.btc.consensusUsd
      : closes[closes.length - 1] || 0;

  if (safeCandles.length < 25 || currentPrice <= 0) {
    return {
      timeframe,
      timeframeProfileLabel: cal.profileName[language],
      calibration: cal,
      action: 'NEUTRAL',
      compositeScore: 0,
      confidencePct: 50,
      currentPrice,
      entryZoneLow: currentPrice,
      entryZoneHigh: currentPrice,
      stopLoss: currentPrice * 0.98,
      takeProfit1: currentPrice * 1.02,
      takeProfit2: currentPrice * 1.04,
      takeProfit3: currentPrice * 1.06,
      riskRewardRatio: 1.5,
      supportLevels: [currentPrice * 0.98, currentPrice * 0.96],
      resistanceLevels: [currentPrice * 1.02, currentPrice * 1.04],
      ema20: currentPrice,
      ema50: currentPrice,
      ema200: currentPrice,
      rsi14: 50,
      macdLine: 0,
      macdSignal: 0,
      macdHist: 0,
      bbUpper: currentPrice * 1.02,
      bbMiddle: currentPrice,
      bbLower: currentPrice * 0.98,
      bbPercentB: 50,
      stochK: 50,
      stochD: 50,
      atr14: currentPrice * 0.015,
      atrPct: 1.5,
      technicalScore: 0,
      fundamentalScore: 0,
      bullishCount: 0,
      neutralCount: 50,
      bearishCount: 0,
      categoryScores: {
        trend: 0,
        momentum: 0,
        volatility: 0,
        volume: 0,
        smart_money: 0,
      },
      indicators: [],
    };
  }

  const n = safeCandles.length;
  const times = safeCandles.map((c) => Math.floor(c.timestamp / 1000));
  const highs = safeCandles.map((c) => c.high);
  const lows = safeCandles.map((c) => c.low);
  const opens = safeCandles.map((c) => c.open);
  const vols = safeCandles.map((c) => c.volume);
  const typicals = safeCandles.map((c) => (c.high + c.low + c.close) / 3);
  const medians = safeCandles.map((c) => (c.high + c.low) / 2);

  // Core Moving Averages (Timeframe-Calibrated)
  const emaFastArr = calculateEMASeries(closes, cal.emaFast);
  const emaMidArr = calculateEMASeries(closes, cal.emaMid);
  const emaSlowArr = calculateEMASeries(closes, Math.min(cal.emaSlow, n));
  const smaMidArr = calculateSMASeries(closes, cal.smaMid);
  const smaSlowArr = calculateSMASeries(closes, Math.min(cal.smaSlow, n));
  const wmaArr = calculateWMASeries(closes, cal.emaMid);
  const hmaArr = calculateHMASeries(closes, cal.emaMid);

  // DEMA & TEMA
  const ema1 = calculateEMASeries(closes, cal.emaFast);
  const ema2 = calculateEMASeries(ema1, cal.emaFast);
  const ema3 = calculateEMASeries(ema2, cal.emaFast);
  const demaArr = ema1.map((v, i) => 2 * v - ema2[i]);
  const temaArr = ema1.map((v, i) => 3 * v - 3 * ema2[i] + ema3[i]);

  // KAMA (Kaufman Adaptive MA)
  const kamaArr: number[] = [closes[0]];
  const erPeriod = 10;
  const fastSC = 2 / (2 + 1);
  const slowSC = 2 / (30 + 1);
  for (let i = 1; i < n; i++) {
    if (i < erPeriod) {
      kamaArr.push(closes[i]);
      continue;
    }
    const change = Math.abs(closes[i] - closes[i - erPeriod]);
    let volatilitySum = 0;
    for (let j = i - erPeriod + 1; j <= i; j++) {
      volatilitySum += Math.abs(closes[j] - closes[j - 1]);
    }
    const er = volatilitySum > 0 ? change / volatilitySum : 0;
    const sc = Math.pow(er * (fastSC - slowSC) + slowSC, 2);
    kamaArr.push(kamaArr[i - 1] + sc * (closes[i] - kamaArr[i - 1]));
  }

  // Ichimoku (9, 26, 52)
  const rollingMidpoint = (len: number) =>
    safeCandles.map((_, i) => {
      const start = Math.max(0, i - len + 1);
      let hi = -Infinity;
      let lo = Infinity;
      for (let j = start; j <= i; j++) {
        if (highs[j] > hi) hi = highs[j];
        if (lows[j] < lo) lo = lows[j];
      }
      return (hi + lo) / 2;
    });
  const tenkanArr = rollingMidpoint(9);
  const kijunArr = rollingMidpoint(26);
  const senkouSpanA = tenkanArr.map((v, i) => (v + kijunArr[i]) / 2);
  const senkouSpanB = rollingMidpoint(52);

  // ATR & Supertrend
  const atrArr = calculateATRSeries(safeCandles, cal.atrLen);
  const stAtrArr = calculateATRSeries(safeCandles, cal.stPeriod);
  const supertrendArr: number[] = [];
  const supertrendDir: number[] = [];
  let upperBandPrev = medians[0] + cal.stMult * stAtrArr[0];
  let lowerBandPrev = medians[0] - cal.stMult * stAtrArr[0];
  let stTrend = 1;
  for (let i = 0; i < n; i++) {
    const basicUpper = medians[i] + cal.stMult * stAtrArr[i];
    const basicLower = medians[i] - cal.stMult * stAtrArr[i];
    const finalUpper =
      i === 0 ? basicUpper : basicUpper < upperBandPrev || closes[i - 1] > upperBandPrev ? basicUpper : upperBandPrev;
    const finalLower =
      i === 0 ? basicLower : basicLower > lowerBandPrev || closes[i - 1] < lowerBandPrev ? basicLower : lowerBandPrev;
    if (i > 0) {
      if (stTrend === -1 && closes[i] > finalUpper) stTrend = 1;
      else if (stTrend === 1 && closes[i] < finalLower) stTrend = -1;
    }
    upperBandPrev = finalUpper;
    lowerBandPrev = finalLower;
    supertrendDir.push(stTrend);
    supertrendArr.push(stTrend === 1 ? finalLower : finalUpper);
  }

  // Parabolic SAR
  const psarArr: number[] = [lows[0]];
  const psarBull: boolean[] = [true];
  let sar = lows[0];
  let isLongSar = true;
  let ep = highs[0];
  let af = 0.02;
  for (let i = 1; i < n; i++) {
    sar = sar + af * (ep - sar);
    if (isLongSar) {
      sar = Math.min(sar, lows[i - 1], i > 1 ? lows[i - 2] : lows[i - 1]);
      if (lows[i] < sar) {
        isLongSar = false;
        sar = ep;
        ep = lows[i];
        af = 0.02;
      } else if (highs[i] > ep) {
        ep = highs[i];
        af = Math.min(0.2, af + 0.02);
      }
    } else {
      sar = Math.max(sar, highs[i - 1], i > 1 ? highs[i - 2] : highs[i - 1]);
      if (highs[i] > sar) {
        isLongSar = true;
        sar = ep;
        ep = highs[i];
        af = 0.02;
      } else if (lows[i] < ep) {
        ep = lows[i];
        af = Math.min(0.2, af + 0.02);
      }
    }
    psarArr.push(sar);
    psarBull.push(isLongSar);
  }

  // ADX (+DI / -DI)
  const dmPlus: number[] = [0];
  const dmMinus: number[] = [0];
  const trArr: number[] = [highs[0] - lows[0]];
  for (let i = 1; i < n; i++) {
    const up = highs[i] - highs[i - 1];
    const dn = lows[i - 1] - lows[i];
    dmPlus.push(up > dn && up > 0 ? up : 0);
    dmMinus.push(dn > up && dn > 0 ? dn : 0);
    trArr.push(
      Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]))
    );
  }
  const smTr = calculateEMASeries(trArr, cal.adxLen);
  const smPlus = calculateEMASeries(dmPlus, cal.adxLen);
  const smMinus = calculateEMASeries(dmMinus, cal.adxLen);
  const diPlusArr = smPlus.map((v, i) => (smTr[i] > 0 ? (v / smTr[i]) * 100 : 0));
  const diMinusArr = smMinus.map((v, i) => (smTr[i] > 0 ? (v / smTr[i]) * 100 : 0));
  const dxArr = diPlusArr.map((p, i) => {
    const m = diMinusArr[i];
    return p + m > 0 ? (Math.abs(p - m) / (p + m)) * 100 : 0;
  });
  const adxArr = calculateEMASeries(dxArr, cal.adxLen);

  // Momentum Indicators
  const rsiArr = calculateRSISeries(closes, cal.rsiLen);
  const rawStochArr = safeCandles.map((c, i) => {
    const start = Math.max(0, i - cal.stochLen + 1);
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = start; j <= i; j++) {
      if (highs[j] > hi) hi = highs[j];
      if (lows[j] < lo) lo = lows[j];
    }
    return hi - lo > 0 ? ((c.close - lo) / (hi - lo)) * 100 : 50;
  });
  const stochKArr = calculateSMASeries(rawStochArr, 3);
  const stochDArr = calculateSMASeries(stochKArr, 3);

  const rawStochRsiArr = rsiArr.map((r, i) => {
    const start = Math.max(0, i - cal.stochLen + 1);
    const slice = rsiArr.slice(start, i + 1);
    const minR = Math.min(...slice);
    const maxR = Math.max(...slice);
    return maxR - minR > 0 ? ((r - minR) / (maxR - minR)) * 100 : 50;
  });
  const stochRsiKArr = calculateSMASeries(rawStochRsiArr, 3);
  const stochRsiDArr = calculateSMASeries(stochRsiKArr, 3);

  const macdFastArr = calculateEMASeries(closes, cal.macdFast);
  const macdSlowArr = calculateEMASeries(closes, cal.macdSlow);
  const macdLineArr = macdFastArr.map((v, i) => v - macdSlowArr[i]);
  const macdSignalArr = calculateEMASeries(macdLineArr, cal.macdSignal);
  const macdHistArr = macdLineArr.map((v, i) => v - macdSignalArr[i]);

  // CCI
  const tpSma = calculateSMASeries(typicals, cal.cciLen);
  const cciArr = typicals.map((tp, i) => {
    const start = Math.max(0, i - cal.cciLen + 1);
    const slice = typicals.slice(start, i + 1);
    const mean = tpSma[i];
    const mad = slice.reduce((acc, v) => acc + Math.abs(v - mean), 0) / Math.max(1, slice.length);
    return mad > 0 ? (tp - mean) / (0.015 * mad) : 0;
  });

  // Williams %R
  const williamsArr = safeCandles.map((c, i) => {
    const start = Math.max(0, i - cal.williamsLen + 1);
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = start; j <= i; j++) {
      if (highs[j] > hi) hi = highs[j];
      if (lows[j] < lo) lo = lows[j];
    }
    return hi - lo > 0 ? ((hi - c.close) / (hi - lo)) * -100 : -50;
  });

  // ROC & Momentum
  const rocArr = closes.map((c, i) => {
    const prev = closes[Math.max(0, i - cal.rocLen)];
    return prev > 0 ? ((c - prev) / prev) * 100 : 0;
  });
  const momArr = closes.map((c, i) => c - closes[Math.max(0, i - cal.rocLen)]);

  // TRIX
  const trixE1 = calculateEMASeries(closes, cal.emaFast);
  const trixE2 = calculateEMASeries(trixE1, cal.emaFast);
  const trixE3 = calculateEMASeries(trixE2, cal.emaFast);
  const trixArr = trixE3.map((v, i) => (i > 0 && trixE3[i - 1] > 0 ? ((v - trixE3[i - 1]) / trixE3[i - 1]) * 100 : 0));

  // Awesome Oscillator
  const aoFast = calculateSMASeries(medians, 5);
  const aoSlow = calculateSMASeries(medians, 34);
  const aoArr = aoFast.map((v, i) => v - aoSlow[i]);

  // Ultimate Oscillator (7, 14, 28)
  const bpArr: number[] = [0];
  const trUoArr: number[] = [highs[0] - lows[0]];
  for (let i = 1; i < n; i++) {
    const minLowPrev = Math.min(lows[i], closes[i - 1]);
    const maxHighPrev = Math.max(highs[i], closes[i - 1]);
    bpArr.push(closes[i] - minLowPrev);
    trUoArr.push(maxHighPrev - minLowPrev);
  }
  const uoArr = bpArr.map((_, i) => {
    const sumSlice = (arr: number[], len: number) => {
      const s = Math.max(0, i - len + 1);
      let total = 0;
      for (let j = s; j <= i; j++) total += arr[j];
      return total;
    };
    const avg7 = sumSlice(bpArr, 7) / Math.max(1e-9, sumSlice(trUoArr, 7));
    const avg14 = sumSlice(bpArr, 14) / Math.max(1e-9, sumSlice(trUoArr, 14));
    const avg28 = sumSlice(bpArr, 28) / Math.max(1e-9, sumSlice(trUoArr, 28));
    return 100 * ((4 * avg7 + 2 * avg14 + avg28) / 7);
  });

  // Fisher Transform (length 10)
  const fisherArr: number[] = [];
  let fishVal = 0;
  let fishPrev = 0;
  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - 9);
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = start; j <= i; j++) {
      if (medians[j] > hi) hi = medians[j];
      if (medians[j] < lo) lo = medians[j];
    }
    const raw = hi - lo > 0 ? 2 * ((medians[i] - lo) / (hi - lo) - 0.5) : 0;
    fishVal = clamp(0.33 * raw + 0.67 * fishVal, -0.99, 0.99);
    const f = 0.5 * Math.log((1 + fishVal) / (1 - fishVal)) + 0.5 * fishPrev;
    fisherArr.push(f);
    fishPrev = f;
  }

  // PPO
  const ppoArr = macdFastArr.map((v, i) => (macdSlowArr[i] > 0 ? ((v - macdSlowArr[i]) / macdSlowArr[i]) * 100 : 0));
  const ppoSigArr = calculateEMASeries(ppoArr, cal.macdSignal);

  // Volatility & Channels
  const bb = calculateBollingerSeries(closes, cal.bbLen, cal.bbMult);
  const bbPctBArr = closes.map((c, i) => {
    const span = bb.upper[i] - bb.lower[i];
    return span > 0 ? ((c - bb.lower[i]) / span) * 100 : 50;
  });

  const keltnerUpper = emaMidArr.map((m, i) => m + 1.5 * atrArr[i]);
  const keltnerLower = emaMidArr.map((m, i) => m - 1.5 * atrArr[i]);

  const donchianUpper = safeCandles.map((_, i) => {
    const s = Math.max(0, i - cal.donchianLen + 1);
    return Math.max(...highs.slice(s, i + 1));
  });
  const donchianLower = safeCandles.map((_, i) => {
    const s = Math.max(0, i - cal.donchianLen + 1);
    return Math.min(...lows.slice(s, i + 1));
  });
  const donchianMid = donchianUpper.map((u, i) => (u + donchianLower[i]) / 2);

  // ATR Trailing Stop
  const atrTrailArr: number[] = [];
  for (let i = 0; i < n; i++) {
    const lossDist = atrArr[i] * cal.stMult;
    const prevStop = i > 0 ? atrTrailArr[i - 1] : closes[0] - lossDist;
    if (closes[i] > prevStop) {
      atrTrailArr.push(Math.max(prevStop, closes[i] - lossDist));
    } else {
      atrTrailArr.push(Math.min(prevStop, closes[i] + lossDist));
    }
  }

  // Chandelier Exit
  const chandLongArr = donchianUpper.map((hi, i) => hi - 3.0 * atrArr[i]);
  const chandShortArr = donchianLower.map((lo, i) => lo + 3.0 * atrArr[i]);

  // Choppiness Index (14)
  const chopArr = safeCandles.map((_, i) => {
    const p = 14;
    const s = Math.max(0, i - p + 1);
    let trSum = 0;
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = s; j <= i; j++) {
      trSum += trArr[j];
      if (highs[j] > hi) hi = highs[j];
      if (lows[j] < lo) lo = lows[j];
    }
    const range = hi - lo;
    if (range <= 0 || i - s < 2) return 50;
    return clamp((100 * Math.log10(trSum / range)) / Math.log10(i - s + 1), 0, 100);
  });

  // Volume & Money Flow
  const obvArr: number[] = [0];
  for (let i = 1; i < n; i++) {
    if (closes[i] > closes[i - 1]) obvArr.push(obvArr[i - 1] + vols[i]);
    else if (closes[i] < closes[i - 1]) obvArr.push(obvArr[i - 1] - vols[i]);
    else obvArr.push(obvArr[i - 1]);
  }
  const obvEmaArr = calculateEMASeries(obvArr, 14);

  // Rolling Session VWAP
  const vwapWindow = timeframe === '15m' ? 32 : timeframe === '1H' ? 24 : 20;
  const vwapArr = typicals.map((_, i) => {
    const s = Math.max(0, i - vwapWindow + 1);
    let pv = 0;
    let vSum = 0;
    for (let j = s; j <= i; j++) {
      pv += typicals[j] * vols[j];
      vSum += vols[j];
    }
    return vSum > 0 ? pv / vSum : closes[i];
  });

  // VWMA
  const vwmaArr = closes.map((_, i) => {
    const s = Math.max(0, i - cal.emaMid + 1);
    let pv = 0;
    let vSum = 0;
    for (let j = s; j <= i; j++) {
      pv += closes[j] * vols[j];
      vSum += vols[j];
    }
    return vSum > 0 ? pv / vSum : closes[i];
  });

  // MFI
  const mfiArr = typicals.map((_, i) => {
    const s = Math.max(1, i - cal.mfiLen + 1);
    let pos = 0;
    let neg = 0;
    for (let j = s; j <= i; j++) {
      const mf = typicals[j] * vols[j];
      if (typicals[j] >= typicals[j - 1]) pos += mf;
      else neg += mf;
    }
    if (neg === 0) return 100;
    const ratio = pos / neg;
    return 100 - 100 / (1 + ratio);
  });

  // Chaikin Money Flow (20)
  const cmfArr = safeCandles.map((c, i) => {
    const s = Math.max(0, i - 19);
    let mfvSum = 0;
    let vSum = 0;
    for (let j = s; j <= i; j++) {
      const hl = highs[j] - lows[j];
      const mfm = hl > 0 ? (closes[j] - lows[j] - (highs[j] - closes[j])) / hl : 0;
      mfvSum += mfm * vols[j];
      vSum += vols[j];
    }
    return vSum > 0 ? mfvSum / vSum : 0;
  });

  // A/D Line
  const adArr: number[] = [];
  let adAcc = 0;
  for (let i = 0; i < n; i++) {
    const hl = highs[i] - lows[i];
    const mfm = hl > 0 ? (closes[i] - lows[i] - (highs[i] - closes[i])) / hl : 0;
    adAcc += mfm * vols[i];
    adArr.push(adAcc);
  }
  const adEmaArr = calculateEMASeries(adArr, 14);

  // Elder Force Index (13)
  const rawForce = closes.map((c, i) => (i > 0 ? (c - closes[i - 1]) * vols[i] : 0));
  const forceArr = calculateEMASeries(rawForce, 13);

  // Volume Surge Ratio
  const volSma20 = calculateSMASeries(vols, 20);
  const volRatioArr = vols.map((v, i) => (volSma20[i] > 0 ? v / volSma20[i] : 1));

  // Smart Money, Pivots, Fibonacci, Linear Regression & Macro
  // Rolling Fibonacci 0.5 / 0.618 / 0.382 Golden Pocket
  const fibLen = Math.min(55, n);
  const fibMidArr: number[] = [];
  const fibUpperArr: number[] = [];
  const fibLowerArr: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = Math.max(0, i - fibLen + 1);
    const hi = Math.max(...highs.slice(s, i + 1));
    const lo = Math.min(...lows.slice(s, i + 1));
    const span = hi - lo;
    fibMidArr.push(lo + span * 0.5);
    fibUpperArr.push(lo + span * 0.618);
    fibLowerArr.push(lo + span * 0.382);
  }

  // Institutional Floor Pivots (rolling 8-bar institutional block pivot)
  const pivotArr: number[] = [];
  const pivotR1Arr: number[] = [];
  const pivotS1Arr: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = Math.max(0, i - 7);
    const hi = Math.max(...highs.slice(s, i + 1));
    const lo = Math.min(...lows.slice(s, i + 1));
    const p = (hi + lo + closes[i]) / 3;
    pivotArr.push(p);
    pivotR1Arr.push(2 * p - lo);
    pivotS1Arr.push(2 * p - hi);
  }

  // Linear Regression Channel (34)
  const lrLen = 34;
  const lrMidArr: number[] = [];
  const lrUpperArr: number[] = [];
  const lrLowerArr: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = Math.max(0, i - lrLen + 1);
    const len = i - s + 1;
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;
    for (let j = 0; j < len; j++) {
      const y = closes[s + j];
      sumX += j;
      sumY += y;
      sumXY += j * y;
      sumXX += j * j;
    }
    const denom = len * sumXX - sumX * sumX;
    const slope = denom !== 0 ? (len * sumXY - sumX * sumY) / denom : 0;
    const intercept = (sumY - slope * sumX) / len;
    const pred = intercept + slope * (len - 1);
    let residSq = 0;
    for (let j = 0; j < len; j++) {
      const err = closes[s + j] - (intercept + slope * j);
      residSq += err * err;
    }
    const std = Math.sqrt(residSq / Math.max(1, len));
    lrMidArr.push(pred);
    lrUpperArr.push(pred + 1.5 * std);
    lrLowerArr.push(pred - 1.5 * std);
  }

  // Elder-Ray Bull & Bear Power
  const elderEma = calculateEMASeries(closes, 13);
  const bullPowerArr = highs.map((h, i) => h - elderEma[i]);
  const bearPowerArr = lows.map((l, i) => l - elderEma[i]);

  // Aroon (25)
  const aroonLen = 25;
  const aroonUpArr: number[] = [];
  const aroonDownArr: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = Math.max(0, i - aroonLen);
    const span = Math.max(1, i - s);
    let hiIdx = s;
    let loIdx = s;
    for (let j = s; j <= i; j++) {
      if (highs[j] >= highs[hiIdx]) hiIdx = j;
      if (lows[j] <= lows[loIdx]) loIdx = j;
    }
    aroonUpArr.push(((span - (i - hiIdx)) / span) * 100);
    aroonDownArr.push(((span - (i - loIdx)) / span) * 100);
  }

  // Smart Money BOS (Swing Structure 18)
  const smcLen = 18;
  const smcHighArr = safeCandles.map((_, i) => {
    const s = Math.max(0, i - smcLen + 1);
    return Math.max(...highs.slice(s, i + 1));
  });
  const smcLowArr = safeCandles.map((_, i) => {
    const s = Math.max(0, i - smcLen + 1);
    return Math.min(...lows.slice(s, i + 1));
  });
  const smcEqArr = smcHighArr.map((h, i) => (h + smcLowArr[i]) / 2);

  // Latest Readings
  const last = n - 1;
  const prev = Math.max(0, last - 1);
  const lastCandle = safeCandles[last];
  const lastBullCandle = lastCandle.close >= lastCandle.open;

  const fg = snapshot?.fundamentals.fearGreedValue ?? 50;
  const funding = snapshot?.fundamentals.fundingRatePct ?? 0.01;
  const dom = snapshot?.fundamentals.btcDominancePct ?? 56;
  let macroScore = 0;
  if (funding > 0.05) macroScore -= 45;
  else if (funding < -0.01) macroScore += 45;
  else macroScore += 18;
  if (fg <= 28) macroScore += 42;
  else if (fg >= 78) macroScore -= 40;
  else if (fg >= 50) macroScore += 12;
  if (dom >= 54) macroScore += 15;
  macroScore = clamp(macroScore, -100, 100);
  const macroBaselineSeries = closes.map((_, idx) => Number((macroScore + Math.sin(idx * 0.25) * 4).toFixed(2)));

  // Build All 50 Indicators
  const indicators: IndicatorMetric[] = [];

  const addIndicator = (
    id: string,
    nameFa: string,
    nameEn: string,
    shortName: string,
    category: IndicatorCategory,
    placement: 'overlay' | 'oscillator',
    calibratedPeriod: string,
    winrateNoteFa: string,
    winrateNoteEn: string,
    valueDisplay: string,
    rawScore: number,
    weightPct: number,
    detailFa: string,
    detailEn: string,
    color: string,
    vals: number[],
    opts?: {
      secondaryColor?: string;
      secondaryVals?: number[];
      upperVals?: number[];
      lowerVals?: number[];
    }
  ) => {
    const score = clamp(Math.round(rawScore), -100, 100);
    indicators.push({
      id,
      name: isFa ? nameFa : nameEn,
      shortName,
      category,
      placement,
      calibratedPeriod,
      winrateNote: isFa ? winrateNoteFa : winrateNoteEn,
      valueDisplay,
      bias: toBias(score),
      score,
      weightPct,
      detail: isFa ? detailFa : detailEn,
      color,
      secondaryColor: opts?.secondaryColor,
      series: toSeries(times, vals),
      secondarySeries: opts?.secondaryVals ? toSeries(times, opts.secondaryVals) : undefined,
      upperSeries: opts?.upperVals ? toSeries(times, opts.upperVals) : undefined,
      lowerSeries: opts?.lowerVals ? toSeries(times, opts.lowerVals) : undefined,
    });
  };

  // --- 1..14 TREND ---
  const vEmaFast = emaFastArr[last];
  addIndicator(
    'ema_fast',
    `میانگین متحرک نمایی سریع (EMA ${cal.emaFast})`,
    `Fast EMA (${cal.emaFast})`,
    `EMA ${cal.emaFast}`,
    'trend',
    'overlay',
    `${cal.emaFast}`,
    'وینریت بالا در پولبک روند',
    'High winrate trend pullback',
    `$${Math.round(vEmaFast).toLocaleString('en-US')}`,
    currentPrice > vEmaFast ? (vEmaFast > emaFastArr[prev] ? 70 : 40) : vEmaFast < emaFastArr[prev] ? -70 : -40,
    2.5,
    currentPrice > vEmaFast ? 'قیمت بالای EMA سریع؛ کنترل مومنتوم با خریداران.' : 'قیمت زیر EMA سریع؛ فشار عرضه کوتاه‌مدت.',
    currentPrice > vEmaFast ? 'Price holds above fast EMA; buyers control short-term flow.' : 'Price below fast EMA; short-term supply active.',
    '#38BDF8',
    emaFastArr
  );

  const vEmaMid = emaMidArr[last];
  addIndicator(
    'ema_mid',
    `میانگین متحرک نهادی (EMA ${cal.emaMid})`,
    `Institutional EMA (${cal.emaMid})`,
    `EMA ${cal.emaMid}`,
    'trend',
    'overlay',
    `${cal.emaMid}`,
    'فیلتر اصلی روند میان‌مدت',
    'Core swing trend filter',
    `$${Math.round(vEmaMid).toLocaleString('en-US')}`,
    (currentPrice > vEmaMid ? 45 : -45) + (vEmaFast > vEmaMid ? 35 : -35),
    3.0,
    vEmaFast > vEmaMid ? 'چیدمان صعودی EMA سریع بالای EMA میانی.' : 'تقاطع نزولی EMA سریع زیر EMA میانی.',
    vEmaFast > vEmaMid ? 'Bullish alignment with fast EMA above mid EMA.' : 'Bearish cross with fast EMA below mid EMA.',
    '#F59E0B',
    emaMidArr
  );

  const vEmaSlow = emaSlowArr[last];
  addIndicator(
    'ema_slow',
    `میانگین متحرک ماکرو (EMA ${Math.min(cal.emaSlow, n)})`,
    `Macro EMA (${Math.min(cal.emaSlow, n)})`,
    `EMA ${Math.min(cal.emaSlow, n)}`,
    'trend',
    'overlay',
    `${Math.min(cal.emaSlow, n)}`,
    'مرز بازار گاوی و خرسی',
    'Bull/Bear regime anchor',
    `$${Math.round(vEmaSlow).toLocaleString('en-US')}`,
    currentPrice > vEmaSlow ? 75 : -75,
    3.0,
    currentPrice > vEmaSlow ? 'قیمت بالای خط ماکرو؛ رژیم صعودی برقرار است.' : 'قیمت زیر میانگین ماکرو؛ فاز تدافعی بازار.',
    currentPrice > vEmaSlow ? 'Trading above macro EMA; structural bull regime.' : 'Below macro EMA; defensive regime.',
    '#A855F7',
    emaSlowArr
  );

  const vSmaMid = smaMidArr[last];
  addIndicator(
    'sma_mid',
    `میانگین ساده (SMA ${cal.smaMid})`,
    `SMA (${cal.smaMid})`,
    `SMA ${cal.smaMid}`,
    'trend',
    'overlay',
    `${cal.smaMid}`,
    'حمایت/مقاومت کلاسیک تریدرها',
    'Classic institutional S/R',
    `$${Math.round(vSmaMid).toLocaleString('en-US')}`,
    currentPrice > vSmaMid ? 55 : -55,
    2.0,
    currentPrice > vSmaMid ? 'حفظ سطح SMA میانی توسط قیمت.' : 'شکست به زیر میانگین ساده میانی.',
    currentPrice > vSmaMid ? 'Holding above mid SMA baseline.' : 'Trading below mid SMA baseline.',
    '#60A5FA',
    smaMidArr
  );

  const vSmaSlow = smaSlowArr[last];
  addIndicator(
    'sma_slow',
    `تقاطع طلایی / مرگ (SMA ${Math.min(cal.smaSlow, n)})`,
    `Golden Cross SMA (${Math.min(cal.smaSlow, n)})`,
    `SMA ${Math.min(cal.smaSlow, n)}`,
    'trend',
    'overlay',
    `${Math.min(cal.smaSlow, n)}`,
    'شاخص چرخه سرمایه‌گذاران',
    'Long-horizon cycle filter',
    `$${Math.round(vSmaSlow).toLocaleString('en-US')}`,
    (currentPrice > vSmaSlow ? 40 : -40) + (vSmaMid > vSmaSlow ? 40 : -40),
    2.2,
    vSmaMid > vSmaSlow ? 'ساختار تقاطع طلایی (Golden Cross) فعال است.' : 'ساختار تقاطع مرگ (Death Cross) فعال است.',
    vSmaMid > vSmaSlow ? 'Golden Cross configuration active.' : 'Death Cross configuration active.',
    '#F472B6',
    smaSlowArr
  );

  const vWma = wmaArr[last];
  addIndicator(
    'wma',
    `میانگین وزنی خطی (WMA ${cal.emaMid})`,
    `Weighted MA (${cal.emaMid})`,
    `WMA ${cal.emaMid}`,
    'trend',
    'overlay',
    `${cal.emaMid}`,
    'حساسیت بیشتر به کندل‌های اخیر',
    'Front-weighted responsiveness',
    `$${Math.round(vWma).toLocaleString('en-US')}`,
    currentPrice > vWma ? 50 : -50,
    1.5,
    currentPrice > vWma ? 'قیمت بالای WMA؛ جریان اخیر قیمت مثبت است.' : 'قیمت زیر WMA؛ ضعف مومنتوم اخیر.',
    currentPrice > vWma ? 'Price above WMA; positive recent weighting.' : 'Price below WMA; softer near-term weighting.',
    '#34D399',
    wmaArr
  );

  const vHma = hmaArr[last];
  const hmaSlope = vHma - hmaArr[prev];
  addIndicator(
    'hma',
    `میانگین هال بدون تاخیر (HMA ${cal.emaMid})`,
    `Hull Moving Average (${cal.emaMid})`,
    `HMA ${cal.emaMid}`,
    'trend',
    'overlay',
    `${cal.emaMid}`,
    'حذف لگ و تشخیص زودهنگام چرخش',
    'Zero-lag trend turn detector',
    `$${Math.round(vHma).toLocaleString('en-US')}`,
    hmaSlope > 0 && currentPrice > vHma ? 80 : hmaSlope < 0 && currentPrice < vHma ? -80 : hmaSlope > 0 ? 30 : -30,
    2.6,
    hmaSlope > 0 ? 'شیب خط هال صعودی و بدون لگ.' : 'چرخش شیب خط هال به سمت نزول.',
    hmaSlope > 0 ? 'Hull slope rising with minimal lag.' : 'Hull slope turning downward.',
    '#2DD4BF',
    hmaArr
  );

  const vDema = demaArr[last];
  addIndicator(
    'dema',
    `میانگین دوگانه نمایی (DEMA ${cal.emaFast})`,
    `Double EMA (${cal.emaFast})`,
    `DEMA ${cal.emaFast}`,
    'trend',
    'overlay',
    `${cal.emaFast}`,
    'واکنش سریع به شکست روند',
    'Fast breakout confirmation',
    `$${Math.round(vDema).toLocaleString('en-US')}`,
    currentPrice > vDema ? 55 : -55,
    1.5,
    currentPrice > vDema ? 'شکست صعودی بالای DEMA تایید شد.' : 'قیمت زیر DEMA معامله می‌شود.',
    currentPrice > vDema ? 'Bullish breakout confirmed above DEMA.' : 'Trading beneath DEMA reference.',
    '#FB923C',
    demaArr
  );

  const vTema = temaArr[last];
  addIndicator(
    'tema',
    `میانگین سه‌گانه نمایی (TEMA ${cal.emaFast})`,
    `Triple EMA (${cal.emaFast})`,
    `TEMA ${cal.emaFast}`,
    'trend',
    'overlay',
    `${cal.emaFast}`,
    'دقت بالا در تایم‌فریم‌های سریع',
    'Ultra-responsive trend guide',
    `$${Math.round(vTema).toLocaleString('en-US')}`,
    currentPrice > vTema ? 60 : -60,
    1.6,
    currentPrice > vTema ? 'شتاب خرید بالاتر از منحنی TEMA.' : 'ضعف قیمت زیر منحنی TEMA.',
    currentPrice > vTema ? 'Upside thrust holding above TEMA.' : 'Weakness below TEMA curve.',
    '#E879F9',
    temaArr
  );

  const vKama = kamaArr[last];
  addIndicator(
    'kama',
    'میانگین تطبیقی کافمن (KAMA)',
    'Kaufman Adaptive MA (KAMA)',
    'KAMA',
    'trend',
    'overlay',
    '10,2,30',
    'مقاوم در برابر نویز رنج بازار',
    'Noise-adaptive trend filter',
    `$${Math.round(vKama).toLocaleString('en-US')}`,
    currentPrice > vKama && vKama >= kamaArr[prev] ? 70 : currentPrice < vKama && vKama <= kamaArr[prev] ? -70 : 0,
    2.2,
    currentPrice > vKama ? 'کافمن در جهت رشد تطبیق یافته و نویز را فیلتر کرده است.' : 'کافمن به سمت پایین تطبیق یافته است.',
    currentPrice > vKama ? 'KAMA adapts higher while filtering chop.' : 'KAMA adapts lower under supply.',
    '#FBBF24',
    kamaArr
  );

  const tenkanNow = tenkanArr[last];
  const kijunNow = kijunArr[last];
  const cloudTop = Math.max(senkouSpanA[last], senkouSpanB[last]);
  const cloudBot = Math.min(senkouSpanA[last], senkouSpanB[last]);
  let ichiScore = 0;
  if (currentPrice > cloudTop) ichiScore += 50;
  else if (currentPrice < cloudBot) ichiScore -= 50;
  if (tenkanNow > kijunNow) ichiScore += 35;
  else if (tenkanNow < kijunNow) ichiScore -= 35;
  addIndicator(
    'ichimoku',
    'ابر ایچیموکو (Tenkan/Kijun/Kumo)',
    'Ichimoku Cloud (9/26/52)',
    'Ichimoku',
    'trend',
    'overlay',
    '9,26,52',
    'محبوب‌ترین سیستم جامع تریدرهای حرفه‌ای',
    'Full equilibrium & cloud system',
    `$${Math.round(tenkanNow).toLocaleString('en-US')} / $${Math.round(kijunNow).toLocaleString('en-US')}`,
    ichiScore,
    3.2,
    ichiScore > 20 ? 'قیمت بالای ابر کومو با تقاطع صعودی تنکان/کیجون.' : ichiScore < -20 ? 'قیمت زیر ابر کومو با فشار فروش کیجون.' : 'قیمت داخل ابر تعادل ایچیموکو قرار دارد.',
    ichiScore > 20 ? 'Price above Kumo cloud with bullish TK cross.' : ichiScore < -20 ? 'Price beneath Kumo cloud with bearish TK bias.' : 'Price consolidating inside Kumo equilibrium.',
    '#06B6D4',
    tenkanArr,
    {
      secondaryColor: '#EF4444',
      secondaryVals: kijunArr,
      upperVals: senkouSpanA,
      lowerVals: senkouSpanB,
    }
  );

  const stNow = supertrendArr[last];
  const stBull = supertrendDir[last] === 1;
  addIndicator(
    'supertrend',
    `سوپرترند (${cal.stPeriod}, ${cal.stMult})`,
    `Supertrend (${cal.stPeriod}, ${cal.stMult})`,
    `Supertrend`,
    'trend',
    'overlay',
    `${cal.stPeriod},${cal.stMult}`,
    'بالاترین وینریت دنبال‌کننده روند کریپتو',
    'Top crypto trend-following winrate',
    `${stBull ? 'BUY' : 'SELL'} @ $${Math.round(stNow).toLocaleString('en-US')}`,
    stBull ? 88 : -88,
    3.5,
    stBull ? `روند صعودی سوپرترند فعال با کف حمایتی $${Math.round(stNow).toLocaleString('en-US')}.` : `روند نزولی سوپرترند فعال با سقف مقاومتی $${Math.round(stNow).toLocaleString('en-US')}.`,
    stBull ? `Bullish Supertrend active with trailing support at $${Math.round(stNow).toLocaleString('en-US')}.` : `Bearish Supertrend active with trailing cap at $${Math.round(stNow).toLocaleString('en-US')}.`,
    stBull ? '#10B981' : '#EF4444',
    supertrendArr
  );

  const psarNow = psarArr[last];
  const isPsarBull = psarBull[last];
  addIndicator(
    'psar',
    'پارابولیک سار (Parabolic SAR)',
    'Parabolic SAR (0.02, 0.2)',
    'PSAR',
    'trend',
    'overlay',
    '0.02,0.2',
    'تشخیص نقطه توقف و معکوس شدن روند',
    'Stop-and-reverse trend tracker',
    `$${Math.round(psarNow).toLocaleString('en-US')}`,
    isPsarBull ? 70 : -70,
    2.0,
    isPsarBull ? 'نقاط SAR زیر کندل‌ها و حامی روند صعودی.' : 'نقاط SAR بالای کندل‌ها و نشانگر روند نزولی.',
    isPsarBull ? 'SAR sits beneath candles supporting uptrend.' : 'SAR sits above candles signaling downtrend.',
    '#84CC16',
    psarArr
  );

  const adxNow = adxArr[last];
  const dipNow = diPlusArr[last];
  const dimNow = diMinusArr[last];
  const adxScore =
    adxNow >= 22 ? (dipNow > dimNow ? 80 : -80) : dipNow > dimNow ? 25 : -25;
  addIndicator(
    'adx',
    `شاخص قدرت روند ADX (${cal.adxLen})`,
    `ADX & DI+/DI- (${cal.adxLen})`,
    `ADX ${cal.adxLen}`,
    'trend',
    'oscillator',
    `${cal.adxLen}`,
    'سنجش قدرت واقعی حرکت قیمت',
    'Measures directional trend conviction',
    `${adxNow.toFixed(1)} (+${dipNow.toFixed(0)}/-${dimNow.toFixed(0)})`,
    adxScore,
    2.5,
    adxNow >= 25 ? `قدرت روند بالا (ADX=${adxNow.toFixed(1)}) به نفع ${dipNow > dimNow ? 'خریداران' : 'فروشندگان'}.` : 'ADX زیر ۲۵؛ قدرت روند هنوز تثبیت نشده است.',
    adxNow >= 25 ? `Strong directional trend (ADX=${adxNow.toFixed(1)}) favoring ${dipNow > dimNow ? 'bulls' : 'bears'}.` : 'ADX below 25 indicates range-bound conditions.',
    '#F59E0B',
    adxArr,
    { secondaryColor: '#10B981', secondaryVals: diPlusArr }
  );

  // --- 15..27 MOMENTUM ---
  const rsiNow = rsiArr[last];
  const rsiScore =
    rsiNow <= 30 ? 90 : rsiNow < 45 ? 38 : rsiNow >= 72 ? -85 : rsiNow > 58 ? -30 : (rsiNow - 50) * 1.4;
  addIndicator(
    'rsi',
    `شاخص قدرت نسبی RSI (${cal.rsiLen})`,
    `RSI (${cal.rsiLen})`,
    `RSI ${cal.rsiLen}`,
    'momentum',
    'oscillator',
    `${cal.rsiLen}`,
    'کلاسیک‌ترین اسیلاتور مومنتوم',
    'Premier momentum & exhaustion gauge',
    rsiNow.toFixed(1),
    rsiScore,
    3.0,
    rsiNow <= 32 ? 'ناحیه اشباع فروش؛ احتمال جهش صعودی بالاست.' : rsiNow >= 70 ? 'ناحیه اشباع خرید؛ ریسک اصلاح قیمت.' : 'مومنتوم متعادل در محدوده نرمال.',
    rsiNow <= 32 ? 'Oversold zone; high mean-reversion bounce odds.' : rsiNow >= 70 ? 'Overbought zone; pullback risk elevated.' : 'Balanced momentum reading.',
    '#38BDF8',
    rsiArr
  );

  const skNow = stochKArr[last];
  const sdNow = stochDArr[last];
  addIndicator(
    'stochastic',
    `استوکستیک کلاسیک (${cal.stochLen}, 3, 3)`,
    `Stochastic (${cal.stochLen}, 3, 3)`,
    `Stoch ${cal.stochLen}`,
    'momentum',
    'oscillator',
    `${cal.stochLen},3`,
    'دقت بالا در کف و سقف‌های نوسانی',
    'Swing high/low timing oscillator',
    `${skNow.toFixed(0)} / ${sdNow.toFixed(0)}`,
    skNow < 25 && skNow >= sdNow ? 82 : skNow > 80 && skNow <= sdNow ? -82 : skNow > sdNow ? 30 : -30,
    2.0,
    skNow > sdNow ? 'خط %K بالای %D؛ مومنتوم کوتاه‌مدت رو به بالا.' : 'خط %K زیر %D؛ چرخش مومنتوم به پایین.',
    skNow > sdNow ? '%K holding above %D signal line.' : '%K below %D signal line.',
    '#10B981',
    stochKArr,
    { secondaryColor: '#F59E0B', secondaryVals: stochDArr }
  );

  const srkNow = stochRsiKArr[last];
  const srdNow = stochRsiDArr[last];
  addIndicator(
    'stoch_rsi',
    `استوکستیک RSI (${cal.rsiLen}, ${cal.stochLen})`,
    `Stochastic RSI (${cal.rsiLen}, ${cal.stochLen})`,
    'StochRSI',
    'momentum',
    'oscillator',
    `${cal.rsiLen},${cal.stochLen}`,
    'حساس‌ترین ابزار ورود دقیق تایم‌فریم',
    'High-precision trigger oscillator',
    `${srkNow.toFixed(0)} / ${srdNow.toFixed(0)}`,
    srkNow < 20 && srkNow >= srdNow ? 85 : srkNow > 82 && srkNow <= srdNow ? -85 : srkNow > srdNow ? 28 : -28,
    2.2,
    srkNow > srdNow ? 'کراس صعودی استوکستیک RSI.' : 'کراس نزولی استوکستیک RSI.',
    srkNow > srdNow ? 'Bullish StochRSI %K/%D alignment.' : 'Bearish StochRSI %K/%D cross.',
    '#8B5CF6',
    stochRsiKArr,
    { secondaryColor: '#EC4899', secondaryVals: stochRsiDArr }
  );

  const macdNow = macdLineArr[last];
  const macdSigNow = macdSignalArr[last];
  const macdHistNow = macdHistArr[last];
  const macdPrevHist = macdHistArr[prev];
  const macdScore =
    macdHistNow > 0 && macdHistNow >= macdPrevHist
      ? 84
      : macdHistNow > 0
      ? 42
      : macdHistNow < 0 && macdHistNow <= macdPrevHist
      ? -84
      : -42;
  addIndicator(
    'macd',
    `مکدی کالیبره‌شده (${cal.macdFast},${cal.macdSlow},${cal.macdSignal})`,
    `MACD (${cal.macdFast}, ${cal.macdSlow}, ${cal.macdSignal})`,
    'MACD',
    'momentum',
    'oscillator',
    `${cal.macdFast},${cal.macdSlow},${cal.macdSignal}`,
    'معیار استاندارد واگرایی و مومنتوم',
    'Benchmark momentum & divergence engine',
    `${macdHistNow >= 0 ? '+' : ''}${macdHistNow.toFixed(1)}`,
    macdScore,
    3.2,
    macdHistNow > 0 ? 'هیستوگرام مکدی مثبت و خط مکدی بالای سیگنال است.' : 'هیستوگرام مکدی منفی؛ غلبه فشار فروش.',
    macdHistNow > 0 ? 'Positive MACD histogram above signal line.' : 'Negative MACD histogram; bearish momentum.',
    '#0EA5E9',
    macdLineArr,
    { secondaryColor: '#F97316', secondaryVals: macdSignalArr }
  );

  const cciNow = cciArr[last];
  addIndicator(
    'cci',
    `شاخص کانال کالا CCI (${cal.cciLen})`,
    `Commodity Channel Index (${cal.cciLen})`,
    `CCI ${cal.cciLen}`,
    'momentum',
    'oscillator',
    `${cal.cciLen}`,
    'تشخیص شکست‌ها و اکستریم‌های قیمت',
    'Cyclical breakout & extreme detector',
    cciNow.toFixed(1),
    cciNow > 100 ? 75 : cciNow < -100 ? -75 : cciNow > 0 ? 25 : -25,
    1.8,
    cciNow > 100 ? 'CCI بالای ۱۰۰+؛ مومنتوم شکست صعودی قوی.' : cciNow < -100 ? 'CCI زیر ۱۰۰-؛ فشار ریزشی یا ناحیه برگشت.' : 'CCI در محدوده تعادل کانال.',
    cciNow > 100 ? 'CCI > +100 confirming strong upside impulse.' : cciNow < -100 ? 'CCI < -100 indicating downside stretch.' : 'CCI inside neutral equilibrium band.',
    '#F59E0B',
    cciArr
  );

  const willNow = williamsArr[last];
  addIndicator(
    'williams_r',
    `ویلیامز %R (${cal.williamsLen})`,
    `Williams %R (${cal.williamsLen})`,
    `%R ${cal.williamsLen}`,
    'momentum',
    'oscillator',
    `${cal.williamsLen}`,
    'شناسایی نقاط برگشت اشباع',
    'Fast overbought/oversold timing',
    `${willNow.toFixed(1)}%`,
    willNow <= -80 ? 78 : willNow >= -20 ? -78 : willNow > -50 ? 25 : -25,
    1.6,
    willNow <= -80 ? 'ویلیامز در اشباع فروش (≤ -80)؛ مستعد برگشت.' : willNow >= -20 ? 'ویلیامز در اشباع خرید (≥ -20).' : 'محدوده میانی ویلیامز.',
    willNow <= -80 ? 'Oversold below -80; rebound potential.' : willNow >= -20 ? 'Overbought above -20.' : 'Mid-range Williams %R.',
    '#EC4899',
    williamsArr
  );

  const rocNow = rocArr[last];
  addIndicator(
    'roc',
    `نرخ تغییر قیمت ROC (${cal.rocLen})`,
    `Rate of Change (${cal.rocLen})`,
    `ROC ${cal.rocLen}`,
    'momentum',
    'oscillator',
    `${cal.rocLen}`,
    'شتاب درصدی تغییر قیمت',
    'Percentage velocity of price',
    `${rocNow >= 0 ? '+' : ''}${rocNow.toFixed(2)}%`,
    clamp(rocNow * 14, -90, 90),
    1.6,
    rocNow > 0 ? 'شتاب درصدی قیمت مثبت است.' : 'نرخ تغییر قیمت در محدوده منفی است.',
    rocNow > 0 ? 'Positive percentage price velocity.' : 'Negative percentage price velocity.',
    '#22D3EE',
    rocArr
  );

  const momNow = momArr[last];
  addIndicator(
    'momentum',
    `مومنتوم مطلق (${cal.rocLen})`,
    `Momentum (${cal.rocLen})`,
    `MOM ${cal.rocLen}`,
    'momentum',
    'oscillator',
    `${cal.rocLen}`,
    'اختلاف خالص قیمت نسبت به دوره مبنا',
    'Net directional price displacement',
    `${momNow >= 0 ? '+' : ''}$${Math.round(momNow).toLocaleString('en-US')}`,
    momNow > 0 ? 55 : -55,
    1.5,
    momNow > 0 ? 'مومنتوم خالص بالای سطح صفر.' : 'مومنتوم خالص زیر خط صفر.',
    momNow > 0 ? 'Net momentum positive above zero line.' : 'Net momentum negative below zero line.',
    '#A3E635',
    momArr
  );

  const trixNow = trixArr[last];
  addIndicator(
    'trix',
    `تریکس TRIX (${cal.emaFast})`,
    `TRIX (${cal.emaFast})`,
    'TRIX',
    'momentum',
    'oscillator',
    `${cal.emaFast}`,
    'فیلتر نوسانات کاذب با هموارسازی سه‌گانه',
    'Triple-smoothed momentum filter',
    `${trixNow >= 0 ? '+' : ''}${trixNow.toFixed(3)}%`,
    trixNow > 0 && trixNow >= trixArr[prev] ? 70 : trixNow < 0 && trixNow <= trixArr[prev] ? -70 : trixNow > 0 ? 25 : -25,
    1.6,
    trixNow > 0 ? 'شیب تریکس مثبت؛ روند پایه صعودی است.' : 'شیب تریکس منفی؛ فشار روند نزولی.',
    trixNow > 0 ? 'Positive TRIX slope; underlying uptrend.' : 'Negative TRIX slope.',
    '#C084FC',
    trixArr
  );

  const aoNow = aoArr[last];
  addIndicator(
    'awesome_osc',
    'اسیلاتور شگفت‌انگیز (Awesome Oscillator)',
    'Awesome Oscillator (5, 34)',
    'AO',
    'momentum',
    'oscillator',
    '5,34',
    'مقایسه مومنتوم فوری و میان‌مدت',
    'Bill Williams 5/34 momentum gauge',
    `${aoNow >= 0 ? '+' : ''}${Math.round(aoNow).toLocaleString('en-US')}`,
    aoNow > 0 && aoNow >= aoArr[prev] ? 75 : aoNow < 0 && aoNow <= aoArr[prev] ? -75 : aoNow > 0 ? 30 : -30,
    1.8,
    aoNow > 0 ? 'موج شتاب بیل ویلیامز بالای خط صفر است.' : 'فشار نزولی در اسیلاتور شگفت‌انگیز.',
    aoNow > 0 ? 'Awesome Oscillator positive above zero.' : 'Awesome Oscillator below zero.',
    '#4ADE80',
    aoArr
  );

  const uoNow = uoArr[last];
  addIndicator(
    'ultimate_osc',
    'اسیلاتور نهایی (Ultimate Oscillator)',
    'Ultimate Oscillator (7,14,28)',
    'UO',
    'momentum',
    'oscillator',
    '7,14,28',
    'تلفیق ۳ بازه زمانی بدون سیگنال کاذب',
    'Multi-horizon buying pressure',
    uoNow.toFixed(1),
    uoNow <= 35 ? 78 : uoNow >= 68 ? -78 : uoNow > 52 ? 30 : uoNow < 48 ? -30 : 0,
    1.7,
    uoNow > 52 ? 'فشار خرید چندبازه در حال برتری است.' : uoNow < 48 ? 'فشار فروش در میانگین ۳ بازه غالب است.' : 'فشار خرید و فروش متعادل.',
    uoNow > 52 ? 'Multi-horizon buying pressure dominant.' : uoNow < 48 ? 'Multi-horizon selling pressure dominant.' : 'Balanced multi-horizon pressure.',
    '#FB7185',
    uoArr
  );

  const fishNow = fisherArr[last];
  addIndicator(
    'fisher_transform',
    'تبدیل فیشر اهلرز (Fisher Transform)',
    'Ehlers Fisher Transform (10)',
    'Fisher',
    'momentum',
    'oscillator',
    '10',
    'نرمال‌سازی گاوسی برای شکار دقیق سقف و کف',
    'Gaussian turning-point detector',
    fishNow.toFixed(2),
    fishNow > fisherArr[prev] && fishNow < 1.5 ? 68 : fishNow < fisherArr[prev] && fishNow > -1.5 ? -68 : fishNow > 1.5 ? -55 : 55,
    1.8,
    fishNow > fisherArr[prev] ? 'منحنی فیشر رو به بالا چرخیده است.' : 'منحنی فیشر در حال چرخش به پایین است.',
    fishNow > fisherArr[prev] ? 'Fisher curve turning higher.' : 'Fisher curve turning lower.',
    '#38BDF8',
    fisherArr
  );

  const ppoNow = ppoArr[last];
  const ppoSigNow = ppoSigArr[last];
  addIndicator(
    'ppo',
    `اسیلاتور درصدی قیمت PPO (${cal.macdFast},${cal.macdSlow})`,
    `Percentage Price Oscillator (${cal.macdFast},${cal.macdSlow})`,
    'PPO',
    'momentum',
    'oscillator',
    `${cal.macdFast},${cal.macdSlow}`,
    'مقایسه استاندارد مومنتوم در مقیاس درصدی',
    'Scale-invariant MACD percentage',
    `${ppoNow >= 0 ? '+' : ''}${ppoNow.toFixed(2)}%`,
    ppoNow > ppoSigNow && ppoNow > 0 ? 75 : ppoNow < ppoSigNow && ppoNow < 0 ? -75 : ppoNow > ppoSigNow ? 35 : -35,
    1.6,
    ppoNow > ppoSigNow ? 'PPO بالای خط سیگنال؛ مومنتوم درصدی مثبت.' : 'PPO زیر خط سیگنال.',
    ppoNow > ppoSigNow ? 'PPO above signal line.' : 'PPO below signal line.',
    '#818CF8',
    ppoArr,
    { secondaryColor: '#F43F5E', secondaryVals: ppoSigArr }
  );

  // --- 28..35 VOLATILITY & CHANNELS ---
  const bbPctNow = bbPctBArr[last];
  addIndicator(
    'bb_bands',
    `باندهای بولینگر (${cal.bbLen}, ${cal.bbMult})`,
    `Bollinger Bands (${cal.bbLen}, ${cal.bbMult})`,
    `BB ${cal.bbLen}`,
    'volatility',
    'overlay',
    `${cal.bbLen},${cal.bbMult}`,
    'تشخیص فشردگی و بازگشت به میانگین',
    'Volatility squeeze & mean reversion',
    `$${Math.round(bb.lower[last]).toLocaleString('en-US')} – $${Math.round(bb.upper[last]).toLocaleString('en-US')}`,
    bbPctNow <= 15 ? 78 : bbPctNow >= 88 ? -75 : bbPctNow > 54 ? 26 : bbPctNow < 46 ? -26 : 0,
    2.6,
    bbPctNow <= 15 ? 'قیمت روی باند پایینی؛ احتمال بازگشت به میانه باند.' : bbPctNow >= 88 ? 'لمس باند بالایی؛ کشیدگی نوسان.' : 'نوسان طبیعی درون کانال بولینگر.',
    bbPctNow <= 15 ? 'Testing lower band; mean-reversion buy zone.' : bbPctNow >= 88 ? 'Stretched near upper band.' : 'Normal oscillation within Bollinger channel.',
    '#8B5CF6',
    bb.middle,
    { upperVals: bb.upper, lowerVals: bb.lower }
  );

  addIndicator(
    'bb_pct_b',
    'شاخص موقعیت بولینگر (%B)',
    'Bollinger %B Oscillator',
    'BB %B',
    'volatility',
    'oscillator',
    `${cal.bbLen}`,
    'موقعیت دقیق درصدی داخل کانال نوسان',
    'Normalized band location %',
    `${bbPctNow.toFixed(1)}%`,
    bbPctNow <= 12 ? 75 : bbPctNow >= 90 ? -75 : (bbPctNow - 50) * 0.6,
    1.5,
    `شاخص %B در سطح ${bbPctNow.toFixed(1)}% قرار دارد.`,
    `Bollinger %B stands at ${bbPctNow.toFixed(1)}%.`,
    '#A78BFA',
    bbPctBArr
  );

  const keltUpperNow = keltnerUpper[last];
  const keltLowerNow = keltnerLower[last];
  addIndicator(
    'keltner',
    `کانال کلتنر (Keltner ${cal.emaMid}, 1.5x ATR)`,
    `Keltner Channel (${cal.emaMid}, 1.5)`,
    'Keltner',
    'volatility',
    'overlay',
    `${cal.emaMid},1.5`,
    'تشخیص شکست روند با ATR (همکار بولینگر)',
    'ATR envelope breakout & squeeze',
    `$${Math.round(keltLowerNow).toLocaleString('en-US')} – $${Math.round(keltUpperNow).toLocaleString('en-US')}`,
    currentPrice > keltUpperNow ? 72 : currentPrice < keltLowerNow ? -72 : currentPrice > emaMidArr[last] ? 25 : -25,
    2.0,
    currentPrice > keltUpperNow ? 'شکست صعودی بالای کانال کلتنر.' : currentPrice < keltLowerNow ? 'شکست به زیر کف کانال کلتنر.' : 'حرکت قیمت درون پاکت تعادل کلتنر.',
    currentPrice > keltUpperNow ? 'Breakout above upper Keltner envelope.' : currentPrice < keltLowerNow ? 'Breakdown below lower Keltner envelope.' : 'Trading inside Keltner equilibrium.',
    '#14B8A6',
    emaMidArr,
    { upperVals: keltnerUpper, lowerVals: keltnerLower }
  );

  const donHi = donchianUpper[last];
  const donLo = donchianLower[last];
  const donMidNow = donchianMid[last];
  addIndicator(
    'donchian',
    `کانال شکست دونچیان (${cal.donchianLen})`,
    `Donchian Breakout (${cal.donchianLen})`,
    `Donchian ${cal.donchianLen}`,
    'volatility',
    'overlay',
    `${cal.donchianLen}`,
    'استراتژی افسانه‌ای لاک‌پشت‌ها (Turtle)',
    'Turtle breakout & channel structure',
    `$${Math.round(donLo).toLocaleString('en-US')} – $${Math.round(donHi).toLocaleString('en-US')}`,
    currentPrice >= donHi * 0.996 ? 82 : currentPrice <= donLo * 1.004 ? -82 : currentPrice > donMidNow ? 32 : -32,
    2.1,
    currentPrice > donMidNow ? 'قیمت در نیمه بالایی کانال دونچیان معامله می‌شود.' : 'قیمت در نیمه پایینی کانال دونچیان قرار دارد.',
    currentPrice > donMidNow ? 'Price trading in upper half of Donchian range.' : 'Price in lower half of Donchian range.',
    '#0EA5E9',
    donchianMid,
    { upperVals: donchianUpper, lowerVals: donchianLower }
  );

  const atrNow = atrArr[last];
  const atrPctNow = (atrNow / currentPrice) * 100;
  addIndicator(
    'atr',
    `دامنه نوسان واقعی ATR (${cal.atrLen})`,
    `Average True Range (${cal.atrLen})`,
    `ATR ${cal.atrLen}`,
    'volatility',
    'oscillator',
    `${cal.atrLen}`,
    'مبنای محاسبه حد ضرر و مدیریت سرمایه',
    'Volatility sizing & SL calibration',
    `$${Math.round(atrNow).toLocaleString('en-US')} (${atrPctNow.toFixed(2)}%)`,
    atrPctNow > 3.2 ? (lastBullCandle ? 25 : -25) : lastBullCandle ? 12 : -12,
    1.4,
    `نوسان میانگین کندل برابر با ${atrPctNow.toFixed(2)}% قیمت است.`,
    `Per-bar volatility averages ${atrPctNow.toFixed(2)}% of spot price.`,
    '#F97316',
    atrArr
  );

  const atrTrailNow = atrTrailArr[last];
  addIndicator(
    'atr_trailing',
    `حد ضرر متحرک ATR (${cal.atrLen}, ${cal.stMult}x)`,
    `ATR Volatility Trail (${cal.atrLen}, ${cal.stMult}x)`,
    'ATR Trail',
    'volatility',
    'overlay',
    `${cal.atrLen},${cal.stMult}`,
    'حفاظت پویا از سود در روندهای قوی',
    'Dynamic volatility trailing stop',
    `$${Math.round(atrTrailNow).toLocaleString('en-US')}`,
    currentPrice > atrTrailNow ? 75 : -75,
    2.2,
    currentPrice > atrTrailNow ? 'قیمت بالای استاپ پویا ATR؛ روند صعودی محافظت‌شده.' : 'شکست به زیر استاپ پویا ATR.',
    currentPrice > atrTrailNow ? 'Spot holds above ATR trailing stop.' : 'Spot broke below ATR trailing stop.',
    '#EAB308',
    atrTrailArr
  );

  const chandL = chandLongArr[last];
  const chandS = chandShortArr[last];
  addIndicator(
    'chandelier_exit',
    `خروج لوستری (Chandelier Exit)`,
    'Chandelier Exit (20, 3x ATR)',
    'Chandelier',
    'volatility',
    'overlay',
    `${cal.donchianLen},3`,
    'اندیکاتور خروج حرفه‌ای بر اساس سقف کندلی',
    'Volatility-adjusted trend exit',
    `$${Math.round(chandL).toLocaleString('en-US')}`,
    currentPrice > chandL ? 68 : -68,
    1.8,
    currentPrice > chandL ? 'ساختار Chandelier Long حفظ شده است.' : 'سقف خروج Chandelier شکسته شده است.',
    currentPrice > chandL ? 'Bullish Chandelier Exit support intact.' : 'Below Chandelier Long threshold.',
    '#FB923C',
    chandLongArr,
    { secondaryColor: '#F43F5E', secondaryVals: chandShortArr }
  );

  const chopNow = chopArr[last];
  addIndicator(
    'choppiness',
    'شاخص آشفتگی بازار (Choppiness 14)',
    'Choppiness Index (14)',
    'CHOP',
    'volatility',
    'oscillator',
    '14',
    'تفکیک بازار روندی از رنج فرسایشی',
    'Distinguishes trending vs choppy range',
    chopNow.toFixed(1),
    chopNow < 38.2 ? (lastBullCandle ? 65 : -65) : 0,
    1.5,
    chopNow < 38.2 ? 'CHOP زیر ۳۸.۲؛ بازار در وضعیت روند قدرتمند است.' : chopNow > 61.8 ? 'CHOP بالای ۶۱.۸؛ هشدار بازار رنج و سایدوی.' : 'وضعیت انتقالی بین رنج و روند.',
    chopNow < 38.2 ? 'CHOP < 38.2 confirms strong directional regime.' : chopNow > 61.8 ? 'CHOP > 61.8 warns of sideways chop.' : 'Transitional chop/trend regime.',
    '#94A3B8',
    chopArr
  );

  // --- 36..43 VOLUME & LIQUIDITY FLOW ---
  const obvNow = obvArr[last];
  const obvEmaNow = obvEmaArr[last];
  addIndicator(
    'obv',
    'حجم تعادلی انباشت (OBV + EMA14)',
    'On-Balance Volume (OBV)',
    'OBV',
    'volume',
    'oscillator',
    '14',
    'کشف ورود پول هوشمند پیش از شکست قیمت',
    'Detects smart-money accumulation early',
    obvNow >= obvEmaNow ? 'Accumulation' : 'Distribution',
    obvNow > obvEmaNow ? 74 : -74,
    2.4,
    obvNow > obvEmaNow ? 'خط OBV بالای میانگین خود قرار دارد (انباشت نقدینگی).' : 'خط OBV زیر میانگین (توزیع و خروج حجم).',
    obvNow > obvEmaNow ? 'OBV trending above its signal EMA (accumulation).' : 'OBV trailing below signal EMA (distribution).',
    '#10B981',
    obvArr,
    { secondaryColor: '#F59E0B', secondaryVals: obvEmaArr }
  );

  const vwapNow = vwapArr[last];
  addIndicator(
    'vwap',
    `میانگین وزنی حجمی (VWAP ${vwapWindow})`,
    `Rolling Session VWAP (${vwapWindow})`,
    'VWAP',
    'volume',
    'overlay',
    `${vwapWindow}`,
    'مرجع اصلی الگوریتم‌های اجرایی وال‌استریت',
    'Institutional execution benchmark',
    `$${Math.round(vwapNow).toLocaleString('en-US')}`,
    currentPrice > vwapNow ? 76 : -76,
    2.8,
    currentPrice > vwapNow ? 'قیمت بالای VWAP؛ خریداران نهادی در سود و کنترل بازار.' : 'قیمت زیر VWAP؛ برتری با فروشندگان نهادی.',
    currentPrice > vwapNow ? 'Spot holds above VWAP; institutional buyers in control.' : 'Spot below VWAP; institutional supply cap.',
    '#FDE047',
    vwapArr
  );

  const vwmaNow = vwmaArr[last];
  addIndicator(
    'vwma',
    `میانگین متحرک وزن‌دار حجم (VWMA ${cal.emaMid})`,
    `Volume-Weighted MA (${cal.emaMid})`,
    `VWMA ${cal.emaMid}`,
    'volume',
    'overlay',
    `${cal.emaMid}`,
    'تایید اعتبار روند با وزن حجم واقعی',
    'Volume-confirmed moving average',
    `$${Math.round(vwmaNow).toLocaleString('en-US')}`,
    currentPrice > vwmaNow && vwmaNow > smaMidArr[last] ? 68 : currentPrice < vwmaNow ? -60 : 0,
    1.8,
    currentPrice > vwmaNow ? 'تایید حجمی روند بالای خط VWMA.' : 'ضعف تایید حجمی زیر VWMA.',
    currentPrice > vwmaNow ? 'Volume confirms price action above VWMA.' : 'Price trading below VWMA support.',
    '#2DD4BF',
    vwmaArr
  );

  const mfiNow = mfiArr[last];
  addIndicator(
    'mfi',
    `شاخص جریان پول MFI (${cal.mfiLen})`,
    `Money Flow Index (${cal.mfiLen})`,
    `MFI ${cal.mfiLen}`,
    'volume',
    'oscillator',
    `${cal.mfiLen}`,
    'RSI ترکیب‌شده با حجم واقعی نقدینگی',
    'Volume-weighted RSI liquidity gauge',
    mfiNow.toFixed(1),
    mfiNow <= 22 ? 82 : mfiNow >= 80 ? -82 : mfiNow > 52 ? 32 : -32,
    2.2,
    mfiNow <= 25 ? 'اشباع فروش جریان نقدینگی؛ ناحیه ورود پول.' : mfiNow >= 78 ? 'اشباع خرید نقدینگی؛ احتیاط اصلاح.' : 'گردش پول متعادل.',
    mfiNow <= 25 ? 'Oversold money flow; liquidity accumulation.' : mfiNow >= 78 ? 'Overbought money flow.' : 'Balanced volume-weighted flow.',
    '#34D399',
    mfiArr
  );

  const cmfNow = cmfArr[last];
  addIndicator(
    'cmf',
    'جریان نقدینگی چایکین (CMF 20)',
    'Chaikin Money Flow (20)',
    'CMF',
    'volume',
    'oscillator',
    '20',
    'سنجش فشار انباشت یا توزیع در کندل‌ها',
    'Institutional buying/selling pressure',
    `${cmfNow >= 0 ? '+' : ''}${cmfNow.toFixed(3)}`,
    cmfNow >= 0.12 ? 78 : cmfNow <= -0.12 ? -78 : cmfNow > 0 ? 30 : -30,
    2.0,
    cmfNow > 0 ? 'ورود خالص پول مثبت در ۲۰ کندل اخیر.' : 'خروج خالص پول و فشار توزیع در کندل‌ها.',
    cmfNow > 0 ? 'Net capital inflow over trailing 20 bars.' : 'Net distribution outflow over trailing 20 bars.',
    '#06B6D4',
    cmfArr
  );

  const adNow = adArr[last];
  const adEmaNow = adEmaArr[last];
  addIndicator(
    'ad_line',
    'خط انباشت / توزیع (A/D Line)',
    'Accumulation / Distribution Line',
    'A/D Line',
    'volume',
    'oscillator',
    '14',
    'ردگیری ردپای نهنگ‌ها در کلوز کندل',
    'Tracks close-location volume footprint',
    adNow >= adEmaNow ? 'Inflow' : 'Outflow',
    adNow > adEmaNow ? 64 : -64,
    1.6,
    adNow > adEmaNow ? 'خط A/D صعودی و بالاتر از میانگین.' : 'خط A/D پایین‌تر از میانگین؛ غلبه عرضه.',
    adNow > adEmaNow ? 'A/D line rising above moving average.' : 'A/D line slipping below moving average.',
    '#60A5FA',
    adArr,
    { secondaryColor: '#F472B6', secondaryVals: adEmaArr }
  );

  const forceNow = forceArr[last];
  addIndicator(
    'force_index',
    'شاخص نیروی الدر (Force Index 13)',
    'Elder Force Index (13)',
    'Force 13',
    'volume',
    'oscillator',
    '13',
    'ترکیب قدرت حرکت قیمت و حجم معامله',
    'Combines price velocity & volume size',
    forceNow >= 0 ? `+${Math.round(forceNow).toLocaleString('en-US')}` : `${Math.round(forceNow).toLocaleString('en-US')}`,
    forceNow > 0 ? 60 : -60,
    1.5,
    forceNow > 0 ? 'نیروی خالص خریداران مثبت است.' : 'نیروی خالص فروشندگان غالب است.',
    forceNow > 0 ? 'Positive Elder Force thrust.' : 'Negative Elder Force pressure.',
    '#F59E0B',
    forceArr
  );

  const volRatioNow = volRatioArr[last];
  addIndicator(
    'volume_surge',
    'نسبت جهش حجم (Volume Conviction 20)',
    'Volume Conviction Ratio (20)',
    'Vol Ratio',
    'volume',
    'oscillator',
    '20',
    'تایید شکست‌های واقعی با جهش حجم',
    'Confirms real breakouts vs fakeouts',
    `${volRatioNow.toFixed(2)}x`,
    volRatioNow >= 1.25 ? (lastBullCandle ? 76 : -76) : lastBullCandle ? 15 : -15,
    1.9,
    volRatioNow >= 1.25 ? `جهش حجم (${volRatioNow.toFixed(2)}x میانگین) در تایید کندل فعلی.` : 'حجم در سطح میانگین نرمال است.',
    volRatioNow >= 1.25 ? `Volume surge (${volRatioNow.toFixed(2)}x avg) backing directional bar.` : 'Normal baseline volume.',
    '#FBBF24',
    volRatioArr
  );

  // --- 44..50 SMART MONEY, STRUCTURE & MACRO ---
  const fib50 = fibMidArr[last];
  const fib618 = fibUpperArr[last];
  const fib382 = fibLowerArr[last];
  addIndicator(
    'fib_golden',
    `فیبوناچی گلدن پاکت (0.382 – 0.618)`,
    'Fibonacci Golden Pocket (0.382–0.618)',
    'Fib Pocket',
    'smart_money',
    'overlay',
    `${fibLen}`,
    'حساس‌ترین نواحی بازگشت نهادی قیمت',
    'Institutional golden-ratio retracement zones',
    `$${Math.round(fib50).toLocaleString('en-US')}`,
    currentPrice > fib618 ? 72 : currentPrice < fib382 ? -72 : currentPrice >= fib50 ? 30 : -30,
    2.4,
    currentPrice >= fib382 && currentPrice <= fib618 ? 'قیمت داخل گلدن پاکت فیبوناچی (ناحیه تصمیم کلیدی).' : currentPrice > fib618 ? 'قیمت بالای تراز ۰.۶۱۸ تثبیت شده است.' : 'قیمت زیر تراز ۰.۳۸۲ قرار دارد.',
    currentPrice >= fib382 && currentPrice <= fib618 ? 'Price reacting inside Fibonacci Golden Pocket.' : currentPrice > fib618 ? 'Holding above 0.618 Fibonacci equilibrium.' : 'Below 0.382 Fibonacci level.',
    '#F59E0B',
    fibMidArr,
    { upperVals: fibUpperArr, lowerVals: fibLowerArr }
  );

  const pivNow = pivotArr[last];
  const pivR1 = pivotR1Arr[last];
  const pivS1 = pivotS1Arr[last];
  addIndicator(
    'floor_pivots',
    'نقاط پیوت نهادی (Institutional Pivots)',
    'Institutional Floor Pivots (P/R1/S1)',
    'Pivots',
    'smart_money',
    'overlay',
    '8-Bar',
    'ترازهای نقدینگی و سفارش‌گذاری بانک‌ها',
    'Institutional pivot & S1/R1 levels',
    `P: $${Math.round(pivNow).toLocaleString('en-US')}`,
    currentPrice > pivNow ? 64 : -64,
    1.8,
    currentPrice > pivNow ? 'قیمت بالای پیوت محوری با هدف مقاومت R1.' : 'قیمت زیر پیوت محوری با ریسک لمس S1.',
    currentPrice > pivNow ? 'Spot trading above central pivot targeting R1.' : 'Spot below central pivot testing S1.',
    '#A855F7',
    pivotArr,
    { upperVals: pivotR1Arr, lowerVals: pivotS1Arr }
  );

  const lrMid = lrMidArr[last];
  const lrUp = lrUpperArr[last];
  const lrLo = lrLowerArr[last];
  addIndicator(
    'linreg_channel',
    'کانال رگرسیون خطی (LinReg ±1.5σ)',
    'Linear Regression Channel (34, ±1.5σ)',
    'LinReg',
    'smart_money',
    'overlay',
    '34',
    'تشخیص انحراف آماری از خط برازش روند',
    'Statistical trend regression envelope',
    `$${Math.round(lrMid).toLocaleString('en-US')}`,
    currentPrice <= lrLo ? 75 : currentPrice >= lrUp ? -70 : lrMid > lrMidArr[prev] ? 40 : -40,
    2.0,
    lrMid > lrMidArr[prev] ? 'شیب رگرسیون خطی رو به بالا است.' : 'شیب خط رگرسیون نزولی است.',
    lrMid > lrMidArr[prev] ? 'Linear regression slope angled upward.' : 'Linear regression slope angled downward.',
    '#38BDF8',
    lrMidArr,
    { upperVals: lrUpperArr, lowerVals: lrLowerArr }
  );

  const bullPow = bullPowerArr[last];
  const bearPow = bearPowerArr[last];
  const elderScore =
    bullPow > 0 && bearPow > bearPowerArr[prev] && bullPow + bearPow > 0
      ? 72
      : bullPow + bearPow < 0
      ? -70
      : 0;
  addIndicator(
    'elder_ray',
    'قدرت گاو و خرس الدر (Elder-Ray)',
    'Elder-Ray Bull & Bear Power (13)',
    'Elder-Ray',
    'smart_money',
    'oscillator',
    '13',
    'سنجش توان خریداران در سقف و فروشندگان در کف',
    'Measures high/low buyer-seller dominance',
    `+${Math.round(bullPow)} / ${Math.round(bearPow)}`,
    elderScore,
    1.7,
    elderScore > 0 ? 'توان گاوی بر فشار فروش خرس‌ها غلبه دارد.' : 'فشار خرسی در ساختار کندلی سنگینی می‌کند.',
    elderScore > 0 ? 'Bull power outweighs bear pressure.' : 'Bear power dominates intraday extremes.',
    '#10B981',
    bullPowerArr,
    { secondaryColor: '#EF4444', secondaryVals: bearPowerArr }
  );

  const aUp = aroonUpArr[last];
  const aDn = aroonDownArr[last];
  addIndicator(
    'aroon',
    'آرون روند و زمان شکست (Aroon 25)',
    'Aroon Up / Down (25)',
    'Aroon',
    'smart_money',
    'oscillator',
    '25',
    'سنجش تازگی سقف‌ها و کف‌های جدید',
    'Measures recency of highs vs lows',
    `${aUp.toFixed(0)} / ${aDn.toFixed(0)}`,
    aUp >= 70 && aDn <= 30 ? 80 : aDn >= 70 && aUp <= 30 ? -80 : aUp > aDn ? 30 : -30,
    1.8,
    aUp > aDn ? 'آرون صعودی بالاتر؛ سقف‌های جدید نزدیک‌ترند.' : 'آرون نزولی غالب؛ کف‌های جدید نزدیک‌ترند.',
    aUp > aDn ? 'Aroon Up dominates; fresh highs more recent.' : 'Aroon Down dominates; fresh lows more recent.',
    '#22C55E',
    aroonUpArr,
    { secondaryColor: '#F43F5E', secondaryVals: aroonDownArr }
  );

  const smcHi = smcHighArr[last];
  const smcLo = smcLowArr[last];
  const smcEq = smcEqArr[last];
  const smcScore =
    currentPrice >= smcHi * 0.996 ? 85 : currentPrice <= smcLo * 1.004 ? -85 : currentPrice > smcEq ? 40 : -40;
  addIndicator(
    'smc_bos',
    'ساختار اسمارت‌مانی و شکست ساختار (SMC BOS)',
    'Smart Money Structure & BOS (18)',
    'SMC BOS',
    'smart_money',
    'overlay',
    '18',
    'ردگیری شکست سقف/کف نقدینگی (BOS)',
    'Liquidity swing & Break of Structure',
    `EQ: $${Math.round(smcEq).toLocaleString('en-US')}`,
    smcScore,
    2.6,
    smcScore >= 40 ? 'قیمت در محدوده پریمیوم بالای تعادل ساختار (BOS صعودی).' : 'فشار سمت پایین ساختار نقدینگی اسمارت‌مانی.',
    smcScore >= 40 ? 'Bullish market structure above equilibrium.' : 'Bearish structure below SMC equilibrium.',
    '#F43F5E',
    smcEqArr,
    { upperVals: smcHighArr, lowerVals: smcLowArr }
  );

  addIndicator(
    'macro_derivatives',
    'تلفیق ماکرو و مشتقات (ترس‌وطمع + فاندینگ + BTC.D)',
    'Macro & Derivatives Confluence',
    'Macro/Perp',
    'smart_money',
    'oscillator',
    'Live',
    'سنجش ریسک اهرم بازار آتی و سنتیمنت',
    'Contrarian sentiment + perp leverage filter',
    `${fg}/100 · ${funding >= 0 ? '+' : ''}${funding.toFixed(3)}%`,
    macroScore,
    3.0,
    macroScore > 15 ? 'نرخ فاندینگ و جو روانی از انباشت حمایت می‌کند.' : macroScore < -15 ? 'هشدار اهرم اشباع یا طمع افراطی در مشتقات.' : 'تعادل نسبی در مشتقات و سنتیمنت بازار.',
    macroScore > 15 ? 'Funding & sentiment backdrop constructive for accumulation.' : macroScore < -15 ? 'Crowded perp funding or extreme greed risk.' : 'Balanced derivatives and sentiment backdrop.',
    '#A855F7',
    macroBaselineSeries
  );

  // Aggregate Weighted Composite Score across all 50 indicators
  const totalWeight = indicators.reduce((acc, i) => acc + i.weightPct, 0) || 100;
  const weightedSum = indicators.reduce((acc, i) => acc + i.score * i.weightPct, 0);
  const compositeScore = clamp(Math.round(weightedSum / totalWeight), -100, 100);

  const techIndicators = indicators.filter((i) => i.id !== 'macro_derivatives');
  const techWeight = techIndicators.reduce((acc, i) => acc + i.weightPct, 0) || 1;
  const technicalScore = clamp(
    Math.round(techIndicators.reduce((acc, i) => acc + i.score * i.weightPct, 0) / techWeight),
    -100,
    100
  );

  const bullishCount = indicators.filter((i) => i.bias === 'bullish').length;
  const neutralCount = indicators.filter((i) => i.bias === 'neutral').length;
  const bearishCount = indicators.filter((i) => i.bias === 'bearish').length;

  const avgCatScore = (cat: IndicatorCategory) => {
    const items = indicators.filter((i) => i.category === cat);
    if (items.length === 0) return 0;
    return Math.round(items.reduce((acc, i) => acc + i.score, 0) / items.length);
  };

  const categoryScores: Record<IndicatorCategory, number> = {
    trend: avgCatScore('trend'),
    momentum: avgCatScore('momentum'),
    volatility: avgCatScore('volatility'),
    volume: avgCatScore('volume'),
    smart_money: avgCatScore('smart_money'),
  };

  let action: SignalAction = 'NEUTRAL';
  if (compositeScore >= 42) action = 'STRONG_BUY';
  else if (compositeScore >= 14) action = 'BUY';
  else if (compositeScore <= -42) action = 'STRONG_SELL';
  else if (compositeScore <= -14) action = 'SELL';

  const consensusSpread = Math.abs(bullishCount - bearishCount) / Math.max(1, indicators.length);
  const confidencePct = clamp(
    Math.round(48 + Math.abs(compositeScore) * 0.36 + consensusSpread * 18),
    46,
    96
  );

  // Support & Resistance from lookback
  const lookback = safeCandles.slice(-60);
  const sortedLows = lookback.map((c) => c.low).sort((a, b) => a - b);
  const sortedHighs = lookback.map((c) => c.high).sort((a, b) => b - a);
  const support1 = Math.min(currentPrice * 0.992, sortedLows[Math.floor(sortedLows.length * 0.15)] || currentPrice * 0.975);
  const support2 = Math.min(support1 * 0.99, sortedLows[0] || currentPrice * 0.95);
  const resistance1 = Math.max(currentPrice * 1.008, sortedHighs[Math.floor(sortedHighs.length * 0.15)] || currentPrice * 1.025);
  const resistance2 = Math.max(resistance1 * 1.01, sortedHighs[0] || currentPrice * 1.05);

  // ATR-Calibrated Actionable Execution Levels (Entry, SL, TP1, TP2, TP3)
  const riskUnit = Math.max(atrNow * 1.35, currentPrice * 0.0075);
  const isSell = action === 'SELL' || action === 'STRONG_SELL';

  const entryZoneLow = isSell ? currentPrice * 0.999 : currentPrice - riskUnit * 0.25;
  const entryZoneHigh = isSell ? currentPrice + riskUnit * 0.25 : currentPrice * 1.001;
  const stopLoss = isSell ? currentPrice + riskUnit * 1.2 : currentPrice - riskUnit * 1.2;
  const takeProfit1 = isSell ? currentPrice - riskUnit * 1.8 : currentPrice + riskUnit * 1.8;
  const takeProfit2 = isSell ? currentPrice - riskUnit * 3.0 : currentPrice + riskUnit * 3.0;
  const takeProfit3 = isSell ? currentPrice - riskUnit * 4.5 : currentPrice + riskUnit * 4.5;
  const riskRewardRatio = Number(
    (Math.abs(takeProfit2 - currentPrice) / Math.max(1e-6, Math.abs(currentPrice - stopLoss))).toFixed(2)
  );

  return {
    timeframe,
    timeframeProfileLabel: cal.profileName[language],
    calibration: cal,
    action,
    compositeScore,
    confidencePct,
    currentPrice,
    entryZoneLow,
    entryZoneHigh,
    stopLoss,
    takeProfit1,
    takeProfit2,
    takeProfit3,
    riskRewardRatio,
    supportLevels: [support1, support2],
    resistanceLevels: [resistance1, resistance2],
    ema20: vEmaFast,
    ema50: vEmaMid,
    ema200: vEmaSlow,
    rsi14: rsiNow,
    macdLine: macdNow,
    macdSignal: macdSigNow,
    macdHist: macdHistNow,
    bbUpper: bb.upper[last],
    bbMiddle: bb.middle[last],
    bbLower: bb.lower[last],
    bbPercentB: bbPctNow,
    stochK: skNow,
    stochD: sdNow,
    atr14: atrNow,
    atrPct: atrPctNow,
    technicalScore,
    fundamentalScore: macroScore,
    bullishCount,
    neutralCount,
    bearishCount,
    categoryScores,
    indicators,
  };
}
