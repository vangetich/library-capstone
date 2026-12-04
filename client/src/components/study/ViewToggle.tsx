import React from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { FOCUS_RING } from '../landing/types';

export type CatalogViewMode = 'LEDGER' | 'ARCHIVAL_CARDS';

interface ViewToggleProps {
  value: CatalogViewMode;
  onChange: (value: CatalogViewMode) => void;
  compact?: boolean;
}

export const ViewToggle: React.FC<ViewToggleProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  return (
    <div
      role="group"
      aria-label="Catalog view mode"
      className="inline-flex min-h-[44px] border border-stone-300/80 md:min-h-[40px] dark:border-obsidian-border"
    >
      <button
        type="button"
        aria-pressed={value === 'LEDGER'}
        aria-label="Ledger view"
        onClick={() => onChange('LEDGER')}
        className={`inline-flex min-w-[44px] items-center justify-center gap-1.5 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors ${
          value === 'LEDGER'
            ? 'bg-ink text-canvas dark:bg-[#F2EFE9] dark:text-obsidian'
            : 'text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
        } ${FOCUS_RING}`}
      >
        <List strokeWidth={1.5} className="h-3.5 w-3.5" />
        {!compact && <span>Ledger</span>}
      </button>
      <button
        type="button"
        aria-pressed={value === 'ARCHIVAL_CARDS'}
        aria-label="Cards view"
        onClick={() => onChange('ARCHIVAL_CARDS')}
        className={`inline-flex min-w-[44px] items-center justify-center gap-1.5 border-l border-stone-300/80 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors dark:border-obsidian-border ${
          value === 'ARCHIVAL_CARDS'
            ? 'bg-ink text-canvas dark:bg-[#F2EFE9] dark:text-obsidian'
            : 'text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
        } ${FOCUS_RING}`}
      >
        <LayoutGrid strokeWidth={1.5} className="h-3.5 w-3.5" />
        {!compact && <span>Cards</span>}
      </button>
    </div>
  );
};
