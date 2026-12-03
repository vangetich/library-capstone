import React, { useState } from 'react';

export interface AdminFineRecord {
  id: string;
  daysLate: number;
  dailyRateKes: number;
  amountKes: number;
  status: 'UNPAID' | 'PAID' | 'WAIVED';
  settledAt?: string | null;
  note?: string | null;
  user: {
    id: string;
    name: string;
    email: string;
  };
  borrowRequest: {
    id: string;
    status: string;
    dueDate?: string | null;
    returnDate?: string | null;
    book: {
      id: string;
      title: string;
      author: string;
    };
  };
}

export interface AdminFinesPayload {
  dailyRateKes: number;
  totalOutstandingKes: number;
  totalCollectedKes: number;
  unpaidCount: number;
  fines: AdminFineRecord[];
}

interface FinesLedgerPanelProps {
  data: AdminFinesPayload | null;
  onSettleFine: (fineId: string, status: 'PAID' | 'WAIVED') => Promise<void>;
}

export const FinesLedgerPanel: React.FC<FinesLedgerPanelProps> = ({ data, onSettleFine }) => {
  const [filter, setFilter] = useState<'ALL' | 'UNPAID' | 'SETTLED'>('ALL');
  const [settlingId, setSettlingId] = useState<string | null>(null);

  if (!data) {
    return (
      <div className="border-y border-[var(--hairline-rule)] py-10 text-center font-mono text-xs text-[var(--ink-secondary)]">
        Fine ledger unavailable.
      </div>
    );
  }

  const filtered = data.fines.filter((f) => {
    if (filter === 'UNPAID') return f.status === 'UNPAID';
    if (filter === 'SETTLED') return f.status !== 'UNPAID';
    return true;
  });

  const handleAction = async (id: string, status: 'PAID' | 'WAIVED') => {
    setSettlingId(id);
    try {
      await onSettleFine(id, status);
    } finally {
      setSettlingId(null);
    }
  };

  const renderStatusSquare = (status: AdminFineRecord['status']) => {
    if (status === 'UNPAID') return 'bg-[var(--oxblood)]';
    if (status === 'PAID') return 'bg-[var(--accent-olive)]';
    return 'border border-[var(--ink-secondary)]';
  };

  return (
    <div className="space-y-6">
      {/* Fine Summary Telemetry */}
      <div className="grid grid-cols-2 divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            OUTSTANDING FINES
          </p>
          <p
            className={`tabular-mono mt-1.5 font-serif text-3xl ${
              data.totalOutstandingKes > 0 ? 'text-[var(--oxblood)]' : 'text-[var(--ink-primary)]'
            }`}
          >
            KES {data.totalOutstandingKes.toLocaleString()}
          </p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            UNPAID ACCOUNTS
          </p>
          <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--ink-primary)]">
            {data.unpaidCount}
          </p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            COLLECTED REVENUE
          </p>
          <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--accent-olive)]">
            KES {data.totalCollectedKes.toLocaleString()}
          </p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            OVERDUE TARIFF
          </p>
          <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--ink-primary)]">
            KES {data.dailyRateKes}/day
          </p>
        </div>
      </div>

      {/* Filter Strip */}
      <div className="flex items-center justify-between">
        <div className="inline-flex border border-[var(--hairline-rule)]">
          {(['ALL', 'UNPAID', 'SETTLED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`h-9 border-r border-[var(--hairline-rule)] px-3.5 font-mono text-[10px] uppercase tracking-[0.1em] last:border-r-0 ${
                filter === tab
                  ? 'bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                  : 'bg-[var(--canvas-primary)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="tabular-mono font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
          {filtered.length} RECORDS
        </span>
      </div>

      {/* Exposed Swiss Ledger */}
      {filtered.length === 0 ? (
        <div className="border-y border-[var(--hairline-rule)] py-10 text-center font-mono text-xs text-[var(--ink-secondary)]">
          No overdue fines recorded in this view. All active loans are within schedule.
        </div>
      ) : (
        <>
          {/* Mobile Collapsed Typographic Blocks */}
          <div className="divide-y divide-[var(--hairline-rule)] border-y border-[var(--hairline-rule)] md:hidden">
            {filtered.map((fine) => (
              <div key={fine.id} className="space-y-2.5 py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                    <span className={`h-1.5 w-1.5 shrink-0 ${renderStatusSquare(fine.status)}`} />
                    {fine.status}
                  </span>
                  <span className="tabular-mono font-mono text-xs font-medium text-[var(--oxblood)]">
                    KES {fine.amountKes.toLocaleString()}
                  </span>
                </div>
                <div>
                  <p className="font-serif text-lg leading-snug tracking-[-0.015em] text-[var(--ink-primary)]">
                    {fine.borrowRequest.book.title}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {fine.user.name} · {fine.user.email}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                    {fine.daysLate}D × KES {fine.dailyRateKes}
                  </span>
                  {fine.status === 'UNPAID' && (
                    <div className="inline-flex divide-x divide-[var(--hairline-rule)] border border-[var(--hairline-rule)]">
                      <button
                        type="button"
                        disabled={settlingId === fine.id}
                        onClick={() => handleAction(fine.id, 'PAID')}
                        className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-olive)] hover:bg-[var(--canvas-secondary)]"
                      >
                        Mark Paid
                      </button>
                      <button
                        type="button"
                        disabled={settlingId === fine.id}
                        onClick={() => handleAction(fine.id, 'WAIVED')}
                        className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] hover:bg-[var(--canvas-secondary)] hover:text-[var(--ink-primary)]"
                      >
                        Waive
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Ledger Table */}
          <div className="hidden border-y border-[var(--hairline-rule)] md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--hairline-rule)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                <tr>
                  <th className="py-3.5 pr-4 font-medium">Member</th>
                  <th className="px-4 py-3.5 font-medium">Volume</th>
                  <th className="px-4 py-3.5 font-medium">Days Late</th>
                  <th className="px-4 py-3.5 font-medium">Fine (KES)</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="py-3.5 pl-4 text-right font-medium">Settlement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-rule)]">
                {filtered.map((fine) => (
                  <tr
                    key={fine.id}
                    className="group min-h-[56px] transition-colors duration-150 hover:bg-[var(--canvas-secondary)]"
                  >
                    <td className="py-3.5 pr-4">
                      <p className="font-sans font-medium text-[var(--ink-primary)]">
                        {fine.user.name}
                      </p>
                      <p className="font-sans text-xs text-[var(--ink-secondary)]">
                        {fine.user.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-serif text-lg leading-snug tracking-[-0.015em] text-[var(--ink-primary)]">
                        {fine.borrowRequest.book.title}
                      </p>
                      {fine.borrowRequest.dueDate && (
                        <p className="tabular-mono font-mono text-[10px] text-[var(--oxblood)]">
                          DUE {new Date(fine.borrowRequest.dueDate).toLocaleDateString()}
                        </p>
                      )}
                    </td>
                    <td className="tabular-mono px-4 py-3.5 font-mono text-xs text-[var(--ink-secondary)]">
                      {fine.daysLate}D × KES {fine.dailyRateKes}
                    </td>
                    <td className="tabular-mono px-4 py-3.5 font-mono text-xs font-medium text-[var(--oxblood)]">
                      KES {fine.amountKes.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                        <span className={`h-1.5 w-1.5 shrink-0 ${renderStatusSquare(fine.status)}`} />
                        {fine.status}
                      </span>
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      {fine.status === 'UNPAID' ? (
                        <div className="inline-flex divide-x divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] opacity-80 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            disabled={settlingId === fine.id}
                            onClick={() => handleAction(fine.id, 'PAID')}
                            className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-olive)] transition-colors hover:bg-[var(--canvas-primary)]"
                          >
                            Mark Paid
                          </button>
                          <button
                            type="button"
                            disabled={settlingId === fine.id}
                            onClick={() => handleAction(fine.id, 'WAIVED')}
                            className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--canvas-primary)] hover:text-[var(--ink-primary)]"
                          >
                            Waive
                          </button>
                        </div>
                      ) : (
                        <span className="tabular-mono font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                          {fine.settledAt
                            ? `Settled ${new Date(fine.settledAt).toLocaleDateString()}`
                            : 'Settled'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
