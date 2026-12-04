import React from 'react';
import { X } from 'lucide-react';
import { FOCUS_RING } from '../landing/types';

export interface FilterChipItem {
  key: string;
  label: string;
  onRemove: () => void;
}

interface ActiveFilterChipsProps {
  chips: FilterChipItem[];
  onClearAll: () => void;
  resultCount: number;
}

export const ActiveFilterChips: React.FC<ActiveFilterChipsProps> = ({
  chips,
  onClearAll,
  resultCount,
}) => {
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-2">
      {/* Screen-reader live announcement for filter changes */}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        Showing {resultCount} {resultCount === 1 ? 'work' : 'works'}
        {chips.length > 0 ? ` with ${chips.length} active filter(s)` : ''}.
      </span>

      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          aria-label={`Remove filter ${chip.label}`}
          className={`inline-flex min-h-[32px] items-center gap-1.5 border border-stone-300/80 bg-surface/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink transition-colors hover:border-ink dark:border-obsidian-border dark:bg-obsidian-surface dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9] ${FOCUS_RING}`}
        >
          <span>{chip.label}</span>
          <X strokeWidth={1.5} className="h-3 w-3 text-ink-muted dark:text-[#9A958C]" />
        </button>
      ))}

      {chips.length > 0 && (
        <button
          type="button"
          onClick={onClearAll}
          className={`inline-flex min-h-[32px] items-center border border-accent/40 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-accent transition-colors hover:border-accent hover:bg-accent/10 dark:border-accent-dark/40 dark:text-accent-dark ${FOCUS_RING}`}
        >
          Clear All Filters
        </button>
      )}
    </div>
  );
};
