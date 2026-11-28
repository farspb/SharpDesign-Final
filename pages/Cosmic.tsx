import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  Clock,
  ExternalLink,
  Minus,
  Moon,
  Orbit,
  RefreshCw,
  ShieldAlert,
  Sun,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useMarket } from '../contexts/MarketContext';
import { ZodiacWheel } from '../components/ZodiacWheel';
import { computeCosmicSignal } from '../services/cosmicEngine';
import {
  AICosmicReasoning,
  CosmicObservatorySnapshot,
  KlinesResponse,
  OHLCVCandle,
  PlanetId,
  SignalAction,
  Timeframe,
} from '../types';

const TIMEFRAMES: Timeframe[] = ['15m', '1H', '4H', '1D', '1W'];

export const Cosmic: React.FC = () => {
  const { language, dict } = useLanguage();
  const { theme } = useTheme();
  const { snapshot, refreshNow, refreshTick, isRefreshing: marketRefreshing } = useMarket();

  const c = dict.cosmic;
  const t = dict.terminal;
  const isFa = language === 'fa';

  const [timeframe, setTimeframe] = useState<Timeframe>('4H');
  const [candles, setCandles] = useState<OHLCVCandle[]>([]);
  const [observatory, setObservatory] = useState<CosmicObservatorySnapshot | null>(null);
  const [obsLoading, setObsLoading] = useState<boolean>(true);
  const [obsRefreshing, setObsRefreshing] = useState<boolean>(false);
  const [obsError, setObsError] = useState<string | null>(null);

  const [selectedPlanet, setSelectedPlanet] = useState<PlanetId | null>(null);
  const [showGenesis, setShowGenesis] = useState<boolean>(true);

  const [aiReasoning, setAiReasoning] = useState<AICosmicReasoning | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const fetchObservatory = useCallback(async (force = false) => {
    if (force) setObsRefreshing(true);
    try {
      const res = await fetch(`/api/cosmic/observatory${force ? '?force=1' : ''}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: CosmicObservatorySnapshot = await res.json();
      setObservatory(json);
      setObsError(null);
    } catch (err: any) {
      setObsError(err?.message || 'Unable to reach NASA & Ephemeris Observatory');
    } finally {
      setObsLoading(false);
      setObsRefreshing(false);
    }
  }, []);

  const fetchCandles = useCallback(async (tf: Timeframe) => {
    try {
      const res = await fetch(`/api/market/klines?timeframe=${encodeURIComponent(tf)}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return;
      const json: KlinesResponse = await res.json();
      if (Array.isArray(json.candles)) {
        setCandles(json.candles);
      }
    } catch {
      // keep existing candles on transient hiccup
    }
  }, []);

  useEffect(() => {
    void fetchObservatory(false);
  }, [fetchObservatory, refreshTick]);

  useEffect(() => {
    void fetchCandles(timeframe);
  }, [timeframe, refreshTick, fetchCandles]);

  const cosmicSignal = useMemo(
    () => computeCosmicSignal(observatory, candles, snapshot, timeframe, language),
    [observatory, candles, snapshot, timeframe, language]
  );

  const handleManualSync = async () => {
    await Promise.all([fetchObservatory(true), fetchCandles(timeframe), refreshNow(true)]);
  };

  const handleGenerateCosmicAi = async () => {
    if (!observatory || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/cosmic-reasoning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          timeframe,
          observatory,
          cosmicSignal,
          marketSnapshot: snapshot,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
      setAiReasoning(json as AICosmicReasoning);
    } catch (err: any) {
      setAiError(err?.message || 'Failed to generate AI cosmic reasoning');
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

  const getSignalStyle = (action: SignalAction) => {
    switch (action) {
      case 'STRONG_BUY':
        return {
          cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300',
          icon: <TrendingUp className="w-4 h-4 shrink-0" />,
        };
      case 'BUY':
        return {
          cls: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400',
          icon: <ArrowUpRight className="w-4 h-4 shrink-0" />,
        };
      case 'STRONG_SELL':
        return {
          cls: 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300',
          icon: <TrendingDown className="w-4 h-4 shrink-0" />,
        };
      case 'SELL':
        return {
          cls: 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400',
          icon: <ArrowDownRight className="w-4 h-4 shrink-0" />,
        };
      default:
        return {
          cls: 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300',
          icon: <Minus className="w-4 h-4 shrink-0" />,
        };
    }
  };

  const sigStyle = getSignalStyle(cosmicSignal.action);

  const visibleAspects = useMemo(() => {
    if (!observatory) return [];
    return observatory.aspects.filter((a) => {
      if (!showGenesis && a.target === 'genesis') return false;
      if (!selectedPlanet) return true;
      return a.planetA === selectedPlanet || a.planetB === selectedPlanet;
    });
  }, [observatory, selectedPlanet, showGenesis]);

  const lastObsSync = useMemo(() => {
    if (!observatory?.timestamp) return '—';
    return new Date(observatory.timestamp).toLocaleTimeString(isFa ? 'fa-IR' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  }, [observatory?.timestamp, isFa]);

  const busy = obsRefreshing || marketRefreshing;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Page Title & Timeframe / Manual Sync Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
            <Orbit className="w-4 h-4 shrink-0" />
            <span>NASA DONKI · NOAA SWPC · JPL Ephemeris</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {c.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            {c.pageSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
            <span>BTC:</span>
            <strong className="text-slate-900 dark:text-slate-50">
              {formatUsd(cosmicSignal.currentPrice, 2)}
            </strong>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] text-xs text-slate-600 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="font-mono tabular-nums">{lastObsSync}</span>
          </div>

          <button
            type="button"
            onClick={() => void handleManualSync()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121824] hover:border-amber-500/60 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            <span>{busy ? dict.nav.refreshing : dict.nav.refreshBtn}</span>
          </button>
        </div>
      </div>

      {obsError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{obsError}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchObservatory(true)}
            className="px-3 py-1 rounded-md bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            {dict.nav.refreshBtn}
          </button>
        </div>
      )}

      {/* Main Cosmic Stage (Confirmed): Live Interactive Zodiac Wheel + Timeframe Signal & AI Reasoning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Zodiac & Planetary Orbital Wheel */}
        <div className="lg:col-span-7">
          {obsLoading && !observatory ? (
            <div className="h-[540px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] flex items-center justify-center text-sm text-slate-500">
              {isFa ? 'در حال محاسبه مدار کواکب و دریافت داده‌های ناسا...' : 'Computing planetary ephemeris & NASA telemetry...'}
            </div>
          ) : (
            <ZodiacWheel
              observatory={observatory}
              selectedPlanet={selectedPlanet}
              onSelectPlanet={setSelectedPlanet}
              showGenesis={showGenesis}
              onToggleGenesis={setShowGenesis}
              language={language}
              theme={theme}
            />
          )}
        </div>

        {/* Right: Timeframe Cosmic Signal + Smart Gemini AI Reasoning */}
        <div className="lg:col-span-5 space-y-5">
          {/* Cosmic Timeframe Signal Card */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-500 shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  {c.signalTitle} ({timeframe})
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold ${sigStyle.cls}`}
              >
                {sigStyle.icon}
                <span>{t.actions[cosmicSignal.action]}</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.confidenceLabel}
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                  {cosmicSignal.confidencePct}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.compositeScoreLabel}
                </div>
                <div
                  className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                    cosmicSignal.compositeScore >= 14
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : cosmicSignal.compositeScore <= -14
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {cosmicSignal.compositeScore > 0
                    ? `+${cosmicSignal.compositeScore}`
                    : cosmicSignal.compositeScore}
                  <span className="text-xs font-normal text-slate-500"> / 100</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 px-1">
              <span>
                {c.cosmicScoreLabel}:{' '}
                <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {cosmicSignal.cosmicScore > 0 ? `+${cosmicSignal.cosmicScore}` : cosmicSignal.cosmicScore}
                </strong>
              </span>
              <span>
                {c.priceScoreLabel}:{' '}
                <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {cosmicSignal.priceActionScore > 0
                    ? `+${cosmicSignal.priceActionScore}`
                    : cosmicSignal.priceActionScore}
                </strong>
              </span>
              <span>
                {c.nasaRiskLabel}:{' '}
                <strong
                  className={
                    cosmicSignal.nasaVolatilityRisk === 'elevated'
                      ? 'text-rose-500'
                      : cosmicSignal.nasaVolatilityRisk === 'moderate'
                      ? 'text-amber-500'
                      : 'text-emerald-500'
                  }
                >
                  {c.riskLevels[cosmicSignal.nasaVolatilityRisk]}
                </strong>
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.entryZone}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {formatUsd(cosmicSignal.entryZoneLow)} – {formatUsd(cosmicSignal.entryZoneHigh)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.stopLoss}</span>
                <span className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                  {formatUsd(cosmicSignal.stopLoss)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.takeProfit1}</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatUsd(cosmicSignal.takeProfit1)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.takeProfit2}</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatUsd(cosmicSignal.takeProfit2)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t.riskReward}</span>
                <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                  1:{cosmicSignal.riskRewardRatio}
                </span>
              </div>
            </div>
          </section>

          {/* Smart AI Astro-Financial & NASA Reasoning */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-amber-500 shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  {c.aiCosmicTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void handleGenerateCosmicAi()}
                disabled={aiLoading || !observatory}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                <span>{aiReasoning ? c.aiCosmicRegenerate : c.aiCosmicGenerate}</span>
              </button>
            </div>

            {aiLoading && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {c.aiCosmicLoading}
              </div>
            )}

            {aiError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            {!aiLoading && !aiReasoning && !aiError && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {c.aiCosmicHint}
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
                    {c.aiPlanetaryHeading}
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc ps-4">
                    {aiReasoning.planetaryDrivers.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="font-semibold text-sky-600 dark:text-sky-400">
                    {c.aiNasaHeading}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {aiReasoning.nasaSpaceWeatherImpact}
                  </p>
                </div>

                <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 space-y-1 text-xs">
                  <div className="font-semibold text-rose-700 dark:text-rose-300">
                    {c.aiRiskHeading}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {aiReasoning.riskAndInvalidation}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                  <span>
                    {c.aiOutlookHeading}: {aiReasoning.timeframeOutlook}
                  </span>
                  <span className="font-mono shrink-0">{aiReasoning.model}</span>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* NASA Live Observatory & NOAA Space-Weather Telemetry Strip */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sun className="w-4 h-4 text-amber-500 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {c.nasaSectionTitle}
            </h2>
          </div>
          {observatory?.nasa && (
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {observatory.nasa.sourceStatus === 'live' ? t.statusLive : t.statusCached}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.nasaKpLabel}</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {observatory ? observatory.nasa.kpIndex.toFixed(2) : '—'}
            </div>
            <div
              className={`text-[11px] font-semibold mt-0.5 ${
                observatory?.nasa.geomagneticStatus === 'storm'
                  ? 'text-rose-500'
                  : observatory?.nasa.geomagneticStatus === 'unsettled'
                  ? 'text-amber-500'
                  : 'text-emerald-500'
              }`}
            >
              {observatory?.nasa.geomagneticStatus === 'storm'
                ? c.nasaStatusStorm
                : observatory?.nasa.geomagneticStatus === 'unsettled'
                ? c.nasaStatusUnsettled
                : c.nasaStatusQuiet}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.nasaWindLabel}</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {observatory ? `${observatory.nasa.solarWindKms} km/s` : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">NOAA DSCOVR</div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.nasaFlaresLabel}</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {observatory ? observatory.nasa.flareCount7d : '—'}
            </div>
            <div className="text-[11px] font-mono text-amber-600 dark:text-amber-400 mt-0.5">
              Peak: {observatory?.nasa.peakFlareClass || '—'}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.nasaCmeLabel}</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {observatory ? observatory.nasa.cmeCount7d : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">NASA DONKI 7d</div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/60 p-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.nasaMoonLabel}</div>
            <div className="text-lg font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400 mt-1 flex items-center gap-1.5">
              <Moon className="w-4 h-4 shrink-0" />
              <span>{observatory ? `${observatory.moonIlluminationPct}%` : '—'}</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
              {observatory ? c.moonPhases[observatory.moonPhaseKey] : '—'}
            </div>
          </div>
        </div>

        {/* NASA DONKI Recent Event Logs */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            {c.nasaRecentEventsTitle}
          </div>
          {observatory && observatory.nasa.recentFlares.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {observatory.nasa.recentFlares.slice(0, 3).map((flr) => (
                <div
                  key={flr.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0B0F17]/50 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      Solar Flare {flr.classType}
                    </div>
                    <div className="font-mono tabular-nums text-[11px] text-slate-500 mt-0.5">
                      {flr.beginTime.slice(0, 16).replace('T', ' ')} · {flr.sourceLocation}
                    </div>
                  </div>
                  <a
                    href={flr.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline shrink-0"
                  >
                    <span>{c.nasaViewReport}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">{c.nasaNoStorms}</p>
          )}
        </div>
      </section>

      {/* Cosmic Signal Factor Breakdown */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            {c.factorsTitle}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17]/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 text-start font-semibold">{t.colIndicator}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colValue}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colBias}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colWeight}</th>
                <th className="py-3 px-4 text-start font-semibold">{t.colInterpretation}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
              {cosmicSignal.factors.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {f.name}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap" dir="ltr">
                    {f.reading}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {f.bias === 'bullish' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>{t.biasBullish}</span>
                      </span>
                    ) : f.bias === 'bearish' ? (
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
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500">{f.weightPct}%</td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 min-w-[240px]">
                    {f.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-Column Tables: Planetary Ephemeris + Active Aspects */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Ephemeris Table */}
        <section className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {c.ephemerisTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {c.ephemerisSubtitle}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17]/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 text-start font-semibold">{c.colPlanet}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{c.colSign}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{c.colLongitude}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{c.colMotion}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {(observatory?.planets ?? []).map((p) => {
                  const isSel = selectedPlanet === p.id;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedPlanet(isSel ? null : p.id)}
                      className={`cursor-pointer transition-colors ${
                        isSel
                          ? 'bg-amber-500/12'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {c.planets[p.id]}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {c.signs[p.sign]}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap" dir="ltr">
                        {p.degreeInSign.toFixed(2)}° ({p.longitude.toFixed(1)}°)
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            p.retrograde ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {p.retrograde ? c.retrogradeTag : c.directTag}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Active Geometric Aspects Table */}
        <section className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {c.aspectsTitle}
            </h2>
            {selectedPlanet && (
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                {c.planets[selectedPlanet]}
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17]/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 text-start font-semibold">{c.colAspectPair}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{c.colAspectType}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{c.colTarget}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{c.colOrb}</th>
                  <th className="py-2.5 px-3 text-start font-semibold">{c.colPolarity}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {visibleAspects.map((asp) => (
                  <tr key={asp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {c.planets[asp.planetA]} ↔ {c.planets[asp.planetB]}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {c.aspects[asp.aspectType]}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {asp.target === 'genesis' ? c.targetGenesis : c.targetTransit}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {asp.orb.toFixed(2)}°
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          asp.polarity === 'harmonic'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : asp.polarity === 'tense'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {asp.polarity === 'harmonic'
                          ? c.polarityHarmonic
                          : asp.polarity === 'tense'
                          ? c.polarityTense
                          : c.polarityNeutral}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
