import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { MarketSnapshot } from '../types';

interface MarketContextValue {
  snapshot: MarketSnapshot | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  isLiveActive: boolean;
  setIsLiveActive: (active: boolean) => void;
  refreshNow: (force?: boolean) => Promise<void>;
  btcFlash: 'up' | 'down' | null;
  tetherFlash: 'up' | 'down' | null;
  refreshTick: number;
}

const MarketContext = createContext<MarketContextValue | undefined>(undefined);

export const MarketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [snapshot, setSnapshot] = useState<MarketSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isLiveActive, setIsLiveActive] = useState<boolean>(true);
  const [btcFlash, setBtcFlash] = useState<'up' | 'down' | null>(null);
  const [tetherFlash, setTetherFlash] = useState<'up' | 'down' | null>(null);
  const [refreshTick, setRefreshTick] = useState<number>(0);

  const prevBtcRef = useRef<number>(0);
  const prevTetherRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  const fetchSnapshot = useCallback(async (force = false, isManual = false) => {
    if (isManual) setIsRefreshing(true);
    try {
      const res = await fetch(`/api/market/live${force ? '?force=1' : ''}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const finalSnapshot: MarketSnapshot = await res.json();
      if (!isMountedRef.current) return;

      if (prevBtcRef.current > 0 && finalSnapshot.btc.consensusUsd !== prevBtcRef.current) {
        setBtcFlash(finalSnapshot.btc.consensusUsd > prevBtcRef.current ? 'up' : 'down');
        setTimeout(() => {
          if (isMountedRef.current) setBtcFlash(null);
        }, 650);
      }
      prevBtcRef.current = finalSnapshot.btc.consensusUsd;

      if (prevTetherRef.current > 0 && finalSnapshot.tether.averageToman !== prevTetherRef.current) {
        setTetherFlash(finalSnapshot.tether.averageToman > prevTetherRef.current ? 'up' : 'down');
        setTimeout(() => {
          if (isMountedRef.current) setTetherFlash(null);
        }, 650);
      }
      prevTetherRef.current = finalSnapshot.tether.averageToman;

      setSnapshot(finalSnapshot);
      setError(null);
    } catch (err: any) {
      if (!isMountedRef.current) return;
      setError(err?.message || 'Market connection error');
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        if (isManual) {
          setTimeout(() => {
            if (isMountedRef.current) setIsRefreshing(false);
          }, 300);
        }
      }
    }
  }, []);

  const refreshNow = useCallback(
    async (force = true) => {
      setRefreshTick((n) => n + 1);
      await fetchSnapshot(force, true);
    },
    [fetchSnapshot]
  );

  useEffect(() => {
    isMountedRef.current = true;
    fetchSnapshot(false, false);
    return () => {
      isMountedRef.current = false;
    };
  }, [fetchSnapshot]);

  // Calm background polling every 10 seconds when live stream is active (zero page reload or scroll shift)
  useEffect(() => {
    if (!isLiveActive) return;
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchSnapshot(false, false);
      }
    }, 10000);
    return () => clearInterval(intervalId);
  }, [isLiveActive, fetchSnapshot]);

  return (
    <MarketContext.Provider
      value={{
        snapshot,
        isLoading,
        isRefreshing,
        error,
        isLiveActive,
        setIsLiveActive,
        refreshNow,
        btcFlash,
        tetherFlash,
        refreshTick,
      }}
    >
      {children}
    </MarketContext.Provider>
  );
};

export const useMarket = () => {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error('useMarket must be used within MarketProvider');
  return ctx;
};
