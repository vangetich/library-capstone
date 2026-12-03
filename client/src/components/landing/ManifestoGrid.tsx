import React from 'react';

interface ManifestoGridProps {
  totalVolumes: number;
}

export const ManifestoGrid: React.FC<ManifestoGridProps> = ({ totalVolumes }) => {
  return (
    <section className="divide-y divide-stone-300/80 dark:divide-obsidian-border">
      <div
        id="nature"
        className="grid grid-cols-1 gap-6 py-16 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-stone-300/80 lg:py-24 dark:lg:divide-obsidian-border"
      >
        <div className="lg:col-span-4 lg:pr-10">
          <p className="swiss-index lg:sticky lg:top-24">01 / NATURE</p>
        </div>
        <div className="lg:col-span-8 lg:pl-12">
          <p className="max-w-[62ch] text-base leading-[1.7] text-ink dark:text-[#F2EFE9]">
            AthenaLib is a structured catalogue, loan ledger, and reading room built for historical
            scholarship. It treats every volume as a permanent bibliographic record rather than
            disposable content.
          </p>
        </div>
      </div>

      <div
        id="manner"
        className="grid grid-cols-1 gap-6 py-16 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-stone-300/80 lg:py-24 dark:lg:divide-obsidian-border"
      >
        <div className="lg:col-span-4 lg:pr-10">
          <p className="swiss-index lg:sticky lg:top-24">02 / MANNER</p>
        </div>
        <div className="lg:col-span-8 lg:pl-12">
          <p className="max-w-[62ch] text-base leading-[1.7] text-ink dark:text-[#F2EFE9]">
            Quiet, structured, and edition-faithful. Typography stays calm, call numbers align in
            tabular monospace, and reservations or loans resolve deterministically without visual
            noise or editorial intrusion.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 py-16 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-stone-300/80 lg:py-24 dark:lg:divide-obsidian-border">
        <div className="lg:col-span-4 lg:pr-10">
          <p className="swiss-index lg:sticky lg:top-24">03 / ARCHITECTURE</p>
        </div>
        <div className="lg:col-span-8 lg:pl-12">
          <p className="max-w-[62ch] text-base leading-[1.7] text-ink dark:text-[#F2EFE9]">
            Wisdom organizes {totalVolumes} editions by era, region, and tradition. Order governs
            atomic checkouts and conflict-free study rooms. Craft preserves reviews and personal
            syllabi inside a distraction-free folio view.
          </p>
        </div>
      </div>

      <div
        id="reading"
        className="grid grid-cols-1 gap-6 py-16 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-stone-300/80 lg:py-24 dark:lg:divide-obsidian-border"
      >
        <div className="lg:col-span-4 lg:pr-10">
          <p className="swiss-index lg:sticky lg:top-24">04 / READING</p>
        </div>
        <div className="space-y-8 lg:col-span-8 lg:pl-12">
          <p className="max-w-[62ch] text-base leading-[1.7] text-ink dark:text-[#F2EFE9]">
            Deep reading of curated historical and ancient works is an antidote to fragmented
            scrolling. Texts that have survived the Lindy filter across centuries carry ideas,
            language, and human dilemmas refined by time rather than passing novelty.
          </p>

          <div className="grid grid-cols-1 border-l border-t border-[var(--hairline-rule)] sm:grid-cols-2">
            <div className="border-b border-r border-[var(--hairline-rule)] p-5">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                04.1 · NEURAL PLASTICITY &amp; FOCUS
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                Complex syntax and unfamiliar phrasing activate autobiographical memory and
                executive working memory, reversing skim-reading atrophy and rebuilding sustained
                attention.
              </p>
            </div>

            <div className="border-b border-r border-[var(--hairline-rule)] p-5">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                04.2 · COGNITIVE EMPATHY
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                Inhabiting characters and historians from distant eras exercises Theory of Mind,
                deepening social perception and perspective-taking beyond modern echo chambers.
              </p>
            </div>

            <div className="border-b border-r border-[var(--hairline-rule)] p-5">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                04.3 · STRESS REDUCTION
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                Slow, immersive prose acts as an active anxiety brake—research shows six minutes
                of deep reading lowers heart rate and reduces stress levels by up to 68%.
              </p>
            </div>

            <div className="border-b border-r border-[var(--hairline-rule)] p-5">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                04.4 · COGNITIVE RESERVE
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                Sustained engagement with demanding literature builds lifelong cognitive reserve;
                longitudinal Yale research links regular book reading with measurably longer life.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
