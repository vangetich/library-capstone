import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Book } from '../../types';
import { FormField, Input } from '../ui/FormControls';
import { HeroSection } from './hero/HeroSection';
import { FOCUS_RING } from './types';

const PRESET_QUERIES = ['Homer', 'Seneca', 'Thucydides', 'Marcus Aurelius'];

interface HeroThresholdProps {
  books: Book[];
  totalVolumes: number;
  onEnterApp: (target: string) => void;
}

export const HeroThreshold: React.FC<HeroThresholdProps> = ({
  books,
  totalVolumes,
  onEnterApp,
}) => {
  const [lookupQuery, setLookupQuery] = useState('');

  const liveMatches = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return [];
    return books
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q)
      )
      .slice(0, 3);
  }, [books, lookupQuery]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lookupQuery.trim();
    onEnterApp(trimmed ? `/app?q=${encodeURIComponent(trimmed)}` : '/app');
  };

  return (
    <HeroSection className="athena-settle flex min-h-[calc(100vh-48px)] items-center py-12 lg:py-16">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-stone-300/80 dark:lg:divide-obsidian-border">
        {/* Left Column (7 cols): Swiss Title-Page Frontispiece */}
        <div className="flex flex-col justify-between space-y-8 lg:col-span-7 lg:pr-12">
          <div className="space-y-6">
            <p
              data-ripple
              className="swiss-index hero-glow inline-block px-2 py-0.5 transition-shadow"
            >
              01 / CLASSICAL ARCHIVE · {totalVolumes} VOLUMES
            </p>
            <h1
              data-ripple
              className="font-serif text-[44px] font-normal leading-[1.06] tracking-[-0.02em] text-ink sm:text-[62px] lg:text-[72px] dark:text-[#F2EFE9]"
            >
              Permanent order for serious, unhurried reading.
            </h1>
            <p
              data-ripple
              className="max-w-[62ch] text-[17px] leading-[1.6] text-ink-muted dark:text-[#9A958C]"
            >
              AthenaLib is an uncluttered archival system for organizing, cross-referencing, and
              reading classical editions. It pairs Swiss typographic discipline with exact
              circulation and study-room records.
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <button
              type="button"
              data-ripple
              onClick={() => onEnterApp('/app')}
              className={`inline-flex h-11 w-full items-center justify-center gap-2 border border-ink bg-ink px-6 text-sm font-medium text-canvas transition-colors duration-150 hover:bg-canvas hover:text-ink sm:w-auto dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-obsidian dark:hover:bg-obsidian dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
            >
              <span>Enter AthenaLib</span>
              <ArrowRight strokeWidth={1.25} className="h-4 w-4" />
            </button>
            <a
              href="#index"
              data-ripple
              className={`inline-flex h-11 w-full items-center justify-center border border-stone-300/80 px-5 text-sm font-medium text-ink transition-colors duration-150 hover:border-ink hover:bg-ink hover:text-canvas sm:w-auto dark:border-obsidian-border dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9] dark:hover:bg-[#F2EFE9] dark:hover:text-obsidian ${FOCUS_RING}`}
            >
              Inspect Sample Index
            </a>
          </div>
        </div>

        {/* Right Column (5 cols): Flush Catalog Lookup Module (zero nested card borders) */}
        <div
          data-ripple
          className="flex flex-col justify-between border-t border-stone-300/80 pt-10 lg:col-span-5 lg:border-t-0 lg:pl-12 lg:pt-0 dark:border-obsidian-border"
        >
          <div>
            <div className="mb-6 flex items-center justify-between border-b border-stone-300/80 pb-3 dark:border-obsidian-border">
              <span className="swiss-index">CATALOG LOOKUP</span>
              <span className="tabular-mono text-[11px] text-ink-muted dark:text-[#9A958C]">
                DIRECT ENTRY
              </span>
            </div>

            <form onSubmit={handleLookupSubmit} className="space-y-4">
              <FormField
                label="Author, Title, or Call No."
                htmlFor="heroCatalogLookup"
                helperText="Jump directly into the filtered archive."
              >
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      id="heroCatalogLookup"
                      type="text"
                      value={lookupQuery}
                      onChange={(e) => setLookupQuery(e.target.value)}
                      placeholder="Homer, Seneca, Thucydides..."
                      className="rounded-none"
                      leftIcon={<Search strokeWidth={1.25} className="h-4 w-4" />}
                    />
                  </div>
                  <button
                    type="submit"
                    className={`inline-flex h-11 shrink-0 items-center gap-1.5 border border-ink bg-ink px-4 text-xs font-medium text-canvas transition-colors duration-150 hover:bg-canvas hover:text-ink dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-obsidian dark:hover:bg-obsidian dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
                  >
                    <span>Lookup</span>
                    <ArrowRight strokeWidth={1.25} className="h-3.5 w-3.5" />
                  </button>
                </div>
              </FormField>
            </form>

            {liveMatches.length > 0 && (
              <div className="mt-5 border-t border-stone-300/80 pt-3 dark:border-obsidian-border">
                <p className="swiss-index mb-2">DIRECT MATCHES</p>
                <ul className="divide-y divide-stone-300/80 dark:divide-obsidian-border">
                  {liveMatches.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => onEnterApp(`/app?q=${encodeURIComponent(m.title)}`)}
                        className={`flex w-full items-center justify-between py-2 text-left text-xs transition-colors hover:text-accent dark:hover:text-accent-dark ${FOCUS_RING}`}
                      >
                        <span className="truncate pr-3 font-serif text-lg font-normal leading-[1.12] tracking-[-0.02em]">
                          {m.title}
                        </span>
                        <span className="tabular-mono shrink-0 text-[11px] text-ink-muted dark:text-[#9A958C]">
                          {m.author}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-8 border-t border-stone-300/80 pt-4 dark:border-obsidian-border">
            <p className="swiss-index mb-2.5">PRESET ENTRIES</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {PRESET_QUERIES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => onEnterApp(`/app?q=${encodeURIComponent(term)}`)}
                  className={`inline-flex items-center gap-1 border-b border-stone-300/80 pb-0.5 text-xs font-medium text-ink transition-colors duration-150 hover:border-accent hover:text-accent dark:border-obsidian-border dark:text-[#F2EFE9] dark:hover:border-accent-dark dark:hover:text-accent-dark ${FOCUS_RING}`}
                >
                  <span>{term}</span>
                  <ArrowRight strokeWidth={1.25} className="h-3 w-3" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </HeroSection>
  );
};
