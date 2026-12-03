import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Book } from '../types';
import { TopIndexBar } from '../components/landing/TopIndexBar';
import { AthenaBackground } from '../components/landing/hero/AthenaBackground';
import { HeroThreshold } from '../components/landing/HeroThreshold';
import { ExposedGridIndex } from '../components/landing/ExposedGridIndex';
import { ManifestoGrid } from '../components/landing/ManifestoGrid';
import { ClosingEntryBand } from '../components/landing/ClosingEntryBand';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [exiting, setExiting] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('athena_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('athena_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    api
      .get('/books', { params: { page: 1, limit: 12 } })
      .then((res) => {
        setBooks(res.data.books || []);
        setTotalCount(res.data.pagination?.total || (res.data.books || []).length);
      })
      .catch(() => {});
  }, []);

  const totalVolumes = totalCount > 0 ? totalCount : books.length > 0 ? books.length : 3350;

  const enterApp = (target: string) => {
    setExiting(true);
    window.setTimeout(() => {
      navigate(target);
    }, 150);
  };

  return (
    <div
      className={`relative min-h-screen flex flex-col overflow-x-clip bg-canvas text-ink transition-opacity duration-150 dark:bg-obsidian dark:text-[#F2EFE9] ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <AthenaBackground />

      <div className="athena-content-layer relative z-30">
        <TopIndexBar
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((prev) => !prev)}
          onEnterApp={enterApp}
        />

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-6 lg:px-10">
          <div className="divide-y divide-stone-300/80 dark:divide-obsidian-border">
            <HeroThreshold books={books} totalVolumes={totalVolumes} onEnterApp={enterApp} />
            <div data-ripple className="section-panel">
              <ExposedGridIndex books={books} onEnterApp={enterApp} />
            </div>
            <div data-ripple className="section-panel">
              <ManifestoGrid totalVolumes={totalVolumes} />
            </div>
            <div data-ripple className="section-panel">
              <ClosingEntryBand onEnterApp={enterApp} />
            </div>
          </div>
        </main>

        <footer
          id="landing-footer"
          data-ripple
          className="border-t border-stone-300/80 bg-canvas/80 py-6 backdrop-blur-md dark:border-obsidian-border dark:bg-obsidian/80"
        >
          <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-2 px-6 text-xs text-ink-muted sm:flex-row lg:px-10 dark:text-[#9A958C]">
            <span>
              <strong className="font-serif text-base font-normal text-ink dark:text-[#F2EFE9]">
                AthenaLib
              </strong>{' '}
              • Classical Library Management System
            </span>
            <span className="tabular-mono text-[11px]">SWISS ARCHIVAL PRECISION · EDITION 2026</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
