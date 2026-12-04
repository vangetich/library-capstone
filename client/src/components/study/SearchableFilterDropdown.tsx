import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { FOCUS_RING } from '../landing/types';

export interface FilterOption {
  value: string;
  count?: number;
}

interface SearchableFilterDropdownProps {
  id?: string;
  label: string;
  allLabel: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export const SearchableFilterDropdown: React.FC<SearchableFilterDropdownProps> = ({
  id,
  label,
  allLabel,
  options,
  value,
  onChange,
  className = '',
}) => {
  const generatedId = useId();
  const triggerId = id || `filter-${generatedId}`;
  const listboxId = `${triggerId}-listbox`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const allItems = useMemo<FilterOption[]>(
    () => [{ value: 'All' }, ...options],
    [options]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter((item) => {
      const display = item.value === 'All' ? allLabel : item.value;
      return display.toLowerCase().includes(q);
    });
  }, [allItems, allLabel, query]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const selectedIdx = filteredItems.findIndex((i) => i.value === value);
      setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
      if (options.length > 6) {
        requestAnimationFrame(() => searchInputRef.current?.focus());
      }
    } else {
      setQuery('');
    }
  }, [open, options.length, value]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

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
      setActiveIndex((prev) => Math.min(filteredItems.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(Math.max(0, filteredItems.length - 1));
    } else if (e.key === 'Enter' && filteredItems[activeIndex]) {
      e.preventDefault();
      handleSelect(filteredItems[activeIndex].value);
    }
  };

  const isFiltered = value !== 'All';
  const displayValue = isFiltered ? value : allLabel;

  return (
    <div ref={containerRef} className={`relative ${className}`} onKeyDown={handleKeyDown}>
      <label
        htmlFor={triggerId}
        className="mb-1 block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted dark:text-[#9A958C]"
      >
        {label}
      </label>

      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => setOpen((prev) => !prev)}
          className={`flex min-h-[44px] w-full items-center justify-between gap-2 border px-3 py-2 text-left text-xs transition-colors md:min-h-[40px] ${
            isFiltered
              ? 'border-accent bg-accent/10 font-medium text-ink dark:border-accent-dark dark:bg-accent-dark/15 dark:text-[#F2EFE9]'
              : 'border-stone-300/80 bg-canvas text-ink hover:border-ink dark:border-obsidian-border dark:bg-obsidian dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9]'
          } ${FOCUS_RING}`}
        >
          <span className="truncate">{displayValue}</span>
          <ChevronDown
            strokeWidth={1.5}
            className={`h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-150 dark:text-[#9A958C] ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isFiltered && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange('All');
            }}
            aria-label={`Clear ${label} filter`}
            title={`Clear ${label}`}
            className={`absolute right-8 flex h-7 w-7 items-center justify-center text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
          >
            <X strokeWidth={1.5} className="h-3 w-3" />
          </button>
        )}
      </div>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 z-40 mt-1 border border-stone-300 bg-canvas shadow-lg dark:border-obsidian-border dark:bg-obsidian-surface"
        >
          {options.length > 6 && (
            <div className="border-b border-stone-300/80 p-2 dark:border-obsidian-border">
              <div className="relative flex items-center">
                <Search
                  strokeWidth={1.25}
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted dark:text-[#9A958C]"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={`Filter ${label.toLowerCase()}...`}
                  aria-label={`Search ${label} options`}
                  className="h-9 w-full border border-stone-300/80 bg-surface/40 pl-8 pr-2.5 text-xs text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none dark:border-obsidian-border dark:bg-obsidian dark:text-[#F2EFE9]"
                />
              </div>
            </div>
          )}

          <ul className="max-h-60 overflow-y-auto py-1">
            {filteredItems.length === 0 ? (
              <li className="px-3 py-2.5 font-mono text-[11px] text-ink-muted dark:text-[#9A958C]">
                No matching {label.toLowerCase()}
              </li>
            ) : (
              filteredItems.map((item, idx) => {
                const selected = item.value === value;
                const active = idx === activeIndex;
                const itemLabel = item.value === 'All' ? allLabel : item.value;
                return (
                  <li
                    key={item.value}
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(item.value)}
                    className={`flex min-h-[40px] cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs transition-colors ${
                      active
                        ? 'bg-surface/70 text-ink dark:bg-obsidian dark:text-[#F2EFE9]'
                        : 'text-ink-muted hover:bg-surface/40 dark:text-[#9A958C]'
                    } ${selected ? 'font-semibold text-accent dark:text-accent-dark' : ''}`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Check
                        strokeWidth={1.75}
                        className={`h-3.5 w-3.5 shrink-0 ${
                          selected ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <span className="truncate">{itemLabel}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span className="tabular-mono shrink-0 font-mono text-[10px] text-ink-muted dark:text-[#9A958C]">
                        {item.count}
                      </span>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
