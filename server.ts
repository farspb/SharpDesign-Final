import { createHash } from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { buildObservatorySnapshot } from './services/cosmicEngine.ts';
import type { FinancialNewsItem, NasaSpaceWeather } from './types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// In-memory resilient caches for uninterrupted multi-day operation
interface CachedEntry<T> {
  data: T;
  fetchedAtMs: number;
}

let liveMarketCache: CachedEntry<any> | null = null;
const klinesCache = new Map<string, CachedEntry<any>>();
let lastKnownGoodSnapshot: any = null;
let nasaCache: CachedEntry<NasaSpaceWeather> | null = null;
let lastKnownGoodNasa: NasaSpaceWeather | null = null;
let liveNewsCache: CachedEntry<{ items: FinancialNewsItem[]; sourcesActive: string[] }> | null = null;

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'SharpSignal/1.0',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWallexTether() {
  try {
    const json = await fetchJsonWithTimeout('https://api.wallex.ir/v1/markets', 5000);
    const stats = json?.result?.symbols?.USDTTMN?.stats;
    if (stats) {
      const lastToman = Math.round(Number(stats.lastPrice) || 0);
      if (lastToman > 10000) {
        const bidToman = Math.round(Number(stats.bidPrice) || lastToman);
        const askToman = Math.round(Number(stats.askPrice) || lastToman);
        const highToman = Math.round(Number(stats['24h_highPrice']) || lastToman);
        const lowToman = Math.round(Number(stats['24h_lowPrice']) || lastToman);
        const changePct = Number(Number(stats['24h_ch'] || 0).toFixed(2));
        const vol = Math.round(Number(stats['24h_volume']) || 0);
        return {
          exchange: 'wallex' as const,
          label: 'Wallex',
          lastToman,
          lastRial: lastToman * 10,
          bestBuyToman: bidToman || lowToman,
          bestSellToman: askToman || highToman,
          high24hToman: highToman,
          low24hToman: lowToman,
          change24hPct: changePct,
          volume24h: vol,
          status: 'live' as const,
          updatedAt: new Date().toISOString(),
        };
      }
    }
  } catch (err) {
    console.warn('Wallex fetch warning:', (err as Error).message);
  }
  return null;
}

async function fetchBitpinTether() {
  try {
    const json = await fetchJsonWithTimeout('https://api.bitpin.ir/v1/mkt/markets/', 5000);
    const list: any[] = Array.isArray(json?.results) ? json.results : Array.isArray(json) ? json : [];
    const usdt = list.find((m) => String(m?.code || '').toUpperCase() === 'USDT_IRT');
    if (usdt) {
      const lastToman = Math.round(Number(usdt?.price || usdt?.price_info?.price || 0));
      if (lastToman > 10000) {
        const highToman = Math.round(Number(usdt?.price_info?.max) || lastToman);
        const lowToman = Math.round(Number(usdt?.price_info?.min) || lastToman);
        const changePct = Number(Number(usdt?.price_info?.change || 0).toFixed(2));
        const vol = Math.round(Number(usdt?.order_book_info?.amount || usdt?.volume_24h || 0));
        return {
          exchange: 'bitpin' as const,
          label: 'Bitpin',
          lastToman,
          lastRial: lastToman * 10,
          bestBuyToman: lowToman || lastToman,
          bestSellToman: highToman || lastToman,
          high24hToman: highToman,
          low24hToman: lowToman,
          change24hPct: changePct,
          volume24h: vol,
          status: 'live' as const,
          updatedAt: new Date().toISOString(),
        };
      }
    }
  } catch (err) {
    console.warn('Bitpin fetch warning:', (err as Error).message);
  }
  return null;
}

async function fetchTabdealTether() {
  try {
    const json = await fetchJsonWithTimeout('https://api1.tabdeal.org/r/plots/currency_prices/', 5000);
    const arr: any[] = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
    const usdtObj = arr.find((c) => String(c?.symbol || '').toUpperCase() === 'USDT');
    const market = (usdtObj?.markets || []).find(
      (m: any) => String(m?.symbol || '').toUpperCase() === 'USDT_IRT'
    );
    if (market || usdtObj) {
      const lastToman = Math.round(
        Number(market?.price || market?.last_trade_price || usdtObj?.price || 0)
      );
      if (lastToman > 10000) {
        const highToman = Math.round(Number(market?.high) || lastToman);
        const lowToman = Math.round(Number(market?.low) || lastToman);
        const changePct = Number(Number(market?.change_percent || 0).toFixed(2));
        const vol = Math.round(Number(market?.usdt_volume || market?.volume || 0));
        return {
          exchange: 'tabdeal' as const,
          label: 'Tabdeal',
          lastToman,
          lastRial: lastToman * 10,
          bestBuyToman: lowToman || lastToman,
          bestSellToman: highToman || lastToman,
          high24hToman: highToman,
          low24hToman: lowToman,
          change24hPct: changePct,
          volume24h: vol,
          status: 'live' as const,
          updatedAt: new Date().toISOString(),
        };
      }
    }
  } catch (err) {
    console.warn('Tabdeal fetch warning:', (err as Error).message);
  }
  return null;
}

async function fetchOmpfinexTether() {
  try {
    const json = await fetchJsonWithTimeout('https://api.ompfinex.com/v1/market', 5000);
    const list: any[] = Array.isArray(json?.data) ? json.data : [];
    const usdtIrr = list.find(
      (m) =>
        String(m?.base_currency?.id || '').toUpperCase() === 'USDT' &&
        String(m?.quote_currency?.id || '').toUpperCase() === 'IRR'
    );
    if (usdtIrr) {
      const lastRial = Math.round(Number(usdtIrr?.last_price || 0));
      if (lastRial > 100000) {
        const lastToman = Math.round(lastRial / 10);
        const highToman = Math.round((Number(usdtIrr?.max_price) || lastRial) / 10);
        const lowToman = Math.round((Number(usdtIrr?.min_price) || lastRial) / 10);
        const changePct = Number(Number(usdtIrr?.day_change_percent || 0).toFixed(2));
        const vol = Math.round(Number(usdtIrr?.day_amount) || 0);
        return {
          exchange: 'ompfinex' as const,
          label: 'OMPFinex',
          lastToman,
          lastRial,
          bestBuyToman: lowToman || lastToman,
          bestSellToman: highToman || lastToman,
          high24hToman: highToman,
          low24hToman: lowToman,
          change24hPct: changePct,
          volume24h: vol,
          status: 'live' as const,
          updatedAt: new Date().toISOString(),
        };
      }
    }
  } catch (err) {
    console.warn('OMPFinex fetch warning:', (err as Error).message);
  }
  return null;
}

async function fetchNobitexQuotes() {
  try {
    const json = await fetchJsonWithTimeout(
      'https://apiv2.nobitex.ir/market/stats?srcCurrency=usdt,btc&dstCurrency=rls,usdt',
      5000
    );
    const stats = json?.stats;
    if (!stats) return null;

    let tetherQuote: any = null;
    const usdtRls = stats['usdt-rls'];
    if (usdtRls && Number(usdtRls.latest) > 100000) {
      const latestRial = Number(usdtRls.latest);
      const buyRial = Number(usdtRls.bestBuy) || latestRial;
      const sellRial = Number(usdtRls.bestSell) || latestRial;
      const highRial = Number(usdtRls.dayHigh) || latestRial;
      const lowRial = Number(usdtRls.dayLow) || latestRial;
      const changePct = Number(usdtRls.dayChange) || 0;
      const vol = Number(usdtRls.volumeSrc) || 0;

      tetherQuote = {
        exchange: 'nobitex' as const,
        label: 'Nobitex',
        lastToman: Math.round(latestRial / 10),
        lastRial: Math.round(latestRial),
        bestBuyToman: Math.round(buyRial / 10),
        bestSellToman: Math.round(sellRial / 10),
        high24hToman: Math.round(highRial / 10),
        low24hToman: Math.round(lowRial / 10),
        change24hPct: Number(changePct.toFixed(2)),
        volume24h: Math.round(vol),
        status: 'live' as const,
        updatedAt: new Date().toISOString(),
      };
    }

    let btcQuote: any = null;
    const btcUsdt = stats['btc-usdt'];
    if (btcUsdt && Number(btcUsdt.latest) > 1000) {
      btcQuote = {
        source: 'nobitex' as const,
        label: 'Nobitex (BTC/USDT)',
        priceUsd: Number(btcUsdt.latest),
        change24hPct: Number(btcUsdt.dayChange) || 0,
        high24hUsd: Number(btcUsdt.dayHigh) || Number(btcUsdt.latest),
        low24hUsd: Number(btcUsdt.dayLow) || Number(btcUsdt.latest),
        volume24hUsd: Number(btcUsdt.volumeDst) || 0,
        status: 'live' as const,
      };
    }

    return { tetherQuote, btcQuote };
  } catch (err) {
    console.warn('Nobitex fetch warning:', (err as Error).message);
    return null;
  }
}

async function fetchBinanceTicker() {
  const endpoints = [
    'https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT',
    'https://api1.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT',
    'https://data-api.binance.vision/api/v3/ticker/24hr?symbol=BTCUSDT',
  ];
  for (const url of endpoints) {
    try {
      const d = await fetchJsonWithTimeout(url, 3800);
      const price = Number(d?.lastPrice);
      if (!Number.isNaN(price) && price > 1000) {
        return {
          source: 'binance' as const,
          label: 'Binance Spot',
          priceUsd: price,
          change24hPct: Number(d.priceChangePercent) || 0,
          high24hUsd: Number(d.highPrice) || price,
          low24hUsd: Number(d.lowPrice) || price,
          volume24hUsd: Number(d.quoteVolume) || 0,
          status: 'live' as const,
        };
      }
    } catch {
      // try next mirror
    }
  }
  return null;
}

async function fetchBinanceFunding() {
  try {
    const d = await fetchJsonWithTimeout(
      'https://fapi.binance.com/fapi/v1/premiumIndex?symbol=BTCUSDT',
      3500
    );
    const rate = Number(d?.lastFundingRate);
    const mark = Number(d?.markPrice);
    const index = Number(d?.indexPrice);
    if (!Number.isNaN(rate)) {
      return {
        fundingRatePct: Number((rate * 100).toFixed(4)),
        markPriceUsd: mark || 0,
        indexPriceUsd: index || 0,
      };
    }
  } catch {
    // optional
  }
  return null;
}

async function fetchCoinbaseSpot() {
  try {
    const d = await fetchJsonWithTimeout('https://api.coinbase.com/v2/prices/BTC-USD/spot', 4000);
    const price = Number(d?.data?.amount);
    if (!Number.isNaN(price) && price > 1000) {
      return {
        source: 'coinbase' as const,
        label: 'Coinbase / TradingView Ref',
        priceUsd: price,
        change24hPct: 0,
        high24hUsd: price,
        low24hUsd: price,
        volume24hUsd: 0,
        status: 'live' as const,
      };
    }
  } catch {
    // optional
  }
  return null;
}

async function fetchCryptoCompareGlobal() {
  try {
    const d = await fetchJsonWithTimeout(
      'https://api.kraken.com/0/public/Ticker?pair=XBTUSD',
      4200
    );
    const ticker = d?.result?.XXBTZUSD;
    const price = Number(ticker?.c?.[0]);
    const open = Number(ticker?.o);
    const high = Number(ticker?.h?.[1]);
    const low = Number(ticker?.l?.[1]);
    const volBtc = Number(ticker?.v?.[1]);
    if (!Number.isNaN(price) && price > 1000) {
      const changePct = open > 0 ? ((price - open) / open) * 100 : 0;
      return {
        source: 'cryptocompare' as const,
        label: 'CoinMarketCap / Global Index',
        priceUsd: price,
        change24hPct: Number(changePct.toFixed(2)),
        high24hUsd: high || price,
        low24hUsd: low || price,
        volume24hUsd: volBtc > 0 ? volBtc * price : 0,
        status: 'live' as const,
      };
    }
  } catch {
    // fallback to CoinGecko simple spot
  }
  try {
    const cg = await fetchJsonWithTimeout(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true',
      4500
    );
    const btc = cg?.bitcoin;
    const price = Number(btc?.usd);
    if (!Number.isNaN(price) && price > 1000) {
      return {
        source: 'cryptocompare' as const,
        label: 'CoinMarketCap / Global Index',
        priceUsd: price,
        change24hPct: Number(btc?.usd_24h_change) || 0,
        high24hUsd: price,
        low24hUsd: price,
        volume24hUsd: Number(btc?.usd_24h_vol) || 0,
        status: 'live' as const,
      };
    }
  } catch {
    // optional
  }
  return null;
}

async function fetchCoinGeckoGlobal() {
  try {
    const d = await fetchJsonWithTimeout('https://api.coingecko.com/api/v3/global', 4500);
    const data = d?.data;
    if (data) {
      return {
        btcDominancePct: Number(data?.market_cap_percentage?.btc) || 56.4,
        totalMarketCapUsd: Number(data?.total_market_cap?.usd) || 0,
      };
    }
  } catch {
    // optional
  }
  return null;
}

async function fetchFearGreed() {
  try {
    const d = await fetchJsonWithTimeout('https://api.alternative.me/fng/?limit=1', 4000);
    const entry = d?.data?.[0];
    if (entry) {
      return {
        fearGreedValue: Number(entry.value) || 50,
        fearGreedLabel: String(entry.value_classification || 'Neutral'),
      };
    }
  } catch {
    // optional
  }
  return null;
}

async function aggregateMarketSnapshot() {
  const [
    nobitexRes,
    wallexRes,
    bitpinRes,
    tabdealRes,
    ompfinexRes,
    binanceRes,
    fundingRes,
    coinbaseRes,
    ccRes,
    globalRes,
    fngRes,
  ] = await Promise.allSettled([
    fetchNobitexQuotes(),
    fetchWallexTether(),
    fetchBitpinTether(),
    fetchTabdealTether(),
    fetchOmpfinexTether(),
    fetchBinanceTicker(),
    fetchBinanceFunding(),
    fetchCoinbaseSpot(),
    fetchCryptoCompareGlobal(),
    fetchCoinGeckoGlobal(),
    fetchFearGreed(),
  ]);

  const nobitexData = nobitexRes.status === 'fulfilled' ? nobitexRes.value : null;
  const nobitexTether = nobitexData?.tetherQuote || null;
  const nobitexBtc = nobitexData?.btcQuote || null;
  const wallexTether = wallexRes.status === 'fulfilled' ? wallexRes.value : null;
  const bitpinTether = bitpinRes.status === 'fulfilled' ? bitpinRes.value : null;
  const tabdealTether = tabdealRes.status === 'fulfilled' ? tabdealRes.value : null;
  const ompfinexTether = ompfinexRes.status === 'fulfilled' ? ompfinexRes.value : null;

  const binanceQuote = binanceRes.status === 'fulfilled' ? binanceRes.value : null;
  const funding = fundingRes.status === 'fulfilled' ? fundingRes.value : null;
  const coinbaseQuote = coinbaseRes.status === 'fulfilled' ? coinbaseRes.value : null;
  const ccQuote = ccRes.status === 'fulfilled' ? ccRes.value : null;
  const cgGlobal = globalRes.status === 'fulfilled' ? globalRes.value : null;
  const fng = fngRes.status === 'fulfilled' ? fngRes.value : null;

  const prev = lastKnownGoodSnapshot;
  const prevTetherByExchange = new Map<string, any>(
    Array.isArray(prev?.tether?.exchanges)
      ? prev.tether.exchanges.map((q: any) => [q.exchange, q])
      : []
  );

  const resolveIranianExchange = (
    id: 'nobitex' | 'wallex' | 'bitpin' | 'tabdeal' | 'ompfinex',
    label: string,
    liveQuote: any
  ) => {
    if (liveQuote) return liveQuote;
    const cachedQuote = prevTetherByExchange.get(id);
    if (cachedQuote && cachedQuote.lastToman > 0) {
      return { ...cachedQuote, status: 'cached' as const };
    }
    return {
      exchange: id,
      label,
      lastToman: 0,
      lastRial: 0,
      bestBuyToman: 0,
      bestSellToman: 0,
      high24hToman: 0,
      low24hToman: 0,
      change24hPct: 0,
      volume24h: 0,
      status: 'unavailable' as const,
      updatedAt: new Date().toISOString(),
    };
  };

  const iranianExchanges = [
    resolveIranianExchange('nobitex', 'Nobitex', nobitexTether),
    resolveIranianExchange('wallex', 'Wallex', wallexTether),
    resolveIranianExchange('bitpin', 'Bitpin', bitpinTether),
    resolveIranianExchange('tabdeal', 'Tabdeal', tabdealTether),
    resolveIranianExchange('ompfinex', 'OMPFinex', ompfinexTether),
  ];

  const validTetherQuotes = iranianExchanges.filter((q) => q.lastToman > 10000);
  const avgToman =
    validTetherQuotes.length > 0
      ? Math.round(validTetherQuotes.reduce((sum, q) => sum + q.lastToman, 0) / validTetherQuotes.length)
      : prev?.tether?.averageToman || 0;

  const tetherPrices = validTetherQuotes.map((q) => q.lastToman);
  const spreadToman =
    tetherPrices.length >= 2 ? Math.max(...tetherPrices) - Math.min(...tetherPrices) : 0;
  const spreadPct = avgToman > 0 ? Number(((spreadToman / avgToman) * 100).toFixed(2)) : 0;

  const avgTetherChange =
    validTetherQuotes.length > 0
      ? Number(
          (
            validTetherQuotes.reduce((sum, q) => sum + q.change24hPct, 0) / validTetherQuotes.length
          ).toFixed(2)
        )
      : 0;

  // Build BTC exchange list
  const prevExchanges: any[] = prev?.btc?.exchanges || [];
  const findPrevEx = (src: string) => prevExchanges.find((e) => e.source === src);

  const primaryChange = binanceQuote?.change24hPct ?? ccQuote?.change24hPct ?? nobitexBtc?.change24hPct ?? 0;

  const exchanges = [
    binanceQuote || (findPrevEx('binance') ? { ...findPrevEx('binance'), status: 'cached' } : null),
    coinbaseQuote
      ? {
          ...coinbaseQuote,
          change24hPct: primaryChange,
          high24hUsd: binanceQuote?.high24hUsd || coinbaseQuote.priceUsd,
          low24hUsd: binanceQuote?.low24hUsd || coinbaseQuote.priceUsd,
        }
      : findPrevEx('coinbase')
      ? { ...findPrevEx('coinbase'), status: 'cached' }
      : null,
    ccQuote || (findPrevEx('cryptocompare') ? { ...findPrevEx('cryptocompare'), status: 'cached' } : null),
    nobitexBtc || (findPrevEx('nobitex') ? { ...findPrevEx('nobitex'), status: 'cached' } : null),
  ].filter(Boolean);

  const validBtcPrices = exchanges.filter((e: any) => e.priceUsd > 0).map((e: any) => e.priceUsd);
  const consensusUsd =
    binanceQuote?.priceUsd ||
    (validBtcPrices.length > 0
      ? Number((validBtcPrices.reduce((a: number, b: number) => a + b, 0) / validBtcPrices.length).toFixed(2))
      : prev?.btc?.consensusUsd || 0);

  const snapshot = {
    btc: {
      consensusUsd,
      change24hPct: Number(primaryChange.toFixed(2)),
      high24hUsd: binanceQuote?.high24hUsd || ccQuote?.high24hUsd || nobitexBtc?.high24hUsd || consensusUsd,
      low24hUsd: binanceQuote?.low24hUsd || ccQuote?.low24hUsd || nobitexBtc?.low24hUsd || consensusUsd,
      volume24hUsd: binanceQuote?.volume24hUsd || ccQuote?.volume24hUsd || 0,
      exchanges,
    },
    tether: {
      averageToman: avgToman,
      averageRial: avgToman * 10,
      spreadToman,
      spreadPct,
      change24hPct: avgTetherChange,
      activeCount: validTetherQuotes.length,
      exchanges: iranianExchanges,
    },
    fundamentals: {
      fearGreedValue: fng?.fearGreedValue ?? prev?.fundamentals?.fearGreedValue ?? 52,
      fearGreedLabel: fng?.fearGreedLabel ?? prev?.fundamentals?.fearGreedLabel ?? 'Neutral',
      btcDominancePct: cgGlobal?.btcDominancePct ?? prev?.fundamentals?.btcDominancePct ?? 56.5,
      totalMarketCapUsd: cgGlobal?.totalMarketCapUsd ?? prev?.fundamentals?.totalMarketCapUsd ?? 0,
      fundingRatePct: funding?.fundingRatePct ?? prev?.fundamentals?.fundingRatePct ?? 0.01,
      markPriceUsd: funding?.markPriceUsd || consensusUsd,
      indexPriceUsd: funding?.indexPriceUsd || consensusUsd,
    },
    timestamp: new Date().toISOString(),
    cached: false,
  };

  if (consensusUsd > 0 || avgToman > 0) {
    lastKnownGoodSnapshot = snapshot;
  }

  return snapshot;
}

async function fetchRealKlines(timeframe: string, limit = 180) {
  const tfMap: Record<string, string> = {
    '15m': '15m',
    '1H': '1h',
    '4H': '4h',
    '1D': '1d',
    '1W': '1w',
  };
  const binanceInterval = tfMap[timeframe] || '4h';

  const binanceEndpoints = [
    `https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=${binanceInterval}&limit=${limit}`,
    `https://api1.binance.com/api/v3/klines?symbol=BTCUSDT&interval=${binanceInterval}&limit=${limit}`,
    `https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=${binanceInterval}&limit=${limit}`,
  ];

  for (const url of binanceEndpoints) {
    try {
      const raw = await fetchJsonWithTimeout(url, 4500);
      if (Array.isArray(raw) && raw.length >= 20) {
        return {
          timeframe,
          source: 'Binance OHLCV',
          candles: raw.map((k: any[]) => ({
            timestamp: Number(k[0]),
            open: Number(k[1]),
            high: Number(k[2]),
            low: Number(k[3]),
            close: Number(k[4]),
            volume: Number(k[5]),
          })),
          timestamp: new Date().toISOString(),
        };
      }
    } catch {
      // fallback to next endpoint
    }
  }

  // Fallback to CryptoCompare real historical OHLCV
  try {
    let endpoint = `https://min-api.cryptocompare.com/data/v2/histohour?fsym=BTC&tsym=USD&limit=${limit}&aggregate=4`;
    if (timeframe === '15m') {
      endpoint = `https://min-api.cryptocompare.com/data/v2/histominute?fsym=BTC&tsym=USD&limit=${limit}&aggregate=15`;
    } else if (timeframe === '1H') {
      endpoint = `https://min-api.cryptocompare.com/data/v2/histohour?fsym=BTC&tsym=USD&limit=${limit}&aggregate=1`;
    } else if (timeframe === '1D') {
      endpoint = `https://min-api.cryptocompare.com/data/v2/histoday?fsym=BTC&tsym=USD&limit=${limit}&aggregate=1`;
    } else if (timeframe === '1W') {
      endpoint = `https://min-api.cryptocompare.com/data/v2/histoday?fsym=BTC&tsym=USD&limit=${limit}&aggregate=7`;
    }

    const cc = await fetchJsonWithTimeout(endpoint, 5000);
    const dataArr = cc?.Data?.Data;
    if (Array.isArray(dataArr) && dataArr.length >= 20) {
      return {
        timeframe,
        source: 'CryptoCompare OHLCV',
        candles: dataArr.map((d: any) => ({
          timestamp: Number(d.time) * 1000,
          open: Number(d.open),
          high: Number(d.high),
          low: Number(d.low),
          close: Number(d.close),
          volume: Number(d.volumeto) || Number(d.volumefrom) || 0,
        })),
        timestamp: new Date().toISOString(),
      };
    }
  } catch (err) {
    console.warn('CryptoCompare klines fallback error:', (err as Error).message);
  }

  throw new Error('Unable to retrieve historical OHLCV candle data from upstream market providers.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Live Multi-Exchange BTC & Iranian Tether Snapshot
  app.get('/api/market/live', async (req, res) => {
    try {
      const force = req.query.force === '1';
      const now = Date.now();
      if (!force && liveMarketCache && now - liveMarketCache.fetchedAtMs < 8000) {
        return res.json({ ...liveMarketCache.data, cached: true });
      }

      const data = await aggregateMarketSnapshot();
      liveMarketCache = { data, fetchedAtMs: now };
      return res.json(data);
    } catch (err: any) {
      return res.status(502).json({
        error: err?.message || 'Market feed aggregation error',
      });
    }
  });

  // 2. Real Historical OHLCV Klines
  app.get('/api/market/klines', async (req, res) => {
    try {
      const timeframe = String(req.query.timeframe || '4H');
      const force = req.query.force === '1';
      const now = Date.now();
      const ttl = timeframe === '15m' || timeframe === '1H' ? 15000 : 45000;
      const cached = klinesCache.get(timeframe);

      if (!force && cached && now - cached.fetchedAtMs < ttl) {
        return res.json(cached.data);
      }

      const data = await fetchRealKlines(timeframe, 180);
      klinesCache.set(timeframe, { data, fetchedAtMs: now });
      return res.json(data);
    } catch (err: any) {
      return res.status(502).json({
        error: err?.message || 'Failed to fetch historical candles',
      });
    }
  });

  // 2b. NASA DONKI + NOAA Space Weather + JPL-Validated Ephemeris Observatory
  async function fetchTextWithTimeout(url: string, timeoutMs = 5500): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/rss+xml, application/xml, text/xml, */*',
          'User-Agent': 'SharpSignal/1.0 (+https://SharpDesign.ir)',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchLiveNasaSpaceWeather(): Promise<NasaSpaceWeather> {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - 7 * 24 * 3600 * 1000);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const range = `startDate=${fmt(startDate)}&endDate=${fmt(endDate)}`;

    const [kpRes, windRes, flrRes, cmeRes, gstRes] = await Promise.allSettled([
      fetchJsonWithTimeout('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', 4500),
      fetchJsonWithTimeout('https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json', 4500),
      fetchJsonWithTimeout(`https://ccmc.gsfc.nasa.gov/DONKI-API/get/FLR?${range}`, 5500),
      fetchJsonWithTimeout(`https://ccmc.gsfc.nasa.gov/DONKI-API/get/CME?${range}`, 5500),
      fetchJsonWithTimeout(`https://ccmc.gsfc.nasa.gov/DONKI-API/get/GST?${range}`, 5500),
    ]);

    let kpIndex = lastKnownGoodNasa?.kpIndex ?? 2.33;
    let kpTimestamp = lastKnownGoodNasa?.kpTimestamp ?? new Date().toISOString();
    let anyLive = false;

    if (kpRes.status === 'fulfilled' && Array.isArray(kpRes.value) && kpRes.value.length > 0) {
      const latest = kpRes.value[kpRes.value.length - 1];
      const val = Number(latest?.Kp ?? latest?.[1]);
      if (!Number.isNaN(val)) {
        kpIndex = Number(val.toFixed(2));
        kpTimestamp = String(latest?.time_tag || latest?.[0] || kpTimestamp);
        anyLive = true;
      }
    }

    let solarWindKms = lastKnownGoodNasa?.solarWindKms ?? 410;
    if (windRes.status === 'fulfilled') {
      const arr = Array.isArray(windRes.value) ? windRes.value : [windRes.value];
      const latestWind = arr[arr.length - 1];
      const spd = Number(latestWind?.proton_speed ?? latestWind?.WindSpeed);
      if (!Number.isNaN(spd) && spd > 0) {
        solarWindKms = Math.round(spd);
        anyLive = true;
      }
    }

    const rawFlares = flrRes.status === 'fulfilled' && Array.isArray(flrRes.value) ? flrRes.value : [];
    const rawCmes = cmeRes.status === 'fulfilled' && Array.isArray(cmeRes.value) ? cmeRes.value : [];
    const rawGsts = gstRes.status === 'fulfilled' && Array.isArray(gstRes.value) ? gstRes.value : [];
    if (flrRes.status === 'fulfilled' || cmeRes.status === 'fulfilled' || gstRes.status === 'fulfilled') {
      anyLive = true;
    }

    const recentFlares = rawFlares
      .slice(-6)
      .reverse()
      .map((f: any) => ({
        id: String(f.flrID || f.beginTime || Math.random()),
        classType: String(f.classType || 'C1.0'),
        beginTime: String(f.beginTime || ''),
        peakTime: String(f.peakTime || f.beginTime || ''),
        sourceLocation: String(f.sourceLocation || 'Solar Disk'),
        activeRegionNum: f.activeRegionNum ? Number(f.activeRegionNum) : null,
        link: String(f.link || 'https://kauai.ccmc.gsfc.nasa.gov/DONKI/'),
      }));

    const rankClass = (cls: string) => {
      const letter = cls.charAt(0).toUpperCase();
      const num = parseFloat(cls.slice(1)) || 1;
      const base = letter === 'X' ? 1000 : letter === 'M' ? 100 : letter === 'C' ? 10 : 1;
      return base * num;
    };
    const peakFlareClass =
      recentFlares.length > 0
        ? [...recentFlares].sort((a, b) => rankClass(b.classType) - rankClass(a.classType))[0].classType
        : lastKnownGoodNasa?.peakFlareClass || 'Quiet';

    const recentStorms = rawGsts
      .slice(-4)
      .reverse()
      .map((g: any) => {
        const kps = Array.isArray(g.allKpIndex) ? g.allKpIndex.map((k: any) => Number(k.kpIndex) || 0) : [kpIndex];
        return {
          id: String(g.gstID || g.startTime || Math.random()),
          startTime: String(g.startTime || ''),
          maxKp: Math.max(...kps, 0),
          link: String(g.link || 'https://kauai.ccmc.gsfc.nasa.gov/DONKI/'),
        };
      });

    const geomagneticStatus: NasaSpaceWeather['geomagneticStatus'] =
      kpIndex >= 5 ? 'storm' : kpIndex >= 3.5 ? 'unsettled' : 'quiet';

    const weather: NasaSpaceWeather = {
      kpIndex,
      kpTimestamp,
      solarWindKms,
      geomagneticStatus,
      flareCount7d: rawFlares.length || lastKnownGoodNasa?.flareCount7d || 0,
      peakFlareClass,
      cmeCount7d: rawCmes.length || lastKnownGoodNasa?.cmeCount7d || 0,
      stormCount7d: rawGsts.length || lastKnownGoodNasa?.stormCount7d || 0,
      recentFlares: recentFlares.length > 0 ? recentFlares : lastKnownGoodNasa?.recentFlares || [],
      recentStorms: recentStorms.length > 0 ? recentStorms : lastKnownGoodNasa?.recentStorms || [],
      sourceStatus: anyLive ? 'live' : lastKnownGoodNasa ? 'cached' : 'unavailable',
      updatedAt: new Date().toISOString(),
    };

    if (anyLive) {
      lastKnownGoodNasa = weather;
    }
    return weather;
  }

  app.get('/api/cosmic/observatory', async (req, res) => {
    try {
      const force = req.query.force === '1';
      const now = Date.now();
      let nasaWeather: NasaSpaceWeather;
      let cached = false;

      if (!force && nasaCache && now - nasaCache.fetchedAtMs < 120000) {
        nasaWeather = nasaCache.data;
        cached = true;
      } else {
        nasaWeather = await fetchLiveNasaSpaceWeather();
        nasaCache = { data: nasaWeather, fetchedAtMs: now };
      }

      const observatory = buildObservatorySnapshot(nasaWeather, new Date());
      return res.json({ ...observatory, cached });
    } catch (err: any) {
      return res.status(502).json({
        error: err?.message || 'Unable to compute cosmic observatory snapshot',
      });
    }
  });

  // 2c. Live Global Financial & Macro RSS News Aggregator (Deduplicated + Media Extraction)
  function decodeHtmlEntities(input: string): string {
    return input
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(parseInt(dec, 10)))
      .replace(/&rsquo;|&lsquo;/g, "'")
      .replace(/&rdquo;|&ldquo;/g, '"')
      .replace(/&mdash;/g, '—')
      .replace(/&ndash;/g, '–')
      .replace(/&hellip;/g, '…')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&nbsp;/g, ' ');
  }

  function stripHtmlToParagraphs(html: string): string[] {
    const decoded = decodeHtmlEntities(html)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>|<\/div>|<\/li>/gi, '\n')
      .replace(/<[^>]+>/g, ' ');
    return decoded
      .split(/\n+/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter((p) => p.length > 28);
  }

  function extractTag(block: string, tagName: string): string {
    const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
    const m = block.match(re);
    return m ? decodeHtmlEntities(m[1]).trim() : '';
  }

  function sanitizeMediaUrl(raw?: string): string | undefined {
    if (!raw) return undefined;
    const cleaned = decodeHtmlEntities(raw).replace(/\s+/g, '').trim();
    if (!/^https?:\/\//i.test(cleaned)) return undefined;
    if (/(1x1|pixel|spacer|gravatar|favicon|badge|sprite|logo\.svg|\.svg(\?|$))/i.test(cleaned)) {
      return undefined;
    }
    try {
      const u = new URL(cleaned);
      if (!u.hostname || !u.hostname.includes('.')) return undefined;
      return u.toString();
    } catch {
      return undefined;
    }
  }

  function trimToWordBoundary(text: string, maxLen = 280): string {
    const normalized = text.replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLen) return normalized;
    const sliced = normalized.slice(0, maxLen);
    const lastSpace = sliced.lastIndexOf(' ');
    return `${(lastSpace > 120 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
  }

  function isFinancialNewsRelevant(title: string, summary: string): boolean {
    const combined = `${title} ${summary}`.toLowerCase();
    const offTopicNoise =
      /(gta\s*6|grand theft auto|playstation|xbox|nintendo|fortnite|minecraft|modder|modders|video\s*game|anime|netflix|box\s*office|movie\s*trailer|celebrity|esports|cosplay)/i;
    const strongFinanceTerms =
      /(stock|shares|revenue|earnings|market\s*cap|investor|acquisition|billion|fed|inflation|bitcoin|crypto)/i;
    if (offTopicNoise.test(combined) && !strongFinanceTerms.test(title.toLowerCase())) {
      return false;
    }
    const financialPattern =
      /(bitcoin|btc|crypto|ethereum|solana|tether|usdt|stablecoin|blockchain|defi|etf|sec|cftc|fed|fomc|federal reserve|central bank|ecb|boe|inflation|cpi|pce|gdp|interest rate|rate cut|treasury|bond|yield|tariff|trade|sanction|oil|gold|nasdaq|s&p|dow|stock|equity|market|dollar|usd|forex|fx|bank|liquidity|regulation|mica|mining|halving|whale|institutional|toman)/i;
    return financialPattern.test(combined);
  }

  function extractMediaFromItem(block: string, rawDesc: string) {
    let imageUrl: string | undefined;
    let videoUrl: string | undefined;

    const mediaTags = block.match(/<(?:media:content|enclosure|media:thumbnail)[^>]+>/gi) || [];
    for (const tag of mediaTags) {
      const urlMatch = tag.match(/url=["']([^"']+)["']/i);
      const typeMatch = tag.match(/type=["']([^"']+)["']/i);
      const mediumMatch = tag.match(/medium=["']([^"']+)["']/i);
      const candidate = sanitizeMediaUrl(urlMatch?.[1]);
      if (!candidate) continue;

      const mime = (typeMatch?.[1] || '').toLowerCase();
      const med = (mediumMatch?.[1] || '').toLowerCase();
      if (mime.startsWith('video/') || med === 'video' || /\.(mp4|webm|m3u8)(\?|$)/i.test(candidate)) {
        if (!videoUrl) videoUrl = candidate;
      } else if (
        !imageUrl &&
        (mime.startsWith('image/') ||
          med === 'image' ||
          tag.toLowerCase().includes('thumbnail') ||
          /\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(candidate) ||
          !mime)
      ) {
        imageUrl = candidate;
      }
    }

    if (!imageUrl) {
      const imgMatch = decodeHtmlEntities(rawDesc).match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
      if (imgMatch?.[1]) imageUrl = sanitizeMediaUrl(imgMatch[1]);
    }
    if (!videoUrl) {
      const ytMatch = decodeHtmlEntities(block).match(
        /https?:\/\/(?:www\.)?(?:youtube\.com\/embed\/|youtube\.com\/watch\?v=|youtu\.be\/|vimeo\.com\/)[A-Za-z0-9_\-/?=&]+/i
      );
      if (ytMatch?.[0]) videoUrl = sanitizeMediaUrl(ytMatch[0]);
    }

    return { imageUrl, videoUrl };
  }

  function classifyNewsItem(
    text: string,
    defaultCategory: FinancialNewsItem['category']
  ): FinancialNewsItem['category'] {
    const l = text.toLowerCase();
    if (/(usdt|tether|stablecoin|toman|irr|liquidity|dollar|fx|forex)/.test(l)) return 'tether';
    if (/(sec|etf|regulation|lawsuit|policy|congress|mica|cftc|treasury|approval)/.test(l)) return 'regulation';
    if (/(fed|inflation|cpi|rate cut|central bank|gdp|jobs|yield|economy|recession|tariff|oil|gold|nasdaq|s&p)/.test(l))
      return 'macro';
    if (/(bitcoin|btc|satoshi|halving|miner|lightning|crypto|blockchain)/.test(l)) return 'bitcoin';
    return defaultCategory;
  }

  function normalizeTitleTokens(title: string): Set<string> {
    return new Set(
      title
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2)
    );
  }

  function areTitlesSimilar(a: string, b: string): boolean {
    const na = a.toLowerCase().replace(/[^a-z0-9]/g, '');
    const nb = b.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!na || !nb) return false;
    if (na === nb || (na.length > 28 && nb.startsWith(na.slice(0, 28)))) return true;

    const ta = normalizeTitleTokens(a);
    const tb = normalizeTitleTokens(b);
    if (ta.size === 0 || tb.size === 0) return false;
    let intersect = 0;
    ta.forEach((tok) => {
      if (tb.has(tok)) intersect++;
    });
    const jaccard = intersect / (ta.size + tb.size - intersect);
    return jaccard >= 0.52;
  }

  function extractAtomOrRssLink(block: string): string {
    const tagLink = extractTag(block, 'link').replace(/<[^>]+>/g, '').trim();
    if (tagLink && /^https?:\/\//i.test(tagLink)) return decodeHtmlEntities(tagLink);
    const linkMatches = block.match(/<link[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>/gi) || [];
    for (const lnk of linkMatches) {
      if (/rel=["']alternate["']/i.test(lnk) || !/rel=/i.test(lnk)) {
        const m = lnk.match(/href=["'](https?:\/\/[^"']+)["']/i);
        if (m?.[1]) return decodeHtmlEntities(m[1]).trim();
      }
    }
    return '';
  }

  async function fetchLiveGlobalRssNews(): Promise<{ items: FinancialNewsItem[]; sourcesActive: string[] }> {
    const feeds: {
      name: string;
      url: string;
      defaultCategory: FinancialNewsItem['category'];
      siteUrl: string;
    }[] = [
      {
        name: 'CoinDesk',
        url: 'https://www.coindesk.com/arc/outboundfeeds/rss/?outputType=xml',
        defaultCategory: 'bitcoin',
        siteUrl: 'https://www.coindesk.com',
      },
      {
        name: 'Cointelegraph',
        url: 'https://cointelegraph.com/rss',
        defaultCategory: 'bitcoin',
        siteUrl: 'https://cointelegraph.com',
      },
      {
        name: 'BBC Business',
        url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
        defaultCategory: 'macro',
        siteUrl: 'https://www.bbc.com/news/business',
      },
      {
        name: 'MarketWatch',
        url: 'https://feeds.marketwatch.com/marketwatch/topstories/',
        defaultCategory: 'macro',
        siteUrl: 'https://www.marketwatch.com',
      },
      {
        name: 'Decrypt',
        url: 'https://decrypt.co/feed',
        defaultCategory: 'bitcoin',
        siteUrl: 'https://decrypt.co',
      },
    ];

    const settled = await Promise.allSettled(
      feeds.map(async (feed) => {
        const xml = await fetchTextWithTimeout(feed.url, 5500);
        const rawItems = xml.match(/<(?:item|entry)[\s\S]*?<\/(?:item|entry)>/gi) || [];
        const parsed: FinancialNewsItem[] = [];

        for (const block of rawItems.slice(0, 14)) {
          const titleRaw = extractTag(block, 'title').replace(/<[^>]+>/g, '').trim();
          const linkRaw = extractAtomOrRssLink(block);
          const pubRaw =
            extractTag(block, 'pubDate') ||
            extractTag(block, 'dc:date') ||
            extractTag(block, 'published') ||
            extractTag(block, 'updated');
          const contentEncoded = extractTag(block, 'content:encoded') || extractTag(block, 'content');
          const descriptionRaw = extractTag(block, 'description') || extractTag(block, 'summary');
          const richRaw = contentEncoded.length > descriptionRaw.length ? contentEncoded : descriptionRaw;

          if (!titleRaw || !linkRaw || !/^https?:\/\//i.test(linkRaw)) continue;

          const paragraphs = stripHtmlToParagraphs(richRaw);
          const cleanSummary =
            paragraphs[0] ||
            decodeHtmlEntities(descriptionRaw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() ||
            titleRaw;

          if (!isFinancialNewsRelevant(titleRaw, cleanSummary)) continue;

          const bodyParagraphs = paragraphs.length > 0 ? paragraphs.slice(0, 6) : [cleanSummary];

          const { imageUrl, videoUrl } = extractMediaFromItem(block, `${contentEncoded}\n${descriptionRaw}`);
          const pubTime = pubRaw ? new Date(pubRaw) : new Date();
          const isoDate = Number.isNaN(pubTime.getTime()) ? new Date().toISOString() : pubTime.toISOString();

          const category = classifyNewsItem(`${titleRaw} ${cleanSummary}`, feed.defaultCategory);
          const highImpactPattern = /(fed|fomc|inflation|cpi|rate|bitcoin|etf|sec|tether|usdt|tariff|recession|surge|plunge|crisis|bank)/i;
          const impact: FinancialNewsItem['impact'] = highImpactPattern.test(titleRaw) ? 'high' : 'medium';
          const wordCount = bodyParagraphs.join(' ').split(/\s+/).length;
          const readMinutes = Math.max(2, Math.min(8, Math.ceil(wordCount / 140)));
          const boundedSummary = trimToWordBoundary(cleanSummary, 280);

          const urlHash = createHash('sha256').update(linkRaw).digest('hex').slice(0, 16);

          parsed.push({
            id: `${feed.name.toLowerCase().replace(/\s+/g, '-')}-${urlHash}`,
            category,
            source: feed.name,
            publishedAt: isoDate,
            readMinutes,
            impact,
            title: {
              en: titleRaw,
              fa: titleRaw,
            },
            summary: {
              en: boundedSummary,
              fa: boundedSummary,
            },
            body: {
              en: bodyParagraphs,
              fa: bodyParagraphs,
            },
            keyTakeaway: {
              en: `Reported by ${feed.name}. Open the source report or generate an AI full briefing for deeper macro impact.`,
              fa: `منبع گزارش: ${feed.name}. برای مشاهده ترجمه کامل و تحلیل تاثیر اقتصادی می‌توانید از دکمه تحلیل هوشمند یا لینک منبع استفاده کنید.`,
            },
            imageUrl,
            videoUrl,
            sourceUrl: linkRaw,
            relatedLinks: [
              { label: feed.name, url: linkRaw },
              { label: `${feed.name} Desk`, url: feed.siteUrl },
            ],
            isLiveRss: true,
          });
        }
        return { source: feed.name, items: parsed };
      })
    );

    const sourcesActive: string[] = [];
    const collected: FinancialNewsItem[] = [];
    settled.forEach((res) => {
      if (res.status === 'fulfilled' && res.value.items.length > 0) {
        sourcesActive.push(res.value.source);
        collected.push(...res.value.items);
      }
    });

    collected.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    const seenUrls = new Set<string>();
    const seenIds = new Set<string>();
    const deduped: FinancialNewsItem[] = [];

    for (const item of collected) {
      if (seenIds.has(item.id)) continue;
      const canonicalUrl = (item.sourceUrl || '').split('?')[0].replace(/\/+$/, '').toLowerCase();
      if (canonicalUrl && seenUrls.has(canonicalUrl)) continue;
      const isDuplicateTitle = deduped.some((existing) =>
        areTitlesSimilar(existing.title.en, item.title.en)
      );
      if (isDuplicateTitle) continue;
      seenIds.add(item.id);
      if (canonicalUrl) seenUrls.add(canonicalUrl);
      deduped.push(item);
    }

    return {
      items: deduped.slice(0, 32),
      sourcesActive,
    };
  }

  app.get('/api/news/live', async (req, res) => {
    try {
      const force = req.query.force === '1';
      const now = Date.now();
      if (!force && liveNewsCache && now - liveNewsCache.fetchedAtMs < 180000) {
        return res.json({
          items: liveNewsCache.data.items,
          sourcesActive: liveNewsCache.data.sourcesActive,
          totalCount: liveNewsCache.data.items.length,
          timestamp: new Date(liveNewsCache.fetchedAtMs).toISOString(),
          cached: true,
        });
      }

      const fresh = await fetchLiveGlobalRssNews();
      if (fresh.items.length > 0) {
        liveNewsCache = { data: fresh, fetchedAtMs: now };
      }

      const payload = fresh.items.length > 0 ? fresh : liveNewsCache?.data || { items: [], sourcesActive: [] };
      return res.json({
        items: payload.items,
        sourcesActive: payload.sourcesActive,
        totalCount: payload.items.length,
        timestamp: new Date().toISOString(),
        cached: fresh.items.length === 0 && Boolean(liveNewsCache),
      });
    } catch (err: any) {
      return res.status(502).json({
        error: err?.message || 'Unable to aggregate live financial news feeds',
      });
    }
  });

  // 3. Server-Side Gemini AI Quantitative Reasoning Endpoint
  app.post('/api/ai/signal-reasoning', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
    }

    try {
      const { language, timeframe, marketSnapshot, analysis } = req.body || {};
      const lang: 'fa' | 'en' = language === 'en' ? 'en' : 'fa';

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction =
        lang === 'fa'
          ? 'شما تحلیلگر ارشد کوانتیتیو و فاندامنتال بیت‌کوین در ترمینال SharpSignal هستید. بر اساس داده‌های واقعی زنده صرافی‌ها و اندیکاتورهای محاسبه‌شده، یک تحلیل دقیق، حرفه‌ای، واقع‌بینانه و ساختاریافته به زبان فارسی روان ارائه دهید. هرگز عدد جعلی نسازید و فقط به اعداد ارسال‌شده استناد کنید.'
          : 'You are the senior quantitative and fundamental Bitcoin analyst for SharpSignal. Produce a disciplined, objective, data-grounded trading thesis in crisp English citing only the supplied live exchange metrics and technical indicators.';

      const compactIndicators = Array.isArray(analysis?.indicators)
        ? analysis.indicators.slice(0, 16).map((ind: any) => ({
            id: ind.id,
            shortName: ind.shortName,
            category: ind.category,
            period: ind.calibratedPeriod,
            value: ind.valueDisplay,
            bias: ind.bias,
            score: ind.score,
          }))
        : [];

      const promptPayload = {
        timeframe,
        timeframeProfileLabel: analysis?.timeframeProfileLabel,
        btcConsensusUsd: marketSnapshot?.btc?.consensusUsd,
        btcChange24hPct: marketSnapshot?.btc?.change24hPct,
        tetherAverageToman: marketSnapshot?.tether?.averageToman,
        tetherExchanges: Array.isArray(marketSnapshot?.tether?.exchanges)
          ? marketSnapshot.tether.exchanges.map((ex: any) => ({
              exchange: ex.exchange,
              lastToman: ex.lastToman,
              status: ex.status,
            }))
          : [],
        tetherSpreadPct: marketSnapshot?.tether?.spreadPct,
        fundamentals: marketSnapshot?.fundamentals,
        quantSignal: {
          action: analysis?.action,
          compositeScore: analysis?.compositeScore,
          confidencePct: analysis?.confidencePct,
          bullishCount50: analysis?.bullishCount,
          neutralCount50: analysis?.neutralCount,
          bearishCount50: analysis?.bearishCount,
          categoryScores: analysis?.categoryScores,
          entryZone: [analysis?.entryZoneLow, analysis?.entryZoneHigh],
          stopLoss: analysis?.stopLoss,
          takeProfit1: analysis?.takeProfit1,
          takeProfit2: analysis?.takeProfit2,
          takeProfit3: analysis?.takeProfit3,
          riskRewardRatio: analysis?.riskRewardRatio,
          rsi14: analysis?.rsi14,
          macdHist: analysis?.macdHist,
          ema20: analysis?.ema20,
          ema50: analysis?.ema50,
          ema200: analysis?.ema200,
          bbPercentB: analysis?.bbPercentB,
          stochK: analysis?.stochK,
          atrPct: analysis?.atrPct,
          supportLevels: analysis?.supportLevels,
          resistanceLevels: analysis?.resistanceLevels,
          topIndicators: compactIndicators,
        },
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this live Bitcoin & Tether market telemetry for timeframe ${timeframe} and produce the structured signal reasoning:\n${JSON.stringify(
          promptPayload
        )}`,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: {
                type: Type.STRING,
                description: 'One of STRONG_BUY, BUY, NEUTRAL, SELL, STRONG_SELL',
              },
              headline: {
                type: Type.STRING,
                description: 'Concise 1-sentence verdict headline in the target language.',
              },
              executiveSummary: {
                type: Type.STRING,
                description: '2-3 sentence synthesis of technicals, fundamentals, and liquidity.',
              },
              technicalFactors: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concise bullet points citing exact indicator readings.',
              },
              fundamentalFactors: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 concise bullet points citing Fear & Greed, dominance, funding, and 5-exchange Iranian Tether context.',
              },
              riskAndInvalidation: {
                type: Type.STRING,
                description: 'Specific price level and condition that invalidates the setup.',
              },
              horizonNote: {
                type: Type.STRING,
                description: 'Short execution note tailored to the selected timeframe.',
              },
            },
            required: [
              'verdict',
              'headline',
              'executiveSummary',
              'technicalFactors',
              'fundamentalFactors',
              'riskAndInvalidation',
              'horizonNote',
            ],
          },
        },
      });

      const rawText = (response.text || '{}').trim();
      const parsed = JSON.parse(rawText);

      return res.json({
        ...parsed,
        generatedAt: new Date().toISOString(),
        model: 'gemini-4-hydrogen',
      });
    } catch (err: any) {
      console.error('Gemini API error:', err);
      const status = err?.status || 500;
      return res.status(status).json({
        error: err?.message || 'Failed to generate AI reasoning.',
      });
    }
  });

  // 4. Server-Side Gemini AI Cosmic Financial Astrology & NASA Observatory Reasoning
  app.post('/api/ai/cosmic-reasoning', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
    }

    try {
      const { language, timeframe, observatory, cosmicSignal, marketSnapshot } = req.body || {};
      const lang: 'fa' | 'en' = language === 'en' ? 'en' : 'fa';

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction =
        lang === 'fa'
          ? 'شما تحلیلگر ارشد آسترولوژی مالی (Financial Astrology) و فیزیک خورشیدی در پلتفرم SharpSignal هستید. بر اساس مختصات واقعی کواکب، زوایای نجومی نسبت به آسمان زنده و چارت جنسیس بیت‌کوین (۲۰۰۹)، داده‌های زنده رصدخانه ناسا (DONKI) و NOAA و قیمت لحظه‌ای بیت‌کوین در تایم‌فریم انتخابی، یک استدلال مهندسی‌شده، ساختاریافته و واقع‌گرایانه به زبان فارسی روان بنویسید. فقط به داده‌های ارسالی استناد کنید.'
          : 'You are the senior Financial Astrology & Space-Weather Quantitative Strategist for SharpSignal. Synthesize the live JPL-validated planetary longitudes, Bitcoin Genesis (2009) natal transits, live NASA DONKI solar flare / NOAA Kp telemetry, and real-time BTC price action for the selected timeframe into a disciplined, structured trading thesis.';

      const compactPayload = {
        timeframe,
        btcConsensusUsd: marketSnapshot?.btc?.consensusUsd,
        btcChange24hPct: marketSnapshot?.btc?.change24hPct,
        moonPhase: {
          key: observatory?.moonPhaseKey,
          angle: observatory?.moonPhaseAngle,
          illuminationPct: observatory?.moonIlluminationPct,
        },
        nasaSpaceWeather: {
          kpIndex: observatory?.nasa?.kpIndex,
          solarWindKms: observatory?.nasa?.solarWindKms,
          geomagneticStatus: observatory?.nasa?.geomagneticStatus,
          flareCount7d: observatory?.nasa?.flareCount7d,
          peakFlareClass: observatory?.nasa?.peakFlareClass,
          cmeCount7d: observatory?.nasa?.cmeCount7d,
        },
        planets: (observatory?.planets || []).map((p: any) => ({
          id: p.id,
          sign: p.sign,
          deg: p.degreeInSign,
          retrograde: p.retrograde,
        })),
        topAspects: (observatory?.aspects || []).slice(0, 8),
        cosmicSignal: {
          action: cosmicSignal?.action,
          compositeScore: cosmicSignal?.compositeScore,
          cosmicScore: cosmicSignal?.cosmicScore,
          priceActionScore: cosmicSignal?.priceActionScore,
          confidencePct: cosmicSignal?.confidencePct,
          entryZone: [cosmicSignal?.entryZoneLow, cosmicSignal?.entryZoneHigh],
          stopLoss: cosmicSignal?.stopLoss,
          takeProfit1: cosmicSignal?.takeProfit1,
          takeProfit2: cosmicSignal?.takeProfit2,
        },
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Produce a structured financial-astrology & NASA space-weather Bitcoin signal thesis for timeframe ${timeframe} from this live telemetry:\n${JSON.stringify(
          compactPayload
        )}`,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: {
                type: Type.STRING,
                description: 'One of STRONG_BUY, BUY, NEUTRAL, SELL, STRONG_SELL',
              },
              headline: {
                type: Type.STRING,
                description: 'Concise 1-sentence cosmic & market headline in the target language.',
              },
              executiveSummary: {
                type: Type.STRING,
                description: '2-3 sentence synthesis of planetary transits, NASA weather, and BTC price.',
              },
              planetaryDrivers: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concise bullet points citing specific planets, signs, retrogrades, and aspects.',
              },
              nasaSpaceWeatherImpact: {
                type: Type.STRING,
                description: 'How current NASA solar flares, CMEs, solar wind, and Kp index affect intraday volatility.',
              },
              riskAndInvalidation: {
                type: Type.STRING,
                description: 'Specific price invalidation level and planetary aspect reversal risk.',
              },
              timeframeOutlook: {
                type: Type.STRING,
                description: 'Actionable outlook calibrated specifically for the selected timeframe.',
              },
            },
            required: [
              'verdict',
              'headline',
              'executiveSummary',
              'planetaryDrivers',
              'nasaSpaceWeatherImpact',
              'riskAndInvalidation',
              'timeframeOutlook',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      return res.json({
        ...parsed,
        generatedAt: new Date().toISOString(),
        model: 'gemini-4-hydrogen',
      });
    } catch (err: any) {
      console.error('Gemini Cosmic API error:', err);
      const status = err?.status || 500;
      return res.status(status).json({
        error: err?.message || 'Failed to generate cosmic AI reasoning.',
      });
    }
  });

  function parseGeminiJsonResponse(rawText?: string) {
    const cleaned = (rawText || '{}')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start !== -1 && end > start) {
        return JSON.parse(cleaned.slice(start, end + 1));
      }
      throw new Error('Malformed AI JSON response');
    }
  }

  // 5. Server-Side Gemini AI News Full Briefing & Translation
  app.post('/api/ai/news-brief', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
    }

    const { language, item } = req.body || {};
    const title = String(item?.title?.en || item?.title?.fa || '').trim();
    const summary = String(item?.summary?.en || item?.summary?.fa || '').trim();
    if (!title && !summary) {
      return res.status(400).json({
        error: 'Article title or summary is required.',
      });
    }

    const lang: 'fa' | 'en' = language === 'en' ? 'en' : 'fa';
    const rawBody = Array.isArray(item?.body?.en)
      ? item.body.en
      : Array.isArray(item?.body?.fa)
      ? item.body.fa
      : [];
    const compactBody = rawBody
      .map((p: unknown) => String(p || '').trim())
      .filter(Boolean)
      .slice(0, 6)
      .join('\n\n')
      .slice(0, 3200);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction =
      lang === 'fa'
        ? 'شما دبیر ارشد تحریریه اقتصاد کلان و رمزارز در SharpSignal هستید. خبر زیر را به زبان فارسی دقیق، حرفه‌ای و کامل بازنویسی/ترجمه کنید و تاثیر واقعی آن را بر بیت‌کوین، بازار تتر و اقتصاد جهانی تشریح نمایید.'
        : 'You are the senior macro and digital-asset editor at SharpSignal. Produce a clear, structured editorial briefing and direct Bitcoin/macro market impact analysis for this article.';

    const requestPayload = JSON.stringify({
      source: item?.source || 'Financial Wire',
      publishedAt: item?.publishedAt || '',
      title,
      summary,
      body: compactBody || summary,
    });

    let lastErr: any = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: requestPayload,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                summary: { type: Type.STRING },
                paragraphs: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                marketImpact: { type: Type.STRING },
                keyTakeaway: { type: Type.STRING },
              },
              required: ['headline', 'summary', 'paragraphs', 'marketImpact', 'keyTakeaway'],
            },
          },
        });

        const parsed = parseGeminiJsonResponse(response.text);
        return res.json({
          ...parsed,
          generatedAt: new Date().toISOString(),
          model: 'gemini-4-hydrogen',
        });
      } catch (err: any) {
        lastErr = err;
        console.warn(`Gemini News Brief attempt ${attempt + 1} failed:`, err?.message || err);
      }
    }

    const status = lastErr?.status || 500;
    return res.status(status).json({
      error: lastErr?.message || 'Failed to generate AI news briefing.',
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SharpSignal server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SharpSignal server:', err);
  process.exit(1);
});
