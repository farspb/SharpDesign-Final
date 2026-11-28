import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { MarketProvider } from './contexts/MarketContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Terminal } from './pages/Terminal';
import { Cosmic } from './pages/Cosmic';
import { News } from './pages/News';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <MarketProvider>
          <HashRouter>
            <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors duration-200">
              <Header />
              <main className="flex-1 w-full">
                <Routes>
                  <Route path="/" element={<Terminal />} />
                  <Route path="/crypto" element={<Terminal />} />
                  <Route path="/cosmic" element={<Cosmic />} />
                  <Route path="/news" element={<News />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </HashRouter>
        </MarketProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default App;