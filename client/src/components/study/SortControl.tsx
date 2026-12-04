import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowUpDown, Check, ChevronDown } from 'lucide-react';
import { FOCUS_RING } from '../landing/types';

export type CatalogSortKey = 'default' | 'callNumber' | 'chronology' | 'author';

const SORT_OPTIONS: { value: CatalogSortKey; label: string }[] = [
  { value: 'default', label: 'Recent' },
  { value: 'callNumber', label: 'Call No.' },
  { value: 'chronology', label: 'Chronology' },
  { value: 'author', label: 'Author' },
];

interface SortControlProps {
  value: CatalogSortKey;
  onChange: (value: CatalogSortKey) => void;
  align?: 'left' | 'right';
  dropDirection?: 'down' | 'up';
  className?: string;
}

export const SortControl: React.FC<SortControlProps> = ({
  value,
  onChange,
  align = 'right',
  dropDirection = 'down',
  className = '',
}) => {
  const id = useId();
  const listboxId = `sort-listbox-${id}`;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = SORT_OPTIONS.findIndex((o) => o.value === value);
      setActiveIndex(idx >= 0 ? idx : 0);
    }
  }, [open, value]);

  const activeLabel = SORT_OPTIONS.find((o) => o.value === value)?.label || 'Recent';

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(SORT_OPTIONS.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = SORT_OPTIONS[activeIndex];
      if (chosen) {
        onChange(chosen.value);
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={`Sort catalog: ${activeLabel}`}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex min-h-[44px] w-full items-center justify-between gap-2 border border-stone-300/80 bg-canvas px-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition-colors hover:border-ink md:min-h-[40px] dark:border-obsidian-border dark:bg-obsidian dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9] ${FOCUS_RING}`}
      >
        <span className="flex items-center gap-1.5 truncate">
          <ArrowUpDown strokeWidth={1.25} className="h-3.5 w-3.5 shrink-0 text-ink-muted dark:text-[#9A958C]" />
          <span>Sort: {activeLabel}</span>
        </span>
        <ChevronDown
          strokeWidth={1.5}
          className={`h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-150 dark:text-[#9A958C] ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Sort catalog options"
          className={`absolute z-40 min-w-[170px] border border-stone-300 bg-canvas py-1 shadow-lg dark:border-obsidian-border dark:bg-obsidian-surface ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${dropDirection === 'up' ? 'bottom-full mb-1.5' : 'top-full mt-1'}`}
        >
          {SORT_OPTIONS.map((opt, idx) => {
            const selected = opt.value === value;
            const highlighted = idx === activeIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className={`flex min-h-[40px] cursor-pointer items-center justify-between gap-2 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${
                  highlighted
                    ? 'bg-surface/70 text-ink dark:bg-obsidian dark:text-[#F2EFE9]'
                    : 'text-ink-muted dark:text-[#9A958C]'
                } ${selected ? 'font-semibold text-accent dark:text-accent-dark' : ''}`}
              >
                <span>{opt.label}</span>
                <Check
                  strokeWidth={1.75}
                  className={`h-3.5 w-3.5 ${selected ? 'opacity-100' : 'opacity-0'}`}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
