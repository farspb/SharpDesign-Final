import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export const Footer: React.FC = () => {
  const { dict } = useLanguage();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] text-slate-600 dark:text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Brand Summary */}
          <div className="md:col-span-6 space-y-2">
            <div className="flex items-center gap-2">
              <svg
                width="24"
                height="24"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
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
              <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                {dict.brand.name}
              </span>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed max-w-xl">
              {dict.footer.description}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-500">
              {dict.footer.stabilityNote}
            </p>
          </div>

          {/* Trusted Sources */}
          <div className="md:col-span-3 space-y-1.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
              {dict.footer.sourcesTitle}
            </h4>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {dict.footer.sourcesList}
            </p>
          </div>

          {/* Sharp Design Studio Attribution + #Design Logo */}
          <div className="md:col-span-3 flex flex-col md:items-end gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {dict.brand.designedBy}
            </span>
            <a
              href={dict.brand.studioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#121824] hover:border-amber-500/60 hover:bg-amber-500/5 transition-colors group"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 28 28"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="28" height="28" rx="6" className="fill-slate-900 dark:fill-amber-500" />
                <path
                  d="M11 7.5L9 20.5M19 7.5L17 20.5M6.5 11.5H21.5M5.5 16.5H20.5"
                  className="stroke-amber-400 dark:stroke-slate-950"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {dict.brand.studio}
                </span>
                <span className="text-[11px] font-mono font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  {dict.brand.studioLogo}
                  <ExternalLink className="w-3 h-3 opacity-75 group-hover:opacity-100" />
                </span>
              </div>
            </a>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>{dict.footer.rights}</span>
          <a
            href={dict.brand.studioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono hover:text-amber-500 transition-colors"
          >
            SharpDesign.ir
          </a>
        </div>
      </div>
    </footer>
  );
};