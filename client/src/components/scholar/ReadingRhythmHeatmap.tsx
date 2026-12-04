import React, { useEffect, useState } from 'react';
import { CalendarDays, Target } from 'lucide-react';

export interface ActivityHeatmapCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3;
}

interface ReadingRhythmHeatmapProps {
  cells?: ActivityHeatmapCell[];
  pagesReadThisMonth: number;
  streakDays: number;
  userId?: string;
}

const LEVEL_CLASS: Record<0 | 1 | 2 | 3, string> = {
  0: 'bg-[var(--canvas-secondary)] border-[var(--hairline-rule)]/70',
  1: 'bg-[var(--accent-olive)]/30 border-[var(--accent-olive)]/40',
  2: 'bg-[var(--accent-olive)]/65 border-[var(--accent-olive)]/70',
  3: 'bg-[var(--accent-olive)] border-[var(--accent-olive)]',
};

export const ReadingRhythmHeatmap: React.FC<ReadingRhythmHeatmapProps> = ({
  cells = [],
  pagesReadThisMonth,
  streakDays,
  userId = 'default',
}) => {
  const goalKey = `athena_monthly_pages_goal_${userId}`;
  const [monthlyGoal, setMonthlyGoal] = useState<number>(() => {
    try {
      const saved = Number.parseInt(localStorage.getItem(goalKey) || '300', 10);
      return Number.isNaN(saved) || saved < 50 ? 300 : saved;
    } catch {
      return 300;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(goalKey, String(monthlyGoal));
    } catch {
      // Ignore storage errors
    }
  }, [goalKey, monthlyGoal]);

  if (cells.length === 0) return null;

  const activeDays = cells.filter((c) => c.count > 0).length;
  const goalPct = Math.min(100, Math.round((pagesReadThisMonth / Math.max(1, monthlyGoal)) * 100));

  // Group 84 days into 12 weekly columns of 7 days
  const weeks: ActivityHeatmapCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  return (
    <section
      aria-label="Reading Rhythm Heatmap and Monthly Goal"
      className="athena-card grid grid-cols-1 gap-6 p-6 lg:grid-cols-3"
    >
      {/* 12-Week Archival Reading Rhythm */}
      <div className="lg:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--hairline-rule)] pb-3">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              <CalendarDays strokeWidth={1.5} className="h-3.5 w-3.5 text-[var(--accent-olive)]" />
              12-WEEK READING RHYTHM
            </p>
            <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
              Library Activity Ledger
            </h2>
          </div>
          <span className="tabular-mono font-mono text-xs text-[var(--ink-secondary)]">
            {activeDays} ACTIVE DAY{activeDays === 1 ? '' : 'S'} · {streakDays}D STREAK
          </span>
        </div>

        <div className="mt-4 overflow-x-auto pb-1">
          <div
            className="inline-flex gap-1.5"
            role="img"
            aria-label={`Reading rhythm over the last 12 weeks: ${activeDays} active days`}
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1.5">
                {week.map((cell) => (
                  <div
                    key={cell.date}
                    title={`${cell.date}: ${cell.count} archival ${
                      cell.count === 1 ? 'activity' : 'activities'
                    }`}
                    className={`h-3.5 w-3.5 border transition-colors ${LEVEL_CLASS[cell.level]}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
          <span>12 WEEKS AGO</span>
          <div className="flex items-center gap-1.5">
            <span>LESS</span>
            {([0, 1, 2, 3] as const).map((lvl) => (
              <span key={lvl} className={`inline-block h-3 w-3 border ${LEVEL_CLASS[lvl]}`} />
            ))}
            <span>MORE</span>
          </div>
          <span>TODAY</span>
        </div>
      </div>

      {/* Customizable Monthly Reading Goal */}
      <div className="flex flex-col justify-between border-t border-[var(--hairline-rule)] pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            <Target strokeWidth={1.5} className="h-3.5 w-3.5 text-[var(--accent-ochre)]" />
            PERSONAL MONTHLY GOAL
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="tabular-mono font-serif text-3xl text-[var(--ink-primary)]">
              {pagesReadThisMonth}
              <span className="text-lg text-[var(--ink-secondary)]"> / {monthlyGoal}</span>
            </span>
            <span className="tabular-mono font-mono text-xs font-medium text-[var(--accent-olive)]">
              {goalPct}%
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
            Pages Logged This Month
          </p>

          <div className="mt-3 h-2 w-full border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]">
            <div
              className="h-full bg-[var(--accent-olive)] transition-all duration-300"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor="monthly-pages-goal"
            className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
          >
            <span>Adjust Monthly Target</span>
            <span className="tabular-mono text-[var(--ink-primary)]">{monthlyGoal} pp</span>
          </label>
          <input
            id="monthly-pages-goal"
            type="range"
            min={50}
            max={1500}
            step={25}
            value={monthlyGoal}
            onChange={(e) => setMonthlyGoal(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--accent-olive)]"
          />
        </div>
      </div>
    </section>
  );
};
