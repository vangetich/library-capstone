import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { FOCUS_RING } from './types';

interface ClosingEntryBandProps {
  onEnterApp: (target: string) => void;
}

export const ClosingEntryBand: React.FC<ClosingEntryBandProps> = ({ onEnterApp }) => {
  return (
    <section className="py-24 lg:py-32">
      <div className="flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
        <p className="max-w-[38ch] font-serif text-3xl font-normal leading-[1.12] tracking-[-0.02em] text-ink dark:text-[#F2EFE9]">
          The index is open; step inside the archive to consult the full collection.
        </p>
        <button
          type="button"
          onClick={() => onEnterApp('/app')}
          className={`inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 border border-ink bg-ink px-6 text-sm font-medium text-canvas transition-colors duration-150 hover:bg-canvas hover:text-ink sm:w-auto dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-obsidian dark:hover:bg-obsidian dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
        >
          <span>Enter AthenaLib</span>
          <ArrowUpRight strokeWidth={1.25} className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
