import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Book } from '../types';
import { TopIndexBar } from '../components/landing/TopIndexBar';
import {
  AthenaSunAmbientCanvas,
  AthenaSunAmbientHandle,
} from '../components/landing/hero/AthenaSunAmbientCanvas';
import { RayTextMode } from '../components/landing/hero/classicalRaysText';
import { HeroThreshold } from '../components/landing/HeroThreshold';
import { ExposedGridIndex } from '../components/landing/ExposedGridIndex';
import { ManifestoGrid } from '../components/landing/ManifestoGrid';
import { ClosingEntryBand } from '../components/landing/ClosingEntryBand';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const ambientRef = useRef<AthenaSunAmbientHandle>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [exiting, setExiting] = useState(false);
  const [rayTextMode, setRayTextMode] = useState<RayTextMode>('latin');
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

  const handleToggleTheme = () => {
    setDarkMode((prev) => !prev);
    ambientRef.current?.triggerShimmer({ bypassCooldown: true });
  };

  const handleChangeRayTextMode = (mode: RayTextMode) => {
    if (mode === rayTextMode) return;
    setRayTextMode(mode);
    // Defer one frame so languageModeRef updates before emitting the preview wave
    requestAnimationFrame(() => {
      ambientRef.current?.triggerShimmer({ bypassCooldown: true });
    });
  };

  return (
    <div
      className={`relative min-h-screen flex flex-col bg-canvas text-ink transition-[background-color,color,opacity] duration-700 ease-in-out dark:bg-obsidian dark:text-[#F2EFE9] ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <AthenaSunAmbientCanvas
        ref={ambientRef}
        theme={darkMode ? 'dark' : 'light'}
        transitionDurationMs={700}
        config={{
          rayTextMode,
          shimmerLanguageMode: rayTextMode,
          waveDuration: 6.0,
          rayDriftDuration: 13,
          verseCycleMode: 'sequential',
          poeticWaveFontSize: 8.6,
          poeticWaveEdgeFadePx: 88,
          enableTouchTrigger: true,
          enableScrollTrigger: true,
          ignoreInteractiveTargets: true,
          reducedMotionStaticVerse: true,
        }}
      />

      <div className="athena-content-layer relative z-10">
        <TopIndexBar
          darkMode={darkMode}
          onToggleTheme={handleToggleTheme}
          rayTextMode={rayTextMode}
          onChangeRayTextMode={handleChangeRayTextMode}
          onEnterApp={enterApp}
        />

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-6 lg:px-10">
          <div className="divide-y divide-stone-300/80 dark:divide-obsidian-border">
            <HeroThreshold books={books} totalVolumes={totalVolumes} onEnterApp={enterApp} />
            <ExposedGridIndex books={books} onEnterApp={enterApp} />
            <ManifestoGrid totalVolumes={totalVolumes} />
            <ClosingEntryBand onEnterApp={enterApp} />
          </div>
        </main>

        <footer className="border-t border-stone-300/80 bg-canvas/80 py-6 dark:border-obsidian-border dark:bg-obsidian/80">
          <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-3 px-6 text-xs text-ink-muted md:flex-row lg:px-10 dark:text-[#9A958C]">
            <span>
              <strong className="font-serif text-base font-normal text-ink dark:text-[#F2EFE9]">
                AthenaLib
              </strong>{' '}
              • Classical Library Management System
            </span>
            <p className="text-center font-serif text-[13px] italic text-ink-muted dark:text-[#9A958C]">
              &ldquo;A single spark of knowledge can inspire a lifetime of learning.&rdquo;
            </p>
            <span className="tabular-mono text-[11px]">SWISS ARCHIVAL PRECISION · EDITION 2026</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
