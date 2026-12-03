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
    </section>
  );
};
