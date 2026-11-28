import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRightLeft,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Minus,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useMarket } from '../contexts/MarketContext';
import { CandleChart, INDICATOR_PRESETS } from '../components/CandleChart';
import { computeCompositeSignal } from '../services/quantEngine';
import {
  AISignalReasoning,
  FeedStatus,
  IndicatorCategory,
  IranianExchangeId,
  KlinesResponse,
  OHLCVCandle,
  SignalAction,
  Timeframe,
} from '../types';

const TIMEFRAMES: Timeframe[] = ['15m', '1H', '4H', '1D', '1W'];

export const Terminal: React.FC = () => {
  const { language, dict } = useLanguage();
  const { theme } = useTheme();
  const {
    snapshot,
    isLoading: snapshotLoading,
    isRefreshing,
    error: snapshotError,
    isLiveActive,
    refreshNow,
    btcFlash,
    tetherFlash,
    refreshTick,
  } = useMarket();

  const t = dict.terminal;
  const isFa = language === 'fa';

  const [timeframe, setTimeframe] = useState<Timeframe>('4H');
  const [candles, setCandles] = useState<OHLCVCandle[]>([]);
  const [klinesSource, setKlinesSource] = useState<string>('');
  const [klinesLoading, setKlinesLoading] = useState<boolean>(true);
  const [klinesError, setKlinesError] = useState<string | null>(null);

  // Quick USDT <-> Toman Converter state
  const [converterSource, setConverterSource] = useState<'avg' | IranianExchangeId>('avg');
  const [usdtInput, setUsdtInput] = useState<string>('100');
  const [lastEdited, setLastEdited] = useState<'usdt' | 'toman'>('usdt');
  const [tomanInput, setTomanInput] = useState<string>('');

  // AI Signal Reasoning state
  const [aiReasoning, setAiReasoning] = useState<AISignalReasoning | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Active 50-Indicator TradingView Chart Overlays & Matrix Filters
  const [activeIndicatorIds, setActiveIndicatorIds] = useState<string[]>(
    INDICATOR_PRESETS.institutional
  );
  const [matrixCategory, setMatrixCategory] = useState<'all' | IndicatorCategory>('all');
  const [matrixBias, setMatrixBias] = useState<'all' | 'bullish' | 'bearish' | 'neutral'>('all');
  const [matrixSearch, setMatrixSearch] = useState<string>('');

  const handleToggleIndicator = useCallback((id: string) => {
    setActiveIndicatorIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleApplyPreset = useCallback((ids: string[]) => {
    setActiveIndicatorIds(ids);
  }, []);

  const loadKlines = useCallback(async (tf: Timeframe) => {
    setKlinesLoading(true);
    try {
      const res = await fetch(`/api/market/klines?timeframe=${encodeURIComponent(tf)}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: KlinesResponse = await res.json();
      setCandles(Array.isArray(data.candles) ? data.candles : []);
      setKlinesSource(data.source || 'Binance');
      setKlinesError(null);
    } catch (err: any) {
      setKlinesError(err?.message || 'Failed to load candles');
    } finally {
      setKlinesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadKlines(timeframe);
  }, [timeframe, refreshTick, loadKlines]);

  // Calm candle refresh every 30s only when Live Stream is enabled
  useEffect(() => {
    if (!isLiveActive) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadKlines(timeframe);
      }
    }, 30000);
    return () => clearInterval(id);
  }, [isLiveActive, timeframe, loadKlines]);

  // Blend live consensus BTC price into newest candle so chart & 50 indicators stay live on active timeframe
  const candlesWithLivePrice = useMemo(() => {
    if (candles.length === 0) return candles;
    const liveUsd = snapshot?.btc?.consensusUsd ?? 0;
    if (!liveUsd || liveUsd <= 0) return candles;
    const updated = [...candles];
    const last = updated[updated.length - 1];
    updated[updated.length - 1] = {
      ...last,
      close: liveUsd,
      high: Math.max(last.high, liveUsd),
      low: Math.min(last.low, liveUsd),
    };
    return updated;
  }, [candles, snapshot?.btc?.consensusUsd]);

  const analysis = useMemo(
    () => computeCompositeSignal(candlesWithLivePrice, snapshot, timeframe, language),
    [candlesWithLivePrice, snapshot, timeframe, language]
  );

  const filteredMatrixIndicators = useMemo(() => {
    const q = matrixSearch.trim().toLowerCase();
    return analysis.indicators.filter((ind) => {
      if (matrixCategory !== 'all' && ind.category !== matrixCategory) return false;
      if (matrixBias !== 'all' && ind.bias !== matrixBias) return false;
      if (!q) return true;
      return (
        ind.name.toLowerCase().includes(q) ||
        ind.shortName.toLowerCase().includes(q) ||
        ind.detail.toLowerCase().includes(q)
      );
    });
  }, [analysis.indicators, matrixCategory, matrixBias, matrixSearch]);

  const getCategoryLabel = (cat: IndicatorCategory) => {
    switch (cat) {
      case 'trend':
        return t.catTrend.replace(/\s*\(.*\)/, '');
      case 'momentum':
        return t.catMomentum.replace(/\s*\(.*\)/, '');
      case 'volatility':
        return t.catVolatility.replace(/\s*\(.*\)/, '');
      case 'volume':
        return t.catVolume.replace(/\s*\(.*\)/, '');
      case 'smart_money':
        return t.catSmartMoney.replace(/\s*\(.*\)/, '');
    }
  };

  // Active Tether Rate for converter across 5 Iranian exchanges
  const activeTetherRate = useMemo(() => {
    if (!snapshot) return 0;
    if (converterSource !== 'avg') {
      const selected = snapshot.tether.exchanges.find((ex) => ex.exchange === converterSource);
      if (selected && selected.lastToman > 0) {
        return selected.lastToman;
      }
    }
    return snapshot.tether.averageToman;
  }, [snapshot, converterSource]);

  useEffect(() => {
    if (!activeTetherRate) return;
    if (lastEdited === 'usdt') {
      const num = parseFloat(usdtInput.replace(/,/g, ''));
      if (!Number.isNaN(num) && num >= 0) {
        setTomanInput(Math.round(num * activeTetherRate).toLocaleString('en-US'));
      } else {
        setTomanInput('');
      }
    } else {
      const num = parseFloat(tomanInput.replace(/,/g, ''));
      if (!Number.isNaN(num) && num >= 0) {
        setUsdtInput((num / activeTetherRate).toFixed(2));
      } else {
        setUsdtInput('');
      }
    }
  }, [activeTetherRate, converterSource]);

  const handleUsdtChange = (val: string) => {
    setLastEdited('usdt');
    setUsdtInput(val);
    const num = parseFloat(val.replace(/,/g, ''));
    if (!Number.isNaN(num) && num >= 0 && activeTetherRate > 0) {
      setTomanInput(Math.round(num * activeTetherRate).toLocaleString('en-US'));
    } else {
      setTomanInput('');
    }
  };

  const handleTomanChange = (val: string) => {
    setLastEdited('toman');
    setTomanInput(val);
    const num = parseFloat(val.replace(/,/g, ''));
    if (!Number.isNaN(num) && num >= 0 && activeTetherRate > 0) {
      setUsdtInput((num / activeTetherRate).toFixed(2));
    } else {
      setUsdtInput('');
    }
  };

  const handleGenerateAiReasoning = async () => {
    if (!snapshot || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const compactAnalysis = {
        ...analysis,
        indicators: analysis.indicators.map(({ series, secondarySeries, upperSeries, lowerSeries, ...rest }) => rest),
      };
      const res = await fetch('/api/ai/signal-reasoning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          timeframe,
          marketSnapshot: snapshot,
          analysis: compactAnalysis,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      setAiReasoning(json as AISignalReasoning);
    } catch (err: any) {
      setAiError(err?.message || 'Unable to reach AI reasoning service');
    } finally {
      setAiLoading(false);
    }
  };

  const formatUsd = (v: number, decimals = 0) =>
    v > 0
      ? `$${v.toLocaleString('en-US', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })}`
      : '—';

  const formatToman = (v: number) =>
    v > 0 ? Math.round(v).toLocaleString('en-US') : '—';

  const formatCompactUsd = (v: number) => {
    if (!v || v <= 0) return '—';
    if (v >= 1e12) return `$${(v / 1e12).toFixed(2)}T`;
    if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
    if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
    return `$${Math.round(v).toLocaleString('en-US')}`;
  };

  const renderStatusLabel = (status: FeedStatus) => {
    if (status === 'live') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t.statusLive}</span>
        </span>
      );
    }
    if (status === 'cached') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{t.statusCached}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{t.statusUnavailable}</span>
      </span>
    );
  };

  const getSignalStyles = (action: SignalAction) => {
    switch (action) {
      case 'STRONG_BUY':
        return {
          bg: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300',
          icon: <TrendingUp className="w-4 h-4 shrink-0" />,
        };
      case 'BUY':
        return {
          bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400',
          icon: <ArrowUpRight className="w-4 h-4 shrink-0" />,
        };
      case 'STRONG_SELL':
        return {
          bg: 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300',
          icon: <TrendingDown className="w-4 h-4 shrink-0" />,
        };
      case 'SELL':
        return {
          bg: 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400',
          icon: <ArrowDownRight className="w-4 h-4 shrink-0" />,
        };
      default:
        return {
          bg: 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300',
          icon: <Minus className="w-4 h-4 shrink-0" />,
        };
    }
  };

  const signalStyle = getSignalStyles(analysis.action);

  const lastSyncFormatted = useMemo(() => {
    if (!snapshot?.timestamp) return '—';
    return new Date(snapshot.timestamp).toLocaleTimeString(isFa ? 'fa-IR' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  }, [snapshot?.timestamp, isFa]);

  const btcConsensusUsd = snapshot?.btc.consensusUsd ?? 0;
  const btcChangePct = snapshot?.btc.change24hPct ?? 0;
  const avgTetherToman = snapshot?.tether.averageToman ?? 0;
  const btcTomanEstimate =
    btcConsensusUsd > 0 && avgTetherToman > 0 ? btcConsensusUsd * avgTetherToman : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Page Title & Live Sync Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            {t.pageSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Timeframe Selector */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-1">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  timeframe === tf
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Last Sync Readout */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] text-xs text-slate-600 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{t.lastSync}:</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-200">
              {lastSyncFormatted}
            </span>
          </div>

          {/* Manual Refresh Button inside Workspace */}
          <button
            type="button"
            onClick={() => void refreshNow(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121824] hover:border-amber-500/60 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? dict.nav.refreshing : dict.nav.refreshBtn}</span>
          </button>
        </div>
      </div>

      {/* Error banner if snapshot completely failed */}
      {(snapshotError || klinesError) && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{snapshotError || klinesError}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshNow(true)}
            className="px-3 py-1 rounded-md bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            {dict.nav.refreshBtn}
          </button>
        </div>
      )}

      {/* Top Hero Strip: Live Bitcoin Spot + Live Tether Hub (5 Top Iranian Exchanges) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Global Bitcoin Spot Card */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                {t.btcSpotTitle}
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.consensusLabel}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono font-semibold tabular-nums ${
                btcChangePct >= 0
                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                  : 'bg-rose-500/12 text-rose-700 dark:text-rose-400'
              }`}
            >
              {btcChangePct >= 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {btcChangePct >= 0 ? '+' : ''}
              {btcChangePct.toFixed(2)}%
            </span>
          </div>

          <div className="space-y-1.5">
            <div
              className={`text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight transition-colors duration-300 ${
                btcFlash === 'up'
                  ? 'text-emerald-500'
                  : btcFlash === 'down'
                  ? 'text-rose-500'
                  : 'text-slate-900 dark:text-slate-50'
              }`}
            >
              {snapshotLoading && !snapshot ? '...' : formatUsd(btcConsensusUsd, 2)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {btcTomanEstimate > 0
                ? `≈ ${formatToman(btcTomanEstimate)} ${t.toman}`
                : '—'}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.high24h}</div>
              <div className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {formatUsd(snapshot?.btc.high24hUsd ?? 0)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.low24h}</div>
              <div className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {formatUsd(snapshot?.btc.low24hUsd ?? 0)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.vol24h}</div>
              <div className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {formatCompactUsd(snapshot?.btc.volume24hUsd ?? 0)}
              </div>
            </div>
          </div>
        </section>

        {/* Live Tether-to-Toman Hub (5 Top Iranian Exchanges) + Quick Converter */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {t.tetherHubTitle}
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  ({snapshot?.tether.activeCount ?? 0}/5 {t.activeVenuesLabel})
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
                <span
                  className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums transition-colors duration-300 ${
                    tetherFlash === 'up'
                      ? 'text-emerald-500'
                      : tetherFlash === 'down'
                      ? 'text-rose-500'
                      : 'text-slate-900 dark:text-slate-50'
                  }`}
                >
                  {snapshotLoading && !snapshot ? '...' : formatToman(avgTetherToman)}
                </span>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.toman}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  ({formatToman(snapshot?.tether.averageRial ?? 0)} {t.rial})
                </span>
              </div>
            </div>

            <div className="text-end">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.spreadLabel}</div>
              <div className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {formatToman(snapshot?.tether.spreadToman ?? 0)} {t.toman}{' '}
                <span className="text-slate-500">
                  ({(snapshot?.tether.spreadPct ?? 0).toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>

          {/* 5 Live Connected Iranian Exchanges Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {(snapshot?.tether.exchanges ?? []).map((quote) => {
              const isSelectedSource = converterSource === quote.exchange;
              return (
                <button
                  key={quote.exchange}
                  type="button"
                  onClick={() => setConverterSource(quote.exchange)}
                  className={`text-start rounded-lg border p-2.5 space-y-1.5 transition-colors cursor-pointer ${
                    isSelectedSource
                      ? 'border-amber-500/70 bg-amber-500/5 dark:bg-amber-500/10'
                      : 'border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0B0F17]/60 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {t.iranianExchanges[quote.exchange]}
                    </span>
                    {renderStatusLabel(quote.status)}
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                      {formatToman(quote.lastToman)}{' '}
                      <span className="text-[10px] font-normal text-slate-500">{t.toman}</span>
                    </span>
                    <span
                      className={`text-[11px] font-mono tabular-nums font-semibold ${
                        quote.change24hPct >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {quote.change24hPct >= 0 ? '+' : ''}
                      {quote.change24hPct.toFixed(2)}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 dark:border-slate-800 text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <span>
                      {formatToman(quote.lastRial)} {t.rial}
                    </span>
                    <span>
                      {formatToman(quote.low24hToman)} – {formatToman(quote.high24hToman)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick USDT <-> Toman Converter */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-0">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t.amountUsdt}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={usdtInput}
                onChange={(e) => handleUsdtChange(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="hidden sm:flex items-center justify-center pb-2 text-slate-400">
              <ArrowRightLeft className="w-4 h-4" />
            </div>

            <div className="flex-1 min-w-0">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t.amountToman}
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={tomanInput}
                onChange={(e) => handleTomanChange(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:w-48">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t.converterSource}
              </label>
              <select
                value={converterSource}
                onChange={(e) => setConverterSource(e.target.value as 'avg' | IranianExchangeId)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="avg">{t.weightedAvg}</option>
                {(['nobitex', 'wallex', 'bitpin', 'tabdeal', 'ompfinex'] as IranianExchangeId[]).map(
                  (id) => (
                    <option key={id} value={id}>
                      {t.iranianExchanges[id]}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
        </section>
      </div>

      {/* Main Analytical Workspace: Chart + Fundamentals (Left) | Composite Signal + AI Reasoning (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: OHLCV CandleChart + Macro Fundamentals */}
        <div className="lg:col-span-7 space-y-5">
          <CandleChart
            candles={candlesWithLivePrice}
            analysis={analysis}
            timeframe={timeframe}
            language={language}
            theme={theme}
            isLoading={klinesLoading}
            activeIndicatorIds={activeIndicatorIds}
            onToggleIndicator={handleToggleIndicator}
            onApplyPreset={handleApplyPreset}
          />

          {/* Fundamental & Market Structure Strip */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t.fundamentalsTitle}
              </h2>
              {klinesSource && (
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  OHLCV: {klinesSource}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.fearGreed}</div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                  {snapshot?.fundamentals.fearGreedValue ?? '—'}
                  <span className="text-xs font-normal text-slate-500">/100</span>
                </div>
                <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5 truncate">
                  {snapshot?.fundamentals.fearGreedLabel ?? '—'}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.btcDominance}
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                  {snapshot ? `${snapshot.fundamentals.btcDominancePct.toFixed(1)}%` : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">BTC.D</div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.fundingRate}</div>
                <div
                  className={`text-base font-bold font-mono tabular-nums mt-1 ${
                    (snapshot?.fundamentals.fundingRatePct ?? 0) >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {snapshot
                    ? `${snapshot.fundamentals.fundingRatePct >= 0 ? '+' : ''}${snapshot.fundamentals.fundingRatePct.toFixed(4)}%`
                    : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">8h Perp</div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.marketCap}</div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                  {formatCompactUsd(snapshot?.fundamentals.totalMarketCapUsd ?? 0)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">Global MCap</div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Quantitative Signal Verdict + Smart AI Reasoning */}
        <div className="lg:col-span-5 space-y-5">
          {/* Quantitative Composite Signal Verdict */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-500 shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  {t.signalVerdictTitle}
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold ${signalStyle.bg}`}
              >
                {signalStyle.icon}
                <span>{t.actions[analysis.action]}</span>
              </span>
            </div>

            {/* Confidence & Composite Score Progress */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.confidenceLabel}
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                  {analysis.confidencePct}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.compositeScoreLabel}
                </div>
                <div
                  className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                    analysis.compositeScore >= 15
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : analysis.compositeScore <= -15
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {analysis.compositeScore > 0 ? `+${analysis.compositeScore}` : analysis.compositeScore}
                  <span className="text-xs font-normal text-slate-500"> / 100</span>
                </div>
              </div>
            </div>

            {/* 50-Indicator Vote Tally Bar */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {t.voteTallyLabel}
                </span>
                <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                  {analysis.timeframeProfileLabel}
                </span>
              </div>
              <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
                <div
                  className="bg-emerald-500 transition-all duration-300"
                  style={{ width: `${(analysis.bullishCount / Math.max(1, analysis.indicators.length)) * 100}%` }}
                />
                <div
                  className="bg-amber-400 transition-all duration-300"
                  style={{ width: `${(analysis.neutralCount / Math.max(1, analysis.indicators.length)) * 100}%` }}
                />
                <div
                  className="bg-rose-500 transition-all duration-300"
                  style={{ width: `${(analysis.bearishCount / Math.max(1, analysis.indicators.length)) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {t.bullishVotes}: {analysis.bullishCount}
                </span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  {t.neutralVotes}: {analysis.neutralCount}
                </span>
                <span className="text-rose-600 dark:text-rose-400 font-semibold">
                  {t.bearishVotes}: {analysis.bearishCount}
                </span>
              </div>
            </div>

            {/* Technical vs Fundamental Split */}
            <div className="flex items-center justify-between text-xs px-1 text-slate-600 dark:text-slate-400">
              <span>
                {t.technicalWeight}:{' '}
                <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {analysis.technicalScore > 0 ? `+${analysis.technicalScore}` : analysis.technicalScore}
                </strong>
              </span>
              <span>
                {t.fundamentalWeight}:{' '}
                <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {analysis.fundamentalScore > 0 ? `+${analysis.fundamentalScore}` : analysis.fundamentalScore}
                </strong>
              </span>
              <span>
                {t.riskReward}:{' '}
                <strong className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  1:{analysis.riskRewardRatio}
                </strong>
              </span>
            </div>

            {/* Actionable Execution Levels */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.entryZone}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {formatUsd(analysis.entryZoneLow)} – {formatUsd(analysis.entryZoneHigh)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.stopLoss}</span>
                <span className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                  {formatUsd(analysis.stopLoss)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.takeProfit1}</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatUsd(analysis.takeProfit1)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.takeProfit2}</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatUsd(analysis.takeProfit2)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.takeProfit3}</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-500 dark:text-emerald-300">
                  {formatUsd(analysis.takeProfit3)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.supportLevels}</span>
                <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  {formatUsd(analysis.supportLevels[0])} / {formatUsd(analysis.supportLevels[1])}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.resistanceLevels}</span>
                <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  {formatUsd(analysis.resistanceLevels[0])} / {formatUsd(analysis.resistanceLevels[1])}
                </span>
              </div>
            </div>
          </section>

          {/* Smart AI Signal Reasoning Card */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-amber-500 shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  {t.aiReasoningTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void handleGenerateAiReasoning()}
                disabled={aiLoading || !snapshot}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                <span>{aiReasoning ? t.aiRegenerateBtn : t.aiGenerateBtn}</span>
              </button>
            </div>

            {aiLoading && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {t.aiLoading}
              </div>
            )}

            {aiError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {t.aiErrorPrefix} {aiError}
                </span>
              </div>
            )}

            {!aiLoading && !aiReasoning && !aiError && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.aiEmptyHint}
              </p>
            )}

            {!aiLoading && aiReasoning && (
              <div className="space-y-3.5 text-xs sm:text-sm">
                <div className="font-bold text-slate-900 dark:text-slate-50 leading-snug">
                  {aiReasoning.headline}
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {aiReasoning.executiveSummary}
                </p>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    {t.aiTechnicalHeading}
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc ps-4">
                    {aiReasoning.technicalFactors.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                    {t.aiFundamentalHeading}
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc ps-4">
                    {aiReasoning.fundamentalFactors.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 space-y-1 text-xs">
                  <div className="font-semibold text-rose-700 dark:text-rose-300">
                    {t.aiRiskHeading}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {aiReasoning.riskAndInvalidation}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>
                    {t.aiHorizonHeading}: {aiReasoning.horizonNote}
                  </span>
                  <span className="font-mono">{aiReasoning.model}</span>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Quantitative 50-Indicator Matrix Table (Filterable & Click-to-Plot) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                {t.indicatorMatrixTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.indicatorMatrixSubtitle}
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-md border border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300">
              {t.matrixClickHint} · {activeIndicatorIds.length}/50
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', label: t.catAll },
                  { id: 'trend', label: t.catTrend },
                  { id: 'momentum', label: t.catMomentum },
                  { id: 'volatility', label: t.catVolatility },
                  { id: 'volume', label: t.catVolume },
                  { id: 'smart_money', label: t.catSmartMoney },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMatrixCategory(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    matrixCategory === tab.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-100 dark:bg-[#0B0F17] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={matrixSearch}
                  onChange={(e) => setMatrixSearch(e.target.value)}
                  placeholder={t.indicatorSearchPlaceholder}
                  className="ps-8 pe-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 w-56"
                />
              </div>

              <select
                value={matrixBias}
                onChange={(e) =>
                  setMatrixBias(e.target.value as 'all' | 'bullish' | 'bearish' | 'neutral')
                }
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="all">{t.biasAll}</option>
                <option value="bullish">{t.biasBullish}</option>
                <option value="bearish">{t.biasBearish}</option>
                <option value="neutral">{t.biasNeutral}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-start border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 text-start font-semibold">{t.colPlot}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colIndicator}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colCategory}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colPeriod}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colValue}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colBias}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colWeight}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colInterpretation}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
              {filteredMatrixIndicators.map((ind) => {
                const isPlotted = activeIndicatorIds.includes(ind.id);
                return (
                  <tr
                    key={ind.id}
                    onClick={() => handleToggleIndicator(ind.id)}
                    className={`cursor-pointer transition-colors ${
                      isPlotted
                        ? 'bg-amber-500/8 hover:bg-amber-500/12'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-md border ${
                          isPlotted
                            ? 'border-amber-500 bg-amber-500 text-slate-950'
                            : 'border-slate-200 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        {isPlotted ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: ind.color }}
                        />
                        <span>{ind.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {getCategoryLabel(ind.category)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {ind.calibratedPeriod}
                    </td>
                    <td
                      className="py-3 px-4 font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap"
                      dir="ltr"
                    >
                      {ind.valueDisplay}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {ind.bias === 'bullish' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          <span>{t.biasBullish}</span>
                        </span>
                      ) : ind.bias === 'bearish' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                          <ArrowDownRight className="w-3.5 h-3.5" />
                          <span>{t.biasBearish}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                          <Minus className="w-3.5 h-3.5" />
                          <span>{t.biasNeutral}</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {ind.weightPct}%
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 min-w-[240px]">
                      {ind.detail}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Trusted Global & Local Price Feeds Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            {t.exchangesTitle}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17]/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 text-start font-semibold">{t.colSource}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colPriceUsd}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colChange24h}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colRange24h}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
              {(snapshot?.btc.exchanges ?? []).map((ex) => (
                <tr
                  key={ex.source}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {ex.label}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {formatUsd(ex.priceUsd, 2)}
                  </td>
                  <td
                    className={`py-3 px-4 font-mono tabular-nums font-semibold ${
                      ex.change24hPct >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {ex.change24hPct !== 0
                      ? `${ex.change24hPct >= 0 ? '+' : ''}${ex.change24hPct.toFixed(2)}%`
                      : 'Spot Ref'}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatUsd(ex.low24hUsd)} – {formatUsd(ex.high24hUsd)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">{renderStatusLabel(ex.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
