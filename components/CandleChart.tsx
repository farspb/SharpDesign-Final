import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  IChartApi,
  IPriceLine,
  ISeriesApi,
  LineSeries,
  LineStyle,
  LogicalRange,
  SeriesType,
  UTCTimestamp,
} from 'lightweight-charts';
import {
  CandlestickChart,
  Layers,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  IndicatorCategory,
  IndicatorMetric,
  Language,
  OHLCVCandle,
  QuantitativeAnalysis,
  Theme,
  Timeframe,
} from '../types';
import { DICTIONARY } from '../constants';

interface CandleChartProps {
  candles: OHLCVCandle[];
  analysis: QuantitativeAnalysis;
  timeframe: Timeframe;
  language: Language;
  theme: Theme;
  isLoading: boolean;
  activeIndicatorIds: string[];
  onToggleIndicator: (id: string) => void;
  onApplyPreset: (ids: string[]) => void;
}

export const INDICATOR_PRESETS: Record<'institutional' | 'momentum' | 'smart_money' | 'minimal', string[]> = {
  institutional: ['ema_fast', 'ema_mid', 'ema_slow', 'supertrend', 'vwap', 'macd', 'rsi'],
  momentum: ['ema_fast', 'hma', 'psar', 'rsi', 'stoch_rsi', 'macd', 'mfi'],
  smart_money: ['smc_bos', 'fib_golden', 'bb_bands', 'keltner', 'vwap', 'obv', 'adx'],
  minimal: [],
};

const TV_INTERVAL_MAP: Record<Timeframe, string> = {
  '15m': '15',
  '1H': '60',
  '4H': '240',
  '1D': 'D',
  '1W': 'W',
};

export const CandleChart: React.FC<CandleChartProps> = ({
  candles,
  analysis,
  timeframe,
  language,
  theme,
  isLoading,
  activeIndicatorIds,
  onToggleIndicator,
  onApplyPreset,
}) => {
  const dict = DICTIONARY[language].terminal;
  const isFa = language === 'fa';
  const isDark = theme === 'dark';

  const [tvMode, setTvMode] = useState<'quant' | 'tv_widget'>('quant');
  const [chartStyle, setChartStyle] = useState<'candle' | 'area'>('candle');
  const [showVolume, setShowVolume] = useState<boolean>(true);
  const [showSignalLevels, setShowSignalLevels] = useState<boolean>(true);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | IndicatorCategory>('all');
  const [hoveredOhlc, setHoveredOhlc] = useState<OHLCVCandle | null>(null);

  const mainContainerRef = useRef<HTMLDivElement | null>(null);
  const oscContainerRef = useRef<HTMLDivElement | null>(null);
  const tvWidgetRef = useRef<HTMLDivElement | null>(null);

  // Persistent chart & series refs so live price/candle ticks NEVER reset user zoom/pan
  const mainChartRef = useRef<IChartApi | null>(null);
  const oscChartRef = useRef<IChartApi | null>(null);
  const primarySeriesRef = useRef<ISeriesApi<'Candlestick'> | ISeriesApi<'Area'> | null>(null);
  const volSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const overlaySeriesMapRef = useRef<Map<string, ISeriesApi<SeriesType>>>(new Map());
  const oscSeriesMapRef = useRef<Map<string, ISeriesApi<SeriesType>>>(new Map());
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const candleBySecRef = useRef<Map<number, OHLCVCandle>>(new Map());
  const fittedTimeframeRef = useRef<Timeframe | null>(null);
  const lastLogicalRangeRef = useRef<LogicalRange | null>(null);

  const cleanCandles = useMemo(() => {
    const sorted = [...candles].sort((a, b) => a.timestamp - b.timestamp);
    const out: OHLCVCandle[] = [];
    let prevSec = -1;
    for (const c of sorted) {
      const sec = Math.floor(c.timestamp / 1000);
      if (sec > prevSec && Number.isFinite(c.close) && c.close > 0) {
        out.push(c);
        prevSec = sec;
      }
    }
    return out;
  }, [candles]);

  const hasCandles = cleanCandles.length > 0;

  const activeIndicators = useMemo(() => {
    const activeSet = new Set(activeIndicatorIds);
    return analysis.indicators.filter((ind) => activeSet.has(ind.id));
  }, [analysis.indicators, activeIndicatorIds]);

  const activeOverlays = useMemo(
    () => activeIndicators.filter((i) => i.placement === 'overlay'),
    [activeIndicators]
  );

  const activeOscillators = useMemo(
    () => activeIndicators.filter((i) => i.placement === 'oscillator'),
    [activeIndicators]
  );

  const hasOscillators = activeOscillators.length > 0;

  const filteredIndicators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return analysis.indicators.filter((ind) => {
      if (categoryFilter !== 'all' && ind.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ind.name.toLowerCase().includes(q) ||
        ind.shortName.toLowerCase().includes(q) ||
        ind.id.toLowerCase().includes(q)
      );
    });
  }, [analysis.indicators, categoryFilter, searchQuery]);

  // Reset initial-fit tracking ONLY when timeframe or chart mode explicitly changes
  useEffect(() => {
    fittedTimeframeRef.current = null;
    lastLogicalRangeRef.current = null;
  }, [timeframe, tvMode]);

  // 1) Chart Instantiation Effect: Only runs on structural switches (theme, style, timeframe, pane visibility)
  useEffect(() => {
    if (tvMode !== 'quant' || !hasCandles) return;
    const mainEl = mainContainerRef.current;
    if (!mainEl) return;

    const bgColor = isDark ? '#0E1420' : '#FFFFFF';
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridColor = isDark ? 'rgba(30, 41, 59, 0.65)' : 'rgba(226, 232, 240, 0.85)';
    const borderColor = isDark ? '#1E293B' : '#CBD5E1';

    const mainChart: IChartApi = createChart(mainEl, {
      width: mainEl.clientWidth,
      height: hasOscillators ? 540 : 600,
      layout: {
        background: { type: ColorType.Solid, color: bgColor },
        textColor,
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      rightPriceScale: {
        borderColor,
        scaleMargins: {
          top: 0.08,
          bottom: 0.22,
        },
      },
      timeScale: {
        borderColor,
        timeVisible: timeframe === '15m' || timeframe === '1H' || timeframe === '4H',
        secondsVisible: false,
      },
      crosshair: {
        vertLine: {
          color: isDark ? '#475569' : '#94A3B8',
          style: LineStyle.Dashed,
        },
        horzLine: {
          color: isDark ? '#475569' : '#94A3B8',
          style: LineStyle.Dashed,
        },
      },
    });

    const primarySeries =
      chartStyle === 'candle'
        ? mainChart.addSeries(CandlestickSeries, {
            upColor: '#10B981',
            downColor: '#EF4444',
            borderVisible: false,
            wickUpColor: '#10B981',
            wickDownColor: '#EF4444',
          })
        : mainChart.addSeries(AreaSeries, {
            lineColor: '#F59E0B',
            topColor: 'rgba(245, 158, 11, 0.28)',
            bottomColor: 'rgba(245, 158, 11, 0.02)',
            lineWidth: 2,
          });

    const volSeries = mainChart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    });
    mainChart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });

    mainChart.subscribeCrosshairMove((param) => {
      if (!param.time || typeof param.time !== 'number') {
        setHoveredOhlc(null);
        return;
      }
      const match = candleBySecRef.current.get(param.time);
      setHoveredOhlc(match || null);
    });

    let oscChart: IChartApi | null = null;
    const oscEl = oscContainerRef.current;
    if (hasOscillators && oscEl) {
      oscChart = createChart(oscEl, {
        width: oscEl.clientWidth,
        height: 180,
        layout: {
          background: { type: ColorType.Solid, color: bgColor },
          textColor,
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: 10.5,
        },
        grid: {
          vertLines: { color: gridColor },
          horzLines: { color: gridColor },
        },
        rightPriceScale: {
          borderColor,
          scaleMargins: { top: 0.12, bottom: 0.12 },
        },
        timeScale: {
          borderColor,
          timeVisible: timeframe === '15m' || timeframe === '1H' || timeframe === '4H',
          secondsVisible: false,
        },
      });
    }

    let syncing = false;
    mainChart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      if (range && fittedTimeframeRef.current === timeframe) {
        lastLogicalRangeRef.current = range;
      }
      if (syncing || !range || !oscChart) return;
      syncing = true;
      oscChart.timeScale().setVisibleLogicalRange(range);
      syncing = false;
    });

    if (oscChart) {
      oscChart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
        if (syncing || !range) return;
        syncing = true;
        if (fittedTimeframeRef.current === timeframe) {
          lastLogicalRangeRef.current = range;
        }
        mainChart.timeScale().setVisibleLogicalRange(range);
        syncing = false;
      });
    }

    mainChartRef.current = mainChart;
    oscChartRef.current = oscChart;
    primarySeriesRef.current = primarySeries;
    volSeriesRef.current = volSeries;
    overlaySeriesMapRef.current = new Map();
    oscSeriesMapRef.current = new Map();
    priceLinesRef.current = [];

    const resizeObserver = new ResizeObserver(() => {
      if (mainEl) {
        mainChart.applyOptions({ width: mainEl.clientWidth });
      }
      if (oscEl && oscChart) {
        oscChart.applyOptions({ width: oscEl.clientWidth });
      }
    });
    resizeObserver.observe(mainEl);
    if (oscEl) resizeObserver.observe(oscEl);

    return () => {
      resizeObserver.disconnect();
      mainChart.remove();
      if (oscChart) oscChart.remove();
      mainChartRef.current = null;
      oscChartRef.current = null;
      primarySeriesRef.current = null;
      volSeriesRef.current = null;
      overlaySeriesMapRef.current.clear();
      oscSeriesMapRef.current.clear();
      priceLinesRef.current = [];
    };
  }, [tvMode, isDark, chartStyle, timeframe, hasOscillators, hasCandles]);

  // 2) Live Data, Overlay & Price Line Sync Effect: Updates values in-place WITHOUT resetting user zoom/pan
  useEffect(() => {
    if (tvMode !== 'quant') return;
    const mainChart = mainChartRef.current;
    const primarySeries = primarySeriesRef.current;
    const volSeries = volSeriesRef.current;
    if (!mainChart || !primarySeries || cleanCandles.length === 0) return;

    const oscChart = oscChartRef.current;
    const prevRange =
      lastLogicalRangeRef.current ?? mainChart.timeScale().getVisibleLogicalRange();

    // Refresh hover lookup map cleanly
    const candleMap = new Map<number, OHLCVCandle>();
    cleanCandles.forEach((c) => candleMap.set(Math.floor(c.timestamp / 1000), c));
    candleBySecRef.current = candleMap;

    // Update Primary Price Series
    if (chartStyle === 'candle') {
      (primarySeries as ISeriesApi<'Candlestick'>).setData(
        cleanCandles.map((c) => ({
          time: Math.floor(c.timestamp / 1000) as UTCTimestamp,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }))
      );
    } else {
      (primarySeries as ISeriesApi<'Area'>).setData(
        cleanCandles.map((c) => ({
          time: Math.floor(c.timestamp / 1000) as UTCTimestamp,
          value: c.close,
        }))
      );
    }

    // Update Volume Histogram visibility & data
    mainChart.priceScale('right').applyOptions({
      scaleMargins: {
        top: 0.08,
        bottom: showVolume ? 0.22 : 0.08,
      },
    });
    if (volSeries) {
      volSeries.applyOptions({ visible: showVolume });
      if (showVolume) {
        volSeries.setData(
          cleanCandles.map((c) => ({
            time: Math.floor(c.timestamp / 1000) as UTCTimestamp,
            value: c.volume,
            color: c.close >= c.open ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)',
          }))
        );
      }
    }

    // Replace Signal Price Lines cleanly
    priceLinesRef.current.forEach((pl) => {
      try {
        primarySeries.removePriceLine(pl);
      } catch {
        // already removed
      }
    });
    priceLinesRef.current = [];

    if (showSignalLevels && analysis.currentPrice > 0) {
      const levels = [
        {
          price: analysis.stopLoss,
          color: '#EF4444',
          lineWidth: 1 as const,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: 'SL',
        },
        {
          price: (analysis.entryZoneLow + analysis.entryZoneHigh) / 2,
          color: '#F59E0B',
          lineWidth: 1 as const,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: 'ENTRY',
        },
        {
          price: analysis.takeProfit1,
          color: '#10B981',
          lineWidth: 1 as const,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: 'TP1',
        },
        {
          price: analysis.takeProfit2,
          color: '#059669',
          lineWidth: 1 as const,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: 'TP2',
        },
        {
          price: analysis.takeProfit3,
          color: '#34D399',
          lineWidth: 1 as const,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: 'TP3',
        },
      ];
      priceLinesRef.current = levels.map((cfg) => primarySeries.createPriceLine(cfg));
    }

    // Diff & update Price-Scale Overlay Line Series
    const nextOverlayKeys = new Set<string>();
    const syncMainLine = (
      key: string,
      points: { time: number; value: number }[] | undefined,
      color: string,
      lineWidth: 1 | 2,
      lineStyle: LineStyle
    ) => {
      if (!points || points.length === 0) return;
      nextOverlayKeys.add(key);
      let s = overlaySeriesMapRef.current.get(key) as ISeriesApi<'Line'> | undefined;
      if (!s) {
        s = mainChart.addSeries(LineSeries, {
          color,
          lineWidth,
          lineStyle,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });
        overlaySeriesMapRef.current.set(key, s);
      } else {
        s.applyOptions({ color, lineWidth, lineStyle });
      }
      s.setData(
        points
          .filter((p) => Number.isFinite(p.time) && Number.isFinite(p.value))
          .map((p) => ({ time: p.time as UTCTimestamp, value: p.value }))
      );
    };

    for (const ind of activeOverlays) {
      syncMainLine(`${ind.id}:main`, ind.series, ind.color, 2, LineStyle.Solid);
      syncMainLine(
        `${ind.id}:sec`,
        ind.secondarySeries,
        ind.secondaryColor || '#F59E0B',
        1,
        LineStyle.Dashed
      );
      syncMainLine(`${ind.id}:up`, ind.upperSeries, ind.color, 1, LineStyle.Dashed);
      syncMainLine(`${ind.id}:low`, ind.lowerSeries, ind.color, 1, LineStyle.Dashed);
    }

    for (const [key, series] of overlaySeriesMapRef.current.entries()) {
      if (!nextOverlayKeys.has(key)) {
        try {
          mainChart.removeSeries(series);
        } catch {
          // ignore
        }
        overlaySeriesMapRef.current.delete(key);
      }
    }

    // Diff & update Lower Oscillator Line Series
    if (oscChart) {
      const nextOscKeys = new Set<string>();
      activeOscillators.forEach((ind, idx) => {
        const scaleId = idx === 0 ? 'right' : `osc-${idx}`;
        if (ind.series.length > 0) {
          const key = `${ind.id}:main`;
          nextOscKeys.add(key);
          let l = oscSeriesMapRef.current.get(key) as ISeriesApi<'Line'> | undefined;
          if (!l) {
            l = oscChart.addSeries(LineSeries, {
              color: ind.color,
              lineWidth: 2,
              priceScaleId: scaleId,
              priceLineVisible: false,
              lastValueVisible: idx === 0,
            });
            oscSeriesMapRef.current.set(key, l);
          } else {
            l.applyOptions({ color: ind.color, priceScaleId: scaleId, lastValueVisible: idx === 0 });
          }
          l.setData(
            ind.series
              .filter((p) => Number.isFinite(p.time) && Number.isFinite(p.value))
              .map((p) => ({ time: p.time as UTCTimestamp, value: p.value }))
          );
        }
        if (ind.secondarySeries && ind.secondarySeries.length > 0) {
          const key = `${ind.id}:sec`;
          nextOscKeys.add(key);
          let sl = oscSeriesMapRef.current.get(key) as ISeriesApi<'Line'> | undefined;
          if (!sl) {
            sl = oscChart.addSeries(LineSeries, {
              color: ind.secondaryColor || '#F59E0B',
              lineWidth: 1,
              lineStyle: LineStyle.Dashed,
              priceScaleId: scaleId,
              priceLineVisible: false,
              lastValueVisible: false,
            });
            oscSeriesMapRef.current.set(key, sl);
          } else {
            sl.applyOptions({
              color: ind.secondaryColor || '#F59E0B',
              priceScaleId: scaleId,
            });
          }
          sl.setData(
            ind.secondarySeries
              .filter((p) => Number.isFinite(p.time) && Number.isFinite(p.value))
              .map((p) => ({ time: p.time as UTCTimestamp, value: p.value }))
          );
        }
      });

      for (const [key, series] of oscSeriesMapRef.current.entries()) {
        if (!nextOscKeys.has(key)) {
          try {
            oscChart.removeSeries(series);
          } catch {
            // ignore
          }
          oscSeriesMapRef.current.delete(key);
        }
      }
    }

    // Fit content ONCE per timeframe; otherwise strictly preserve the user's zoom & pan range
    if (fittedTimeframeRef.current !== timeframe) {
      mainChart.timeScale().fitContent();
      if (oscChart) oscChart.timeScale().fitContent();
      fittedTimeframeRef.current = timeframe;
      lastLogicalRangeRef.current = mainChart.timeScale().getVisibleLogicalRange();
    } else if (prevRange) {
      mainChart.timeScale().setVisibleLogicalRange(prevRange);
      if (oscChart) oscChart.timeScale().setVisibleLogicalRange(prevRange);
    }
  }, [
    tvMode,
    isDark,
    chartStyle,
    cleanCandles,
    showVolume,
    showSignalLevels,
    activeOverlays,
    activeOscillators,
    timeframe,
    analysis.stopLoss,
    analysis.takeProfit1,
    analysis.takeProfit2,
    analysis.takeProfit3,
    analysis.entryZoneLow,
    analysis.entryZoneHigh,
    analysis.currentPrice,
  ]);

  // Official TradingView Pro Advanced Chart Widget Embed
  useEffect(() => {
    if (tvMode !== 'tv_widget') return;
    const container = tvWidgetRef.current;
    if (!container) return;

    container.innerHTML = '';
    const widgetHost = document.createElement('div');
    widgetHost.className = 'tradingview-widget-container__widget';
    widgetHost.style.height = '100%';
    widgetHost.style.width = '100%';
    container.appendChild(widgetHost);

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: 'BINANCE:BTCUSDT',
      interval: TV_INTERVAL_MAP[timeframe] || '240',
      timezone: 'Etc/UTC',
      theme: isDark ? 'dark' : 'light',
      style: '1',
      locale: isFa ? 'fa_IR' : 'en',
      enable_publishing: false,
      allow_symbol_change: true,
      hide_side_toolbar: false,
      support_host: 'https://www.tradingview.com',
    });
    container.appendChild(script);

    return () => {
      if (container) container.innerHTML = '';
    };
  }, [tvMode, timeframe, isDark, isFa]);

  const activeCandle = hoveredOhlc || cleanCandles[cleanCandles.length - 1] || null;

  const categoryTabs: { id: 'all' | IndicatorCategory; label: string }[] = [
    { id: 'all', label: dict.catAll },
    { id: 'trend', label: dict.catTrend },
    { id: 'momentum', label: dict.catMomentum },
    { id: 'volatility', label: dict.catVolatility },
    { id: 'volume', label: dict.catVolume },
    { id: 'smart_money', label: dict.catSmartMoney },
  ];

  const getBiasColor = (bias: IndicatorMetric['bias']) => {
    if (bias === 'bullish') return 'text-emerald-600 dark:text-emerald-400';
    if (bias === 'bearish') return 'text-rose-600 dark:text-rose-400';
    return 'text-amber-600 dark:text-amber-400';
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-4 sm:p-5 space-y-3">
      {/* Top Toolbar: Chart Mode + OHLC Readout + TradingView & Indicator Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {dict.chartTitle} ({timeframe})
            </h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25">
              {analysis.timeframeProfileLabel}
            </span>
          </div>

          {activeCandle && tvMode === 'quant' && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              <span>
                {dict.open}:{' '}
                <strong className="text-slate-900 dark:text-slate-200">
                  ${Math.round(activeCandle.open).toLocaleString('en-US')}
                </strong>
              </span>
              <span>
                {dict.high}:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  ${Math.round(activeCandle.high).toLocaleString('en-US')}
                </strong>
              </span>
              <span>
                {dict.low}:{' '}
                <strong className="text-rose-600 dark:text-rose-400">
                  ${Math.round(activeCandle.low).toLocaleString('en-US')}
                </strong>
              </span>
              <span>
                {dict.close}:{' '}
                <strong className="text-slate-900 dark:text-slate-200">
                  ${Math.round(activeCandle.close).toLocaleString('en-US')}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Dual Mode Switch: 50-Indicator Quant Chart vs Official TradingView Pro Widget */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setTvMode('quant')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                tvMode === 'quant'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <CandlestickChart className="w-3.5 h-3.5" />
              <span>{dict.tvQuantMode}</span>
            </button>
            <button
              type="button"
              onClick={() => setTvMode('tv_widget')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                tvMode === 'tv_widget'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{dict.tvWidgetMode}</span>
            </button>
          </div>

          {tvMode === 'quant' && (
            <>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setChartStyle('candle')}
                  className={`px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    chartStyle === 'candle'
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {dict.candleMode}
                </button>
                <button
                  type="button"
                  onClick={() => setChartStyle('area')}
                  className={`px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    chartStyle === 'area'
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {dict.areaMode}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowVolume((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  showVolume
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                {dict.volumeOverlay}
              </button>

              <button
                type="button"
                onClick={() => setShowSignalLevels((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  showSignalLevels
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                SL/TP
              </button>

              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  pickerOpen
                    ? 'border-amber-500 bg-amber-500 text-slate-950'
                    : 'border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{dict.indicatorsBtn}</span>
                <span className="font-mono tabular-nums px-1.5 py-0.2 rounded bg-black/15 dark:bg-white/15 text-[11px]">
                  {activeIndicatorIds.length}/50
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Collapsible 50-Indicator Picker & Pro Trader Presets Drawer */}
      {tvMode === 'quant' && pickerOpen && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-[#0B0F17] p-3.5 space-y-3">
          {/* Presets Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 me-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>{dict.presetLabel}</span>
              </span>
              <button
                type="button"
                onClick={() => onApplyPreset(INDICATOR_PRESETS.institutional)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121824] hover:border-amber-500 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {dict.presetInstitutional}
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset(INDICATOR_PRESETS.momentum)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121824] hover:border-amber-500 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {dict.presetMomentum}
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset(INDICATOR_PRESETS.smart_money)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121824] hover:border-amber-500 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {dict.presetSmartMoney}
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset(INDICATOR_PRESETS.minimal)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121824] hover:border-rose-500 text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer"
              >
                {dict.clearIndicatorsBtn}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Search & Category Tabs */}
          <div className="flex flex-col md:flex-row gap-2.5 md:items-center justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={dict.indicatorSearchPlaceholder}
                className="w-full ps-8 pe-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121824] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {categoryTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    categoryFilter === tab.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white dark:bg-[#121824] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 50-Indicator Grid */}
          <div className="max-h-60 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 pe-1">
            {filteredIndicators.map((ind) => {
              const isActive = activeIndicatorIds.includes(ind.id);
              return (
                <button
                  key={ind.id}
                  type="button"
                  onClick={() => onToggleIndicator(ind.id)}
                  className={`text-start p-2.5 rounded-lg border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                    isActive
                      ? 'border-amber-500/70 bg-amber-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: ind.color }}
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {ind.shortName}
                      </span>
                      <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {ind.calibratedPeriod}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {ind.name}
                    </div>
                  </div>
                  <div className="text-end shrink-0 space-y-0.5">
                    <div className={`text-[11px] font-mono font-bold tabular-nums ${getBiasColor(ind.bias)}`} dir="ltr">
                      {ind.valueDisplay}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {ind.placement === 'overlay' ? dict.overlayTag : dict.oscillatorTag}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active On-Chart Indicator Chips */}
      {tvMode === 'quant' && activeIndicators.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeIndicators.map((ind) => (
            <button
              key={ind.id}
              type="button"
              onClick={() => onToggleIndicator(ind.id)}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-[11px] font-mono text-slate-700 dark:text-slate-300 hover:border-rose-500/50 cursor-pointer"
              title={ind.name}
            >
              <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: ind.color }} />
              <span>
                {ind.shortName} ({ind.calibratedPeriod})
              </span>
              <span className={`font-semibold ${getBiasColor(ind.bias)}`} dir="ltr">
                {ind.score > 0 ? `+${ind.score}` : ind.score}
              </span>
              <X className="w-3 h-3 text-slate-400" />
            </button>
          ))}
        </div>
      )}

      {/* Chart Canvas Area */}
      {tvMode === 'quant' ? (
        <div className="space-y-2" dir="ltr">
          {isLoading && cleanCandles.length === 0 ? (
            <div className="h-[600px] w-full flex items-center justify-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500">
              {isFa ? 'در حال دریافت کندل‌های واقعی بازار...' : 'Loading live OHLCV candles...'}
            </div>
          ) : (
            <>
              <div
                ref={mainContainerRef}
                className="w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800"
              />
              {activeOscillators.length > 0 && (
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between px-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>
                      {dict.oscillatorTag}:{' '}
                      {activeOscillators.map((o) => `${o.shortName} (${o.calibratedPeriod})`).join(' · ')}
                    </span>
                    <span className="tabular-nums">
                      ATR({analysis.calibration.atrLen}): ${Math.round(analysis.atr14).toLocaleString('en-US')} (
                      {analysis.atrPct.toFixed(2)}%)
                    </span>
                  </div>
                  <div
                    ref={oscContainerRef}
                    className="w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800"
                  />
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div
          ref={tvWidgetRef}
          dir="ltr"
          className="tradingview-widget-container w-full h-[640px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800"
        />
      )}

      {/* Footer Telemetry Line */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          {dict.calibratedForLabel}:{' '}
          <strong className="font-mono text-slate-800 dark:text-slate-200">
            {timeframe} ({analysis.calibration.profileName[language]})
          </strong>
        </span>
        <span className="font-mono tabular-nums">
          EMA({analysis.calibration.emaFast}/{analysis.calibration.emaMid}/{analysis.calibration.emaSlow}) · RSI(
          {analysis.calibration.rsiLen}) · ATR({analysis.calibration.atrLen})
        </span>
      </div>
    </div>
  );
};
