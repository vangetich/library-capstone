import React from 'react';

export type MetricTone = 'default' | 'olive' | 'ochre' | 'oxblood';

export interface ArchivalMetricItem {
  id: string;
  label: string;
  value: string | number;
  /** Concise secondary context, e.g., "+12 this month" or "3.4% of stock" */
  context?: string;
  tone?: MetricTone;
  /** Optional click handler (e.g., click "Overdue" to filter the ledger below) */
  onClick?: () => void;
  active?: boolean;
}

interface ArchivalMetricStripProps {
  metrics: ArchivalMetricItem[];
  ariaLabel?: string;
}

const TONE_INDICATOR: Record<MetricTone, string> = {
  default: 'bg-[var(--ink-primary)]',
  olive: 'bg-[var(--accent-olive)]',
  ochre: 'bg-[var(--accent-ochre)]',
  oxblood: 'bg-[var(--accent-oxblood)]',
};

const TONE_VALUE_TEXT: Record<MetricTone, string> = {
  default: 'text-[var(--ink-primary)]',
  olive: 'text-[var(--ink-primary)]',
  ochre: 'text-[var(--ink-primary)]',
  oxblood: 'text-[var(--accent-oxblood)]',
};

export const ArchivalMetricStrip: React.FC<ArchivalMetricStripProps> = ({
  metrics,
  ariaLabel = 'Library operational metrics',
}) => {
  const gridCols =
    metrics.length === 3
      ? 'sm:grid-cols-3'
      : metrics.length === 2
      ? 'sm:grid-cols-2'
      : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <section
      aria-label={ariaLabel}
      className="overflow-hidden border-y border-[var(--hairline-rule)] bg-[var(--canvas-primary)]"
    >
      <div className={`-mr-px -mb-px grid grid-cols-1 ${gridCols}`}>
        {metrics.map((item) => {
          const tone = item.tone ?? 'default';
          const isInteractive = Boolean(item.onClick);
          const formattedValue =
            typeof item.value === 'number' ? item.value.toLocaleString() : item.value;

          const inner = (
            <>
              {/* Active top accent tick when used as a ledger filter */}
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-[2px] transition-opacity duration-150 ${
                  item.active ? `${TONE_INDICATOR[tone]} opacity-100` : 'opacity-0'
                }`}
              />

              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                  {item.label}
                </span>
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 ${TONE_INDICATOR[tone]}`}
                />
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-4">
                <span
                  className={`font-serif text-4xl leading-none tracking-[-0.02em] tabular-nums md:text-[44px] ${TONE_VALUE_TEXT[tone]}`}
                >
                  {formattedValue}
                </span>
              </div>

              {item.context && (
                <p className="mt-3 truncate font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                  {item.context}
                </p>
              )}
            </>
          );

          const baseClasses = `relative flex flex-col justify-between border-r border-b border-[var(--hairline-rule)] px-6 py-5 text-left transition-colors duration-150 md:px-7 md:py-6 ${
            item.active ? 'bg-[var(--canvas-secondary)]/70' : ''
          }`;

          if (isInteractive) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                aria-pressed={item.active}
                className={`${baseClasses} hover:bg-[var(--canvas-secondary)]/65`}
              >
                {inner}
              </button>
            );
          }

          return (
            <div key={item.id} className={baseClasses}>
              {inner}
            </div>
          );
        })}
      </div>
    </section>
  );
};
