import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Moon, Pause, Play, RefreshCw, Sun, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useMarket } from '../contexts/MarketContext';

export const Header: React.FC = () => {
  const { language, toggleLanguage, dict, dir } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { isLiveActive, setIsLiveActive, isRefreshing, refreshNow } = useMarket();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(64);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const updateHeight = () => {
      if (headerRef.current) {
        setHeaderHeight(headerRef.current.getBoundingClientRect().height);
      }
    };
    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  // Close mobile menu on route change cleanly without page reload
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Body scroll lock & Escape handler when mobile drawer is open (prevents layout jitter)
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const isTerminalActive = location.pathname === '/' || location.pathname === '/crypto';
  const isCosmicActive = location.pathname === '/cosmic';
  const isNewsActive = location.pathname === '/news';

  const navLinkClass = (active: boolean) =>
    `relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      active
        ? 'text-slate-900 dark:text-slate-100 font-semibold'
        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
    }`;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-md"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Logo & Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0 focus:outline-none group"
          aria-label={dict.brand.name}
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
            aria-hidden="true"
          >
            <rect width="32" height="32" rx="7" className="fill-amber-500" />
            <path
              d="M7 20.5L12.5 14.5L17 18L24.5 9.5"
              stroke="#0B0F17"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M20.5 9.5H24.5V13.5"
              stroke="#0B0F17"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
            {dict.brand.name}
          </span>
        </Link>

        {/* Zone 2: Desktop Primary Navigation */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
          <Link to="/" className={navLinkClass(isTerminalActive)}>
            <span>{dict.nav.terminal}</span>
            {isTerminalActive && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-500 rounded-t" />
            )}
          </Link>
          <Link to="/cosmic" className={navLinkClass(isCosmicActive)}>
            <span>{dict.nav.cosmic}</span>
            {isCosmicActive && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-500 rounded-t" />
            )}
          </Link>
          <Link to="/news" className={navLinkClass(isNewsActive)}>
            <span>{dict.nav.news}</span>
            {isNewsActive && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-500 rounded-t" />
            )}
          </Link>
        </nav>

        {/* Zone 3: Compact Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Live / Static Mode Toggle */}
          <button
            type="button"
            onClick={() => setIsLiveActive(!isLiveActive)}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
              isLiveActive
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
            title={isLiveActive ? dict.nav.liveOn : dict.nav.livePaused}
          >
            {isLiveActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isLiveActive ? dict.nav.liveOn : dict.nav.livePaused}</span>
          </button>

          {/* Manual Refresh Button (Only refreshes data on explicit user request) */}
          <button
            type="button"
            onClick={() => void refreshNow(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-70 text-slate-950 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            aria-label={dict.nav.refreshBtn}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">
              {isRefreshing ? dict.nav.refreshing : dict.nav.refreshBtn}
            </span>
          </button>

          {/* Language Switcher: FA | EN */}
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={dict.nav.switchLanguage}
            className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {language === 'fa' ? 'EN' : 'فا'}
          </button>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dict.nav.toggleTheme}
            title={dict.nav.toggleTheme}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Portal Mobile Drawer: zero layout shift, respects RTL/LTR and header height */}
      {mobileMenuOpen &&
        createPortal(
          <div
            dir={dir}
            className="fixed inset-0 z-50 md:hidden"
            style={{ top: `${headerHeight}px` }}
          >
            <div
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative bg-white dark:bg-[#121824] border-b border-slate-200 dark:border-slate-800 shadow-xl p-4 space-y-3 animate-slide-down">
              <div className="flex flex-col gap-1">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    isTerminalActive
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {dict.nav.terminal}
                </Link>
                <Link
                  to="/cosmic"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    isCosmicActive
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {dict.nav.cosmic}
                </Link>
                <Link
                  to="/news"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    isNewsActive
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {dict.nav.news}
                </Link>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setIsLiveActive(!isLiveActive)}
                  className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border ${
                    isLiveActive
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isLiveActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isLiveActive ? dict.nav.liveOn : dict.nav.livePaused}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void refreshNow(true);
                    setMobileMenuOpen(false);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{dict.nav.refreshBtn}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
};
