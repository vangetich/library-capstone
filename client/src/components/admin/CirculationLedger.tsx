import { useMemo, useRef, useState, KeyboardEvent } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import { resolveEraBinding } from '../../lib/era-bindings';

export type CirculationStatus = 'active' | 'due_soon' | 'overdue' | 'returned';
export type CirculationFilter = 'all' | CirculationStatus;

export interface CirculationRecord {
  id: string;
  /** Monospace transaction code, e.g., "LN-0412" */
  loanCode: string;
  bookTitle: string;
  bookAuthor: string;
  callNumber?: string;
  /** Optional Era string to display the matching 3px Loeb/Oxford cloth swatch */
  era?: string;
  patronName: string;
  /** e.g., "MEM-0194" or patron email */
  patronIdentifier: string;
  /** Display date or ISO string (YYYY-MM-DD) */
  checkedOutAt: string;
  dueAt: string;
  returnedAt?: string;
  status: CirculationStatus;
}

interface CirculationLedgerProps {
  records: CirculationRecord[];
  /** Optional controlled filter (lets ArchivalMetricStrip drive the ledger) */
  statusFilter?: CirculationFilter;
  onStatusFilterChange?: (next: CirculationFilter) => void;
  selectedRecordId?: string | null;
  /** Currently mutating loan ID so action controls disable cleanly */
  processingId?: string | null;
  onInspect?: (record: CirculationRecord) => void;
  onMarkReturned?: (record: CirculationRecord) => void;
  onRenewLoan?: (record: CirculationRecord) => void;
  isLoading?: boolean;
}

type SortKey = 'dueAt' | 'loanCode' | 'bookTitle' | 'patronName' | 'status';
type SortDir = 'asc' | 'desc';

const STATUS_META: Record<
  CirculationStatus,
  { label: string; squareClass: string; textClass: string; priority: number }
> = {
  overdue: {
    label: 'OVERDUE',
    squareClass: 'bg-[var(--accent-oxblood)]',
    textClass: 'text-[var(--accent-oxblood)]',
    priority: 1,
  },
  due_soon: {
    label: 'DUE SOON',
    squareClass: 'bg-[var(--accent-ochre)]',
    textClass: 'text-[var(--ink-primary)]',
    priority: 2,
  },
  active: {
    label: 'ACTIVE',
    squareClass: 'bg-[var(--accent-olive)]',
    textClass: 'text-[var(--ink-secondary)]',
    priority: 3,
  },
  returned: {
    label: 'RETURNED',
    squareClass: 'border border-[var(--ink-secondary)] bg-transparent',
    textClass: 'text-[var(--ink-secondary)]',
    priority: 4,
  },
};

const FILTER_TABS: { id: CirculationFilter; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'active', label: 'ACTIVE' },
  { id: 'due_soon', label: 'DUE SOON' },
  { id: 'overdue', label: 'OVERDUE' },
  { id: 'returned', label: 'RETURNED' },
];

function StatusBadge({ status }: { status: CirculationStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.1em] ${meta.textClass}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 ${meta.squareClass}`} />
      <span>{meta.label}</span>
    </span>
  );
}

function ColumnSortButton({
  label,
  column,
  activeColumn,
  direction,
  onToggle,
}: {
  label: string;
  column: SortKey;
  activeColumn: SortKey;
  direction: SortDir;
  onToggle: (key: SortKey) => void;
}) {
  const active = activeColumn === column;
  return (
    <button
      type="button"
      onClick={() => onToggle(column)}
      aria-sort={active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
        active
          ? 'font-medium text-[var(--ink-primary)]'
          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
      }`}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`w-2 text-center ${active ? 'text-[var(--accent-olive)]' : 'opacity-0'}`}
      >
        {direction === 'asc' ? '↑' : '↓'}
      </span>
    </button>
  );
}

function LedgerSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading circulation records"
      className="divide-y divide-[var(--hairline-rule)]"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className="grid grid-cols-12 items-center gap-4 px-6 py-4 md:px-8">
          <div className="col-span-2 h-3 animate-pulse bg-[var(--canvas-secondary)] md:col-span-1" />
          <div className="col-span-6 space-y-2 md:col-span-4">
            <div className="h-4 w-3/4 animate-pulse bg-[var(--canvas-secondary)]" />
            <div className="h-2.5 w-1/2 animate-pulse bg-[var(--canvas-secondary)]" />
          </div>
          <div className="hidden h-3 animate-pulse bg-[var(--canvas-secondary)] md:col-span-2 md:block" />
          <div className="hidden h-3 animate-pulse bg-[var(--canvas-secondary)] md:col-span-2 md:block" />
          <div className="col-span-4 h-3 animate-pulse bg-[var(--canvas-secondary)] md:col-span-3" />
        </div>
      ))}
    </div>
  );
}

export function CirculationLedger({
  records,
  statusFilter,
  onStatusFilterChange,
  selectedRecordId = null,
  processingId = null,
  onInspect,
  onMarkReturned,
  onRenewLoan,
  isLoading = false,
}: CirculationLedgerProps) {
  const [internalFilter, setInternalFilter] = useState<CirculationFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('status');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const activeFilter = statusFilter ?? internalFilter;

  function handleFilterChange(next: CirculationFilter) {
    if (onStatusFilterChange) {
      onStatusFilterChange(next);
    } else {
      setInternalFilter(next);
    }
  }

  function handleSortToggle(nextKey: SortKey) {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(nextKey);
      setSortDir('asc');
    }
  }

  const counts = useMemo(() => {
    const map: Record<CirculationFilter, number> = {
      all: records.length,
      active: 0,
      due_soon: 0,
      overdue: 0,
      returned: 0,
    };
    for (const r of records) {
      map[r.status] += 1;
    }
    return map;
  }, [records]);

  const visibleRecords = useMemo(() => {
    const filtered =
      activeFilter === 'all' ? records : records.filter((r) => r.status === activeFilter);

    const mult = sortDir === 'asc' ? 1 : -1;

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'loanCode':
          return a.loanCode.localeCompare(b.loanCode) * mult;
        case 'bookTitle':
          return a.bookTitle.localeCompare(b.bookTitle) * mult;
        case 'patronName':
          return a.patronName.localeCompare(b.patronName) * mult;
        case 'dueAt':
          return a.dueAt.localeCompare(b.dueAt) * mult;
        case 'status':
        default: {
          const priDiff = STATUS_META[a.status].priority - STATUS_META[b.status].priority;
          if (priDiff !== 0) return priDiff * mult;
          return a.dueAt.localeCompare(b.dueAt);
        }
      }
    });
  }, [records, activeFilter, sortKey, sortDir]);

  function handleRowKeyDown(
    e: KeyboardEvent<HTMLDivElement>,
    index: number,
    record: CirculationRecord
  ) {
    if ((e.target as HTMLElement).tagName === 'BUTTON') return;

    if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'J') {
      e.preventDefault();
      const next = visibleRecords[Math.min(index + 1, visibleRecords.length - 1)];
      if (next) rowRefs.current[next.id]?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'K') {
      e.preventDefault();
      const prev = visibleRecords[Math.max(index - 1, 0)];
      if (prev) rowRefs.current[prev.id]?.focus();
    } else if (e.key === 'Enter' && onInspect) {
      e.preventDefault();
      onInspect(record);
    }
  }

  return (
    <div className="border-b border-[var(--hairline-rule)] bg-[var(--canvas-primary)]">
      {/* Ledger Tab & Counter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/35 px-6 py-3 md:px-8">
        <div
          role="tablist"
          aria-label="Filter circulation ledger by status"
          className="flex flex-wrap items-center gap-6"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab.id;
            const isOverdueTab = tab.id === 'overdue' && counts.overdue > 0;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleFilterChange(tab.id)}
                className={`inline-flex items-baseline gap-2 pb-1 font-mono text-[11px] tracking-[0.12em] transition-colors ${
                  isActive
                    ? 'border-b border-[var(--accent-olive)] font-medium text-[var(--ink-primary)]'
                    : 'border-b border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] tabular-nums ${
                    isOverdueTab ? 'text-[var(--accent-oxblood)]' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)] lg:inline">
          J / K Navigate · ↵ Inspect
        </span>
      </div>

      {/* Desktop Column Headers */}
      <div className="hidden grid-cols-12 items-center gap-4 border-b border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/55 px-8 py-2.5 md:grid">
        <div className="col-span-1">
          <ColumnSortButton
            label="LOAN"
            column="loanCode"
            activeColumn={sortKey}
            direction={sortDir}
            onToggle={handleSortToggle}
          />
        </div>
        <div className="col-span-4">
          <ColumnSortButton
            label="VOLUME"
            column="bookTitle"
            activeColumn={sortKey}
            direction={sortDir}
            onToggle={handleSortToggle}
          />
        </div>
        <div className="col-span-2">
          <ColumnSortButton
            label="READER"
            column="patronName"
            activeColumn={sortKey}
            direction={sortDir}
            onToggle={handleSortToggle}
          />
        </div>
        <div className="col-span-2">
          <ColumnSortButton
            label="DUE DATE"
            column="dueAt"
            activeColumn={sortKey}
            direction={sortDir}
            onToggle={handleSortToggle}
          />
        </div>
        <div className="col-span-1">
          <ColumnSortButton
            label="STATE"
            column="status"
            activeColumn={sortKey}
            direction={sortDir}
            onToggle={handleSortToggle}
          />
        </div>
        <div className="col-span-2 text-right font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
          ACTIONS
        </div>
      </div>

      {/* Body: Loading / Empty / Hairline Rows */}
      {isLoading ? (
        <LedgerSkeleton />
      ) : visibleRecords.length === 0 ? (
        <div className="px-6 py-16 md:px-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            CIRCULATION REGISTER / CLEAR
          </p>
          <p className="mt-2 max-w-[46ch] font-serif text-2xl leading-snug text-[var(--ink-primary)]">
            {activeFilter === 'overdue'
              ? 'No overdue volumes recorded in this ledger.'
              : 'No circulation entries match the selected state.'}
          </p>
          {activeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => handleFilterChange('all')}
              className="mt-4 border border-[var(--hairline-rule)] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:bg-[var(--ink-primary)] hover:text-[var(--canvas-primary)]"
            >
              View All Loans
            </button>
          )}
        </div>
      ) : (
        <div role="list" aria-label="Circulation records" className="divide-y divide-[var(--hairline-rule)]">
          {visibleRecords.map((record, idx) => {
            const isSelected = selectedRecordId === record.id;
            const isBusy = processingId === record.id;
            const isClosed = record.status === 'returned';
            const isOverdue = record.status === 'overdue';
            const eraSwatch = record.era ? resolveEraBinding(record.era).bg : null;

            return (
              <div
                key={record.id}
                ref={(el) => {
                  rowRefs.current[record.id] = el;
                }}
                role="listitem"
                tabIndex={0}
                onKeyDown={(e) => handleRowKeyDown(e, idx, record)}
                onClick={() => onInspect?.(record)}
                className={`group relative grid grid-cols-1 gap-2 px-6 py-4 transition-colors duration-150 md:grid-cols-12 md:items-center md:gap-4 md:px-8 ${
                  onInspect ? 'cursor-pointer' : ''
                } ${
                  isSelected
                    ? 'bg-[var(--canvas-secondary)]'
                    : 'hover:bg-[var(--canvas-secondary)]/60'
                }`}
              >
                {/* Left 2px indicator: Oxblood for overdue, Olive for selected */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-[2px] transition-opacity ${
                    isSelected
                      ? 'bg-[var(--accent-olive)] opacity-100'
                      : isOverdue
                      ? 'bg-[var(--accent-oxblood)] opacity-80'
                      : 'bg-[var(--ink-primary)] opacity-0 group-hover:opacity-25'
                  }`}
                />

                {/* Col 1: Loan Code & Mobile Status */}
                <div className="flex items-center justify-between md:col-span-1 md:block">
                  <span className="font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                    {record.loanCode}
                  </span>
                  <div className="md:hidden">
                    <StatusBadge status={record.status} />
                  </div>
                </div>

                {/* Col 2–5: Volume Title (Serif) & Author */}
                <div className="min-w-0 md:col-span-4">
                  <div className="flex items-center gap-2">
                    {eraSwatch && (
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-[3px] shrink-0"
                        style={{ backgroundColor: eraSwatch }}
                        title={record.era}
                      />
                    )}
                    <p className="truncate font-serif text-[21px] leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
                      {record.bookTitle}
                    </p>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[var(--ink-secondary)]">
                    {record.bookAuthor}
                    {record.callNumber && (
                      <span className="ml-2 font-mono text-[10px] tabular-nums">
                        · {record.callNumber}
                      </span>
                    )}
                  </p>
                </div>

                {/* Col 6–7: Reader */}
                <div className="min-w-0 md:col-span-2">
                  <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                    {record.patronName}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] tabular-nums text-[var(--ink-secondary)]">
                    {record.patronIdentifier}
                  </p>
                </div>

                {/* Col 8–9: Due / Return Date */}
                <div className="flex items-center justify-between gap-3 md:col-span-2 md:block">
                  <p
                    className={`font-mono text-xs tabular-nums ${
                      isOverdue
                        ? 'font-medium text-[var(--accent-oxblood)]'
                        : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {isClosed && record.returnedAt ? record.returnedAt : record.dueAt}
                  </p>
                  <p className="font-mono text-[10px] tabular-nums text-[var(--ink-secondary)] md:mt-0.5">
                    {isClosed ? `OUT ${record.checkedOutAt}` : `ISSUED ${record.checkedOutAt}`}
                  </p>
                </div>

                {/* Col 10: Desktop Quiet Geometric Status */}
                <div className="hidden md:col-span-1 md:block">
                  <StatusBadge status={record.status} />
                </div>

                {/* Col 11–12: Quiet Inline Actions */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-2 flex items-center justify-start gap-2 border-t border-[var(--hairline-rule)] pt-2.5 md:col-span-2 md:mt-0 md:justify-end md:border-t-0 md:pt-0"
                >
                  {!isClosed && onMarkReturned && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onMarkReturned(record)}
                      className="inline-flex items-center gap-1 border border-[var(--hairline-rule)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] transition-colors duration-150 group-hover:border-[var(--ink-primary)]/40 group-hover:text-[var(--ink-primary)] hover:!border-[var(--ink-primary)] hover:!bg-[var(--ink-primary)] hover:!text-[var(--canvas-primary)] disabled:opacity-40"
                    >
                      <Check className="h-3 w-3" strokeWidth={1.25} />
                      {isBusy ? 'Saving' : 'Return'}
                    </button>
                  )}

                  {!isClosed && onRenewLoan && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRenewLoan(record)}
                      title="Extend loan due date"
                      className="inline-flex items-center gap-1 border border-[var(--hairline-rule)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] disabled:opacity-40"
                    >
                      <RotateCcw className="h-3 w-3" strokeWidth={1.25} />
                      <span className="sr-only sm:not-sr-only">Renew</span>
                    </button>
                  )}

                  {onInspect && (
                    <button
                      type="button"
                      onClick={() => onInspect(record)}
                      aria-label={`Inspect loan ${record.loanCode}`}
                      className="ml-auto inline-flex h-7 w-7 items-center justify-center text-[var(--ink-secondary)] transition-all duration-150 hover:text-[var(--ink-primary)] md:ml-0"
                    >
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        strokeWidth={1.25}
                      />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
