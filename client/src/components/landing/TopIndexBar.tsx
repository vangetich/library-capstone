import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { FOCUS_RING } from './types';
import { ThemeToggleButton } from './ThemeToggleButton';
import { RayTextMode } from './hero/classicalRaysText';

const RAY_MODES: { value: RayTextMode; label: string; shortLabel: string }[] = [
  { value: 'latin', label: 'Latin', shortLabel: 'Lat' },
  { value: 'oldEnglish', label: 'Old English', shortLabel: 'OE' },
  { value: 'mixed', label: 'Mixed', shortLabel: 'Mix' },
];

interface TopIndexBarProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  rayTextMode: RayTextMode;
  onChangeRayTextMode: (mode: RayTextMode) => void;
  onEnterApp: (target: string) => void;
}

export const TopIndexBar: React.FC<TopIndexBarProps> = ({
  darkMode,
  onToggleTheme,
  rayTextMode,
  onChangeRayTextMode,
  onEnterApp,
}) => {
  const renderRayModeGroup = (compact: boolean) => (
    <div
      role="group"
      aria-label="Sun ray text script"
      className={`inline-flex items-center rounded-full border p-0.5 uppercase backdrop-blur-sm transition-colors duration-700 ease-in-out ${
        compact ? 'text-[10px] tracking-[0.12em]' : 'text-[11px] tracking-[0.14em]'
      } ${
        darkMode
          ? 'border-[#DE7E5D]/25 bg-[#1F1A18]/70 text-[#B2A59D]'
          : 'border-[#C96A4B]/25 bg-[#FAF7F2]/70 text-[#6B5E57]'
      }`}
    >
      {RAY_MODES.map((mode) => {
        const active = rayTextMode === mode.value;
        return (
          <button
            key={mode.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChangeRayTextMode(mode.value)}
            className={`rounded-full transition-colors duration-500 ${
              compact ? 'px-2.5 py-1' : 'px-3 py-1.5'
            } ${
              active
                ? darkMode
                  ? 'bg-[#DE7E5D]/20 text-[#F3ECE6]'
                  : 'bg-[#C96A4B]/15 text-[#241E1B]'
                : 'hover:opacity-80'
            } ${FOCUS_RING}`}
          >
            <span className="sm:hidden">{mode.shortLabel}</span>
            <span className="hidden sm:inline">{mode.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-stone-300/80 bg-canvas/90 backdrop-blur-md dark:border-obsidian-border dark:bg-obsidian/90">
      <div className="mx-auto flex h-12 max-w-[1360px] items-center justify-between px-6 lg:px-10">
        <Link
          to="/"
          data-ripple
          className={`flex items-center gap-2 text-sm font-medium tracking-tight text-ink dark:text-[#F2EFE9] ${FOCUS_RING}`}
        >
          <span className="font-serif text-xl font-normal tracking-[-0.02em]">AthenaLib</span>
          <span className="text-accent dark:text-accent-dark">•</span>
          <span className="swiss-index hidden sm:inline">Classical Library</span>
        </Link>

        <nav
          data-ripple
          aria-label="Editorial sections"
          className="hidden items-center gap-8 md:flex"
        >
          <a
            href="#nature"
            className={`text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
          >
            Nature
          </a>
          <a
            href="#manner"
            className={`text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
          >
            Manner
          </a>
          <a
            href="#reading"
            className={`text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
          >
            Reading
          </a>
          <a
            href="#index"
            className={`text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
          >
            Index
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden lg:inline-flex">{renderRayModeGroup(false)}</div>

          <ThemeToggleButton
            theme={darkMode ? 'dark' : 'light'}
            onToggle={onToggleTheme}
          />

          <button
            type="button"
            onClick={() => onEnterApp('/app')}
            className={`inline-flex h-9 items-center gap-1.5 border border-ink bg-ink px-4 text-xs font-medium tracking-[0.02em] text-canvas transition-colors duration-150 hover:bg-canvas hover:text-ink dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-obsidian dark:hover:bg-obsidian dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
          >
            <span>Enter Library</span>
            <ArrowRight strokeWidth={1.25} className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Compact mobile & tablet script bar aligned right away from the top-left Sun */}
      <div className="mx-auto flex max-w-[1360px] justify-end border-t border-stone-300/60 px-6 py-1.5 lg:hidden dark:border-obsidian-border/60">
        {renderRayModeGroup(true)}
      </div>
    </header>
  );
};
