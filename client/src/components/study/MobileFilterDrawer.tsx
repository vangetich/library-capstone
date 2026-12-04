import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { FilterOption, SearchableFilterDropdown } from './SearchableFilterDropdown';
import { FOCUS_RING } from '../landing/types';

interface MobileFilterDrawerProps {
  open: boolean;
  onClose: () => void;
  eras: FilterOption[];
  regions: FilterOption[];
  traditions: FilterOption[];
  selectedEra: string;
  selectedRegion: string;
  selectedTradition: string;
  bilingualOnly: boolean;
  onApply: (next: {
    era: string;
    region: string;
    tradition: string;
    bilingualOnly: boolean;
  }) => void;
  onClearAll: () => void;
}

export const MobileFilterDrawer: React.FC<MobileFilterDrawerProps> = ({
  open,
  onClose,
  eras,
  regions,
  traditions,
  selectedEra,
  selectedRegion,
  selectedTradition,
  bilingualOnly,
  onApply,
  onClearAll,
}) => {
  const [draftEra, setDraftEra] = useState(selectedEra);
  const [draftRegion, setDraftRegion] = useState(selectedRegion);
  const [draftTradition, setDraftTradition] = useState(selectedTradition);
  const [draftBilingual, setDraftBilingual] = useState(bilingualOnly);

  useEffect(() => {
    if (open) {
      setDraftEra(selectedEra);
      setDraftRegion(selectedRegion);
      setDraftTradition(selectedTradition);
      setDraftBilingual(bilingualOnly);
    }
  }, [open, selectedEra, selectedRegion, selectedTradition, bilingualOnly]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Catalog Filters"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Full-height Slide-out Drawer */}
      <div className="relative z-10 flex h-full w-full max-w-sm flex-col border-l border-stone-300 bg-canvas dark:border-obsidian-border dark:bg-obsidian">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-stone-300/80 px-4 dark:border-obsidian-border">
          <div className="flex items-center gap-2">
            <SlidersHorizontal strokeWidth={1.5} className="h-4 w-4 text-accent dark:text-accent-dark" />
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink dark:text-[#F2EFE9]">
              Filter Archive
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter drawer"
            className={`flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
          >
            <X strokeWidth={1.5} className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <SearchableFilterDropdown
            id="mobile-era-filter"
            label="Era"
            allLabel="All Eras"
            options={eras}
            value={draftEra}
            onChange={setDraftEra}
          />

          <SearchableFilterDropdown
            id="mobile-region-filter"
            label="Region"
            allLabel="All Regions"
            options={regions}
            value={draftRegion}
            onChange={setDraftRegion}
          />

          <SearchableFilterDropdown
            id="mobile-tradition-filter"
            label="Literary Tradition"
            allLabel="All Traditions"
            options={traditions}
            value={draftTradition}
            onChange={setDraftTradition}
          />

          <div className="border-t border-stone-300/80 pt-4 dark:border-obsidian-border">
            <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted dark:text-[#9A958C]">
              Edition Format
            </p>
            <button
              type="button"
              aria-pressed={draftBilingual}
              onClick={() => setDraftBilingual((prev) => !prev)}
              className={`flex min-h-[44px] w-full items-center justify-between border px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                draftBilingual
                  ? 'border-accent bg-accent/15 font-semibold text-accent dark:border-accent-dark dark:text-accent-dark'
                  : 'border-stone-300/80 text-ink-muted hover:text-ink dark:border-obsidian-border dark:text-[#9A958C]'
              } ${FOCUS_RING}`}
            >
              <span>Bilingual Facing Text</span>
              <span>{draftBilingual ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-3 border-t border-stone-300/80 bg-canvas p-4 dark:border-obsidian-border dark:bg-obsidian">
          <button
            type="button"
            onClick={() => {
              setDraftEra('All');
              setDraftRegion('All');
              setDraftTradition('All');
              setDraftBilingual(false);
              onClearAll();
              onClose();
            }}
            className={`swiss-btn-ghost min-h-[44px] text-[11px] ${FOCUS_RING}`}
          >
            Clear All Filters
          </button>
          <button
            type="button"
            onClick={() => {
              onApply({
                era: draftEra,
                region: draftRegion,
                tradition: draftTradition,
                bilingualOnly: draftBilingual,
              });
              onClose();
            }}
            className={`athena-btn-primary min-h-[44px] text-[11px] ${FOCUS_RING}`}
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
};
