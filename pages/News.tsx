import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  BrainCircuit,
  Clock,
  ExternalLink,
  Newspaper,
  PlayCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { FINANCIAL_NEWS } from '../data/newsData';
import { AINewsBrief, FinancialNewsItem, LiveNewsResponse } from '../types';

type NewsCategoryFilter = 'all' | FinancialNewsItem['category'];

function toYoutubeEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) return url;
      const v = parsed.searchParams.get('v');
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export const News: React.FC = () => {
  const { language, dict, dir } = useLanguage();
  const n = dict.news;
  const isFa = language === 'fa';

  const [liveItems, setLiveItems] = useState<FinancialNewsItem[]>([]);
  const [sourcesActive, setSourcesActive] = useState<string[]>([]);
  const [lastSync, setLastSync] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  const [category, setCategory] = useState<NewsCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedArticle, setSelectedArticle] = useState<FinancialNewsItem | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [brokenVideos, setBrokenVideos] = useState<Record<string, boolean>>({});

  // On-demand AI full briefing inside modal
  const [aiBriefs, setAiBriefs] = useState<Record<string, AINewsBrief>>({});
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const loadNews = useCallback(async (force = false) => {
    if (force) setIsRefreshing(true);
    try {
      const res = await fetch(`/api/news/live${force ? '?force=1' : ''}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: LiveNewsResponse = await res.json();
      setLiveItems(Array.isArray(json.items) ? json.items : []);
      setSourcesActive(Array.isArray(json.sourcesActive) ? json.sourcesActive : []);
      setLastSync(json.timestamp || new Date().toISOString());
      setFeedError(null);
    } catch (err: any) {
      setFeedError(err?.message || 'Unable to sync live news feeds');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Load once on mount; NO automatic background reload so reading never jumps
  useEffect(() => {
    void loadNews(false);
  }, [loadNews]);

  useEffect(() => {
    if (!selectedArticle) return;
    setAiError(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedArticle(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedArticle]);

  const allItems = useMemo(() => {
    return liveItems.length > 0 ? liveItems : FINANCIAL_NEWS;
  }, [liveItems]);

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      const catMatch = category === 'all' || item.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      const titleFa = item.title.fa.toLowerCase();
      const titleEn = item.title.en.toLowerCase();
      const sumFa = item.summary.fa.toLowerCase();
      const sumEn = item.summary.en.toLowerCase();
      const source = item.source.toLowerCase();
      return (
        titleFa.includes(q) ||
        titleEn.includes(q) ||
        sumFa.includes(q) ||
        sumEn.includes(q) ||
        source.includes(q)
      );
    });
  }, [allItems, category, searchQuery]);

  const handleGenerateAiBrief = async (article: FinancialNewsItem) => {
    const cacheKey = `${article.id}:${language}`;
    if (aiBriefs[cacheKey] || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const compactItem = {
        source: article.source,
        publishedAt: article.publishedAt,
        title: article.title,
        summary: article.summary,
        body: {
          en: article.body.en.slice(0, 6),
          fa: article.body.fa.slice(0, 6),
        },
      };
      const res = await fetch('/api/ai/news-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, item: compactItem }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
      setAiBriefs((prev) => ({ ...prev, [cacheKey]: json as AINewsBrief }));
    } catch (err: any) {
      setAiError(err?.message || 'Failed to generate AI briefing');
    } finally {
      setAiLoading(false);
    }
  };

  const categories: { id: NewsCategoryFilter; label: string }[] = [
    { id: 'all', label: n.allCategories },
    { id: 'macro', label: n.categories.macro },
    { id: 'bitcoin', label: n.categories.bitcoin },
    { id: 'tether', label: n.categories.tether },
    { id: 'regulation', label: n.categories.regulation },
  ];

  const impactColor = (impact: FinancialNewsItem['impact']) => {
    if (impact === 'high') return 'text-rose-600 dark:text-rose-400';
    if (impact === 'medium') return 'text-amber-600 dark:text-amber-400';
    return 'text-slate-500 dark:text-slate-400';
  };

  const formatPublishedDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(isFa ? 'fa-IR' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  };

  const activeBrief = selectedArticle
    ? aiBriefs[`${selectedArticle.id}:${language}`]
    : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header + Manual Refresh Button */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {n.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            {n.pageSubtitle}
          </p>
          {sourcesActive.length > 0 && (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <span>{n.activeSourcesLabel}: </span>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {sourcesActive.join(' · ')}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {lastSync && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] text-xs text-slate-600 dark:text-slate-400">
              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{n.lastSyncLabel}:</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
                {formatPublishedDate(lastSync)}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void loadNews(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-70 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? n.refreshingNews : n.refreshNewsBtn}</span>
          </button>
        </div>
      </div>

      {feedError && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{feedError}</span>
        </div>
      )}

      {/* Category Filter Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                category === cat.id
                  ? 'border-amber-500 bg-amber-500 text-slate-950'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={n.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Loading Skeleton or News Grid */}
      {isLoading && liveItems.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 flex flex-col justify-between"
            >
              <div className="h-36 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
              <div className="space-y-2">
                <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800/60" />
                <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/40" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredNews.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-10 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">{n.emptyTitle}</p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            {n.emptyReset}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredNews.map((item, idx) => {
            const hasImage = Boolean(item.imageUrl) && !brokenImages[item.id];
            return (
              <article
                key={`${item.id}-${idx}`}
                onClick={() => setSelectedArticle(item)}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] overflow-hidden flex flex-col justify-between hover:border-amber-500/50 transition-colors cursor-pointer group"
              >
                <div>
                  {/* 16:9 Media Slot with Resilient Zero-Broken-Image Fallback */}
                  <div className="relative aspect-video w-full bg-slate-100 dark:bg-[#0B0F17] overflow-hidden border-b border-slate-100 dark:border-slate-800">
                    {hasImage ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title[language]}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-4 text-center bg-gradient-to-br from-slate-100 via-slate-50 to-amber-50/40 dark:from-[#0E1524] dark:via-[#0B0F17] dark:to-[#171F30]">
                        <Newspaper className="w-7 h-7 text-amber-500/80" />
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {item.source} · {n.categories[item.category]}
                        </span>
                      </div>
                    )}

                    {item.videoUrl && (
                      <span className="absolute bottom-2 end-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/80 text-white text-[11px] font-medium">
                        <PlayCircle className="w-3.5 h-3.5 text-amber-400" />
                        <span>{n.videoAvailableLabel}</span>
                      </span>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 space-y-2.5">
                    {/* Unboxed Metadata Line */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        {item.source}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{n.categories[item.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatPublishedDate(item.publishedAt)}
                      </span>
                    </div>

                    <h2
                      dir="auto"
                      className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2"
                    >
                      {item.title[language]}
                    </h2>

                    <p
                      dir="auto"
                      className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3"
                    >
                      {item.summary[language]}
                    </p>
                  </div>
                </div>

                <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${impactColor(item.impact)}`}>
                    {n.impacts[item.impact]}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 group-hover:underline">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{n.readArticle}</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Article, Rich Media & AI Briefing Modal */}
      {selectedArticle && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-fade-in"
          onClick={() => setSelectedArticle(null)}
        >
          <div
            className="relative w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121824] p-5 sm:p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    {selectedArticle.source}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{n.categories[selectedArticle.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatPublishedDate(selectedArticle.publishedAt)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {selectedArticle.readMinutes} {n.minRead}
                  </span>
                </div>
                <h2
                  dir="auto"
                  className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50 leading-snug"
                >
                  {selectedArticle.title[language]}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                aria-label={n.closeArticle}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Video Embed or Image Preview */}
            {selectedArticle.videoUrl && !brokenVideos[selectedArticle.id] ? (
              (() => {
                const yt = toYoutubeEmbed(selectedArticle.videoUrl);
                if (yt) {
                  return (
                    <div className="aspect-video w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                      <iframe
                        src={yt}
                        title={selectedArticle.title[language]}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  );
                }
                return (
                  <video
                    src={selectedArticle.videoUrl}
                    controls
                    poster={
                      selectedArticle.imageUrl && !brokenImages[selectedArticle.id]
                        ? selectedArticle.imageUrl
                        : undefined
                    }
                    onError={() =>
                      setBrokenVideos((prev) => ({ ...prev, [selectedArticle.id]: true }))
                    }
                    className="w-full max-h-80 rounded-lg border border-slate-200 dark:border-slate-800 bg-black"
                  />
                );
              })()
            ) : selectedArticle.imageUrl && !brokenImages[selectedArticle.id] ? (
              <div className="aspect-video w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0B0F17]">
                <img
                  src={selectedArticle.imageUrl}
                  alt={selectedArticle.title[language]}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [selectedArticle.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}

            {/* Original Article Paragraphs */}
            <div dir="auto" className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {selectedArticle.body[language].map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* AI Bilingual Full Translation & Macro Impact Briefing Section */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F17]/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  <BrainCircuit className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>{n.aiBriefHeading}</span>
                </div>

                {!activeBrief && (
                  <button
                    type="button"
                    onClick={() => void handleGenerateAiBrief(selectedArticle)}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                    <span>{aiLoading ? n.aiBriefLoading : n.aiBriefBtn}</span>
                  </button>
                )}
              </div>

              {aiError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{aiError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleGenerateAiBrief(selectedArticle)}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3 h-3 ${aiLoading ? 'animate-spin' : ''}`} />
                    <span>{n.aiBriefRetryBtn}</span>
                  </button>
                </div>
              )}

              {activeBrief ? (
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="font-bold text-slate-900 dark:text-slate-50">
                    {activeBrief.headline}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeBrief.summary}
                  </p>
                  <div className="space-y-2 text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeBrief.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1">
                      {n.aiMarketImpactHeading}
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {activeBrief.marketImpact}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 p-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong className="text-amber-700 dark:text-amber-300">{n.keyTakeaway}: </strong>
                  {selectedArticle.keyTakeaway[language]}
                </div>
              )}
            </div>

            {/* Source & Related External Links */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {selectedArticle.sourceUrl && (
                  <a
                    href={selectedArticle.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors"
                  >
                    <span>{n.readSourceBtn}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {selectedArticle.relatedLinks
                  ?.filter((l) => l.url !== selectedArticle.sourceUrl)
                  .map((lnk, idx) => (
                    <a
                      key={idx}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-amber-500/50 transition-colors"
                    >
                      <span>{lnk.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
              </div>

              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                {n.closeArticle}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
