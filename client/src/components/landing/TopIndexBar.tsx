import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { FOCUS_RING } from './types';

interface TopIndexBarProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onEnterApp: (target: string) => void;
}

export const TopIndexBar: React.FC<TopIndexBarProps> = ({
  darkMode,
  onToggleTheme,
  onEnterApp,
}) => {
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
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`swiss-index inline-flex h-9 items-center border border-stone-300/80 px-3 transition-colors duration-150 hover:border-ink hover:bg-ink hover:text-canvas dark:border-obsidian-border dark:hover:border-[#F2EFE9] dark:hover:bg-[#F2EFE9] dark:hover:text-obsidian ${FOCUS_RING}`}
          >
            {darkMode ? 'LIGHT' : 'DARK'}
          </button>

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
    </header>
  );
};
