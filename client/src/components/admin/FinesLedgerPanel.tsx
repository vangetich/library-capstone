import React, { useState } from 'react';
import { Check, X } from 'lucide-react';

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
      <div className="athena-card p-10 text-center font-mono text-xs text-[var(--ink-secondary)]">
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
        <span className="tabular-mono font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
          {filtered.length} RECORDS
        </span>
      </div>

      {/* Ledger Table */}
      <div className="athena-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center font-mono text-xs text-[var(--ink-secondary)]">
            No overdue fines recorded in this view. All active loans are within schedule.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--hairline-rule)] bg-surface/40 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Member</th>
                  <th className="px-5 py-3.5 font-medium">Volume</th>
                  <th className="px-5 py-3.5 font-medium">Days Late</th>
                  <th className="px-5 py-3.5 font-medium">Fine (KES)</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 text-right font-medium">Settlement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-rule)]">
                {filtered.map((fine) => (
                  <tr key={fine.id} className="transition-colors hover:bg-surface/40">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[var(--ink-primary)]">{fine.user.name}</p>
                      <p className="font-mono text-[11px] text-[var(--ink-secondary)]">
                        {fine.user.email}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-serif text-base text-[var(--ink-primary)]">
                        {fine.borrowRequest.book.title}
                      </p>
                      {fine.borrowRequest.dueDate && (
                        <p className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                          Due {new Date(fine.borrowRequest.dueDate).toLocaleDateString()}
                        </p>
                      )}
                    </td>
                    <td className="tabular-mono px-5 py-3.5 font-mono text-xs text-[var(--ink-primary)]">
                      {fine.daysLate}d × KES {fine.dailyRateKes}
                    </td>
                    <td className="tabular-mono px-5 py-3.5 font-mono text-xs font-medium text-[var(--oxblood)]">
                      KES {fine.amountKes.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
                          fine.status === 'UNPAID'
                            ? 'text-[var(--oxblood)]'
                            : fine.status === 'PAID'
                            ? 'text-[var(--accent-olive)]'
                            : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        {fine.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {fine.status === 'UNPAID' ? (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            disabled={settlingId === fine.id}
                            onClick={() => handleAction(fine.id, 'PAID')}
                            className="athena-btn-primary h-8 gap-1 px-3 text-[11px]"
                          >
                            <Check strokeWidth={1.25} className="h-3.5 w-3.5" />
                            Mark Paid
                          </button>
                          <button
                            type="button"
                            disabled={settlingId === fine.id}
                            onClick={() => handleAction(fine.id, 'WAIVED')}
                            className="swiss-btn-ghost h-8 gap-1 px-2.5 text-[11px]"
                          >
                            <X strokeWidth={1.25} className="h-3.5 w-3.5" />
                            Waive
                          </button>
                        </div>
                      ) : (
                        <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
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
        )}
      </div>
    </div>
  );
};
