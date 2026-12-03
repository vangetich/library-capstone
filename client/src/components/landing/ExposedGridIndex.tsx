import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Book } from '../../types';
import {
  AUTHENTIC_CLASSICAL_ENTRIES,
  ERA_TABS,
  EraTab,
  FOCUS_RING,
  LedgerEntry,
  mapBookToLedgerEntry,
} from './types';

interface ExposedGridIndexProps {
  books: Book[];
  onEnterApp: (target: string) => void;
}

export const ExposedGridIndex: React.FC<ExposedGridIndexProps> = ({ books, onEnterApp }) => {
  const [activeEra, setActiveEra] = useState<EraTab>('ALL');

  const ledgerEntries = useMemo<LedgerEntry[]>(() => {
    const liveClassical = books
      .filter(
        (b) =>
          b.era === 'Ancient World' ||
          b.era === 'Medieval' ||
          b.region === 'Mediterranean & Greece' ||
          b.region === 'Mediterranean & Rome'
      )
      .map(mapBookToLedgerEntry);

    const pool = liveClassical.length >= 5 ? liveClassical : AUTHENTIC_CLASSICAL_ENTRIES;

    if (activeEra === 'ALL') return pool.slice(0, 5);
    const matches = pool.filter((entry) => entry.eraTag === activeEra);
    return (matches.length > 0
      ? matches
      : AUTHENTIC_CLASSICAL_ENTRIES.filter((entry) => entry.eraTag === activeEra)
    ).slice(0, 5);
  }, [books, activeEra]);

  return (
    <section id="index" className="py-24 lg:py-32">
      <div className="mb-8 flex flex-col gap-6 border-b border-stone-300/80 pb-6 md:flex-row md:items-end md:justify-between dark:border-obsidian-border">
        <div className="space-y-2">
          <p className="swiss-index">02 / EXPOSED-GRID INDEX PREVIEW</p>
          <h2 className="font-serif text-4xl font-normal leading-[1.10] tracking-[-0.02em] text-ink dark:text-[#F2EFE9]">
            Classical Shelf Ledger
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Filter specimen ledger by era"
          className="flex flex-wrap gap-6"
        >
          {ERA_TABS.map((tab) => {
            const isActive = activeEra === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveEra(tab.key)}
                className={`swiss-index pb-1.5 transition-colors duration-150 ${FOCUS_RING} ${
                  isActive
                    ? 'border-b border-ink text-ink dark:border-[#F2EFE9] dark:text-[#F2EFE9]'
                    : 'border-b border-transparent text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto border border-stone-300/80 bg-surface/35 dark:border-obsidian-border dark:bg-obsidian-surface/60">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-300/80 bg-surface/70 dark:border-obsidian-border dark:bg-obsidian/80">
            <tr>
              <th className="swiss-index px-5 py-3.5">CALL NO.</th>
              <th className="swiss-index px-5 py-3.5">WORK &amp; AUTHOR</th>
              <th className="swiss-index px-5 py-3.5">EDITION / TRANSLATION</th>
              <th className="swiss-index px-5 py-3.5 text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-300/80 dark:divide-obsidian-border">
            {ledgerEntries.map((entry) => (
              <tr
                key={entry.id}
                className="transition-colors duration-150 hover:bg-surface/60 dark:hover:bg-white/[0.02]"
              >
                <td className="tabular-mono whitespace-nowrap px-5 py-4 text-xs text-ink-muted dark:text-[#9A958C]">
                  {entry.callNo}
                </td>
                <td className="px-5 py-4">
                  <button
                    type="button"
                    onClick={() =>
                      onEnterApp(
                        `/app?work=${encodeURIComponent(
                          entry.id.startsWith('cls-') ? entry.title : entry.id
                        )}`
                      )
                    }
                    className={`text-left font-serif text-xl font-normal text-ink transition-colors hover:text-accent dark:text-[#F2EFE9] dark:hover:text-accent-dark ${FOCUS_RING}`}
                  >
                    {entry.title}
                  </button>
                  <p className="text-xs text-ink-muted dark:text-[#9A958C]">{entry.author}</p>
                </td>
                <td className="px-5 py-4 text-xs text-ink-muted dark:text-[#9A958C]">
                  {entry.edition}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      onEnterApp(
                        `/app?work=${encodeURIComponent(
                          entry.id.startsWith('cls-') ? entry.title : entry.id
                        )}`
                      )
                    }
                    className={`swiss-index inline-flex items-center gap-1 text-accent transition-colors duration-150 hover:text-ink dark:text-accent-dark dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
                  >
                    <span>Open</span>
                    <ArrowRight strokeWidth={1.25} className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
