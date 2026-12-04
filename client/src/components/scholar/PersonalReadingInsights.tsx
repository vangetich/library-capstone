import React from 'react';
import { BarChart3, Clock, Compass, Sparkles } from 'lucide-react';
import { MembershipStatus } from '../../types';

interface ReadingDeskBook {
  bookId: string;
  title: string;
  author: string;
  category: string;
  currentPage: number;
  totalPages: number;
  percentComplete: number;
}

interface CategoryStat {
  category: string;
  count: number;
}

interface PersonalReadingInsightsProps {
  pagesReadThisMonth: number;
  streakDays: number;
  earnedBadgesCount: number;
  booksExplored: number;
  currentReading: ReadingDeskBook[];
  categoryBreakdown: CategoryStat[];
  membershipStatus?: MembershipStatus;
  trialDaysRemaining?: number;
}

function classifyArchiveBucket(category: string): string {
  const c = category.toLowerCase();
  if (c.includes('african') || c.includes('africa')) return 'African Heritage & Arts';
  if (c.includes('classic') || c.includes('literature')) return 'Classics & Literature';
  if (c.includes('history') || c.includes('philosophy')) return 'History & Philosophy';
  return 'Science, Tech & Design';
}

export const PersonalReadingInsights: React.FC<PersonalReadingInsightsProps> = ({
  pagesReadThisMonth,
  streakDays,
  earnedBadgesCount,
  booksExplored,
  currentReading,
  categoryBreakdown,
  membershipStatus,
  trialDaysRemaining = 0,
}) => {
  // Estimate weekly pace based on day of month (min 1 week elapsed for stable projection)
  const dayOfMonth = Math.max(7, new Date().getDate());
  const weeksElapsed = dayOfMonth / 7;
  const pagesPerWeek = Math.max(10, Math.round(pagesReadThisMonth / weeksElapsed));

  // Aggregate personal archive balance across 4 pillars
  const pillarMap = new Map<string, number>([
    ['African Heritage & Arts', 0],
    ['Classics & Literature', 0],
    ['History & Philosophy', 0],
    ['Science, Tech & Design', 0],
  ]);

  for (const item of categoryBreakdown) {
    const bucket = classifyArchiveBucket(item.category);
    pillarMap.set(bucket, (pillarMap.get(bucket) || 0) + item.count);
  }

  const pillars = Array.from(pillarMap.entries()).map(([label, count]) => ({ label, count }));
  const totalPillarCount = Math.max(
    1,
    pillars.reduce((s, p) => s + p.count, 0)
  );

  const forecastedBooks = currentReading
    .filter((b) => b.totalPages > 0 && b.currentPage < b.totalPages)
    .slice(0, 3)
    .map((b) => {
      const remainingPages = Math.max(1, b.totalPages - b.currentPage);
      const weeksToFinish = Math.max(1, Math.ceil(remainingPages / pagesPerWeek));
      return {
        ...b,
        remainingPages,
        weeksToFinish,
      };
    });

  return (
    <section
      aria-label="Personal Reading Analytics and Pace Forecast"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--hairline-rule)] pb-3">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            <BarChart3 strokeWidth={1.5} className="h-3.5 w-3.5 text-[var(--accent-olive)]" />
            PERSONAL READING ANALYTICS · PRIVATE TO YOU
          </p>
          <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
            Reading Pace &amp; Archive Balance
          </h2>
        </div>
        <span className="tabular-mono font-mono text-xs text-[var(--ink-secondary)]">
          EST. PACE: ~{pagesPerWeek} PAGES / WEEK
        </span>
      </div>

      {/* 14-Day Trial Momentum Recap (Shown only during Free Trial) */}
      {membershipStatus === 'TRIAL' && (
        <div className="border border-[var(--accent-olive)]/50 bg-[var(--accent-olive)]/[0.05] p-5">
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
            <Sparkles strokeWidth={1.5} className="h-3.5 w-3.5" />
            14-DAY TRIAL HABIT MOMENTUM · {trialDaysRemaining} DAY(S) REMAINING
          </p>
          <p className="mt-1.5 text-sm text-[var(--ink-primary)]">
            So far during your trial, you have explored{' '}
            <strong className="font-mono">{booksExplored}</strong> volume(s), logged{' '}
            <strong className="font-mono">{pagesReadThisMonth}</strong> page(s), built a{' '}
            <strong className="font-mono">{streakDays}-day</strong> streak, and unlocked{' '}
            <strong className="font-mono">{earnedBadgesCount}</strong> archival seal(s).
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Reading Pace & Finish Forecast */}
        <div className="athena-card p-6">
          <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              <Clock strokeWidth={1.5} className="h-3.5 w-3.5 text-[var(--accent-ochre)]" />
              COMPLETION FORECAST
            </span>
            <span className="tabular-mono font-mono text-[11px] text-[var(--ink-primary)]">
              ~{pagesPerWeek} pp/wk
            </span>
          </div>

          {forecastedBooks.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Log your current and total pages on any book in your Current Reading Desk to see a
              personalized completion timeline here.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {forecastedBooks.map((book) => (
                <div
                  key={book.bookId}
                  className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-serif text-lg text-[var(--ink-primary)]">
                        {book.title}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
                        {book.remainingPages} pages remaining ({book.percentComplete}%)
                      </p>
                    </div>
                    <span className="tabular-mono shrink-0 border border-[var(--accent-olive)]/50 px-2 py-0.5 font-mono text-[10px] text-[var(--accent-olive)]">
                      ~{book.weeksToFinish} WK{book.weeksToFinish === 1 ? '' : 'S'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Personal Archive Diversity Balance */}
        <div className="athena-card p-6">
          <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              <Compass strokeWidth={1.5} className="h-3.5 w-3.5 text-[var(--accent-olive)]" />
              ARCHIVE EXPLORATION BALANCE
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
              4 PILLARS
            </span>
          </div>

          <div className="mt-4 space-y-3.5">
            {pillars.map((pillar) => {
              const pct = Math.round((pillar.count / totalPillarCount) * 100);
              return (
                <div key={pillar.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-sans text-[var(--ink-primary)]">{pillar.label}</span>
                    <span className="tabular-mono font-mono text-[11px] text-[var(--ink-secondary)]">
                      {pillar.count} vol{pillar.count === 1 ? '' : 's'} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full bg-[var(--canvas-secondary)]">
                    <div
                      className="h-full bg-[var(--accent-olive)] transition-all duration-300"
                      style={{ width: `${Math.max(pillar.count > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
