import React, { useMemo, useState } from 'react';
import { Award, Pin, PinOff, Sparkles } from 'lucide-react';
import { BadgeSeal, BadgeTier, getTierBadgeClass } from './BadgeSeal';

export interface GamifiedBadgeItem {
  id: string;
  code: string;
  name: string;
  description: string;
  category: string;
  tier?: BadgeTier;
  xpBonus?: number;
  unit?: string;
  progressCurrent?: number;
  progressTarget?: number;
  progressPct?: number;
  earned: boolean;
  earnedAt: string | null;
}

interface ScholarBadgesShowcaseProps {
  badges: GamifiedBadgeItem[];
  pinnedCodes: string[];
  onTogglePin: (code: string) => void;
}

type BadgeFilter = 'ALL' | 'EARNED' | 'IN_PROGRESS' | 'HERITAGE';

export const ScholarBadgesShowcase: React.FC<ScholarBadgesShowcaseProps> = ({
  badges,
  pinnedCodes,
  onTogglePin,
}) => {
  const [filter, setFilter] = useState<BadgeFilter>('ALL');

  const earnedCount = badges.filter((b) => b.earned).length;

  // Closest unlocked distinction to surface in "Next Distinction Up"
  const nextUpBadge = useMemo(() => {
    const locked = badges.filter((b) => !b.earned);
    if (locked.length === 0) return null;
    return [...locked].sort((a, b) => (b.progressPct || 0) - (a.progressPct || 0))[0];
  }, [badges]);

  const filteredBadges = useMemo(() => {
    if (filter === 'EARNED') return badges.filter((b) => b.earned);
    if (filter === 'IN_PROGRESS') return badges.filter((b) => !b.earned);
    if (filter === 'HERITAGE') {
      return badges.filter(
        (b) => b.category === 'COLLECTION' || b.category === 'HABIT' || b.category === 'STREAK'
      );
    }
    return badges;
  }, [badges, filter]);

  return (
    <section className="space-y-4" aria-label="Scholarly Badges and Distinctions">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--hairline-rule)] pb-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            03 / ACHIEVEMENT DISTINCTIONS · BADGES 2.0
          </p>
          <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
            Scholarly Seals &amp; Milestones
          </h2>
        </div>
        <span className="tabular-mono font-mono text-xs text-[var(--ink-secondary)]">
          {earnedCount} OF {badges.length} UNLOCKED · {pinnedCodes.length}/3 PINNED
        </span>
      </div>

      {/* Next Distinction Spotlight */}
      {nextUpBadge && (
        <div className="flex flex-col justify-between gap-4 border border-[var(--hairline-rule)] border-l-2 border-l-[var(--accent-ochre)] bg-[var(--canvas-secondary)]/55 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <BadgeSeal
              tier={nextUpBadge.tier || 'BRONZE'}
              category={nextUpBadge.category}
              earned={false}
            />
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-ochre)]">
                <Sparkles strokeWidth={1.5} className="h-3 w-3" />
                NEXT DISTINCTION UP · +{nextUpBadge.xpBonus || 50} XP
              </p>
              <p className="mt-0.5 font-serif text-xl text-[var(--ink-primary)]">
                {nextUpBadge.name}
              </p>
              <p className="text-xs text-[var(--ink-secondary)]">{nextUpBadge.description}</p>
            </div>
          </div>

          <div className="w-full sm:w-52">
            <div className="flex items-center justify-between font-mono text-[11px] text-[var(--ink-primary)]">
              <span>PROGRESS</span>
              <span className="tabular-mono">
                {nextUpBadge.progressCurrent ?? 0} / {nextUpBadge.progressTarget ?? 1}{' '}
                {nextUpBadge.unit || ''}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]">
              <div
                className="h-full bg-[var(--accent-ochre)] transition-all duration-300"
                style={{ width: `${nextUpBadge.progressPct ?? 0}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter badges">
        {(
          [
            { key: 'ALL', label: `All (${badges.length})` },
            { key: 'EARNED', label: `Earned (${earnedCount})` },
            { key: 'IN_PROGRESS', label: `In Progress (${badges.length - earnedCount})` },
            { key: 'HERITAGE', label: 'African Heritage & Habits' },
          ] as { key: BadgeFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={filter === tab.key}
            onClick={() => setFilter(tab.key)}
            className={`min-h-[38px] border px-3 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
              filter === tab.key
                ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                : 'border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Badge Grid */}
      <div className="grid grid-cols-1 border-l border-t border-[var(--hairline-rule)] bg-[var(--canvas-primary)] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredBadges.map((badge) => {
          const tier: BadgeTier = badge.tier || 'BRONZE';
          const pct = badge.progressPct ?? (badge.earned ? 100 : 0);
          const current = badge.progressCurrent ?? (badge.earned ? 1 : 0);
          const target = badge.progressTarget ?? 1;
          const isPinned = pinnedCodes.includes(badge.code);

          return (
            <div
              key={badge.id}
              className={`flex flex-col justify-between border-b border-r border-[var(--hairline-rule)] p-5 transition-colors ${
                badge.earned
                  ? 'border-l-2 border-l-[var(--accent-olive)] bg-[var(--accent-olive)]/[0.03]'
                  : 'opacity-85'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <BadgeSeal tier={tier} category={badge.category} earned={badge.earned} />
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`border px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] ${getTierBadgeClass(
                        tier
                      )}`}
                    >
                      {tier}
                    </span>
                    <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                      +{badge.xpBonus || 25} XP
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 font-serif text-xl font-normal text-[var(--ink-primary)]">
                  {badge.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {badge.description}
                </p>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-[var(--hairline-rule)]/70 pt-3">
                {/* Progress Bar */}
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px] text-[var(--ink-secondary)]">
                    <span>{badge.earned ? 'UNLOCKED' : 'PROGRESS'}</span>
                    <span className="tabular-mono">
                      {current} / {target} {badge.unit || ''}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full bg-[var(--canvas-secondary)]">
                    <div
                      className={`h-full transition-all duration-300 ${
                        badge.earned ? 'bg-[var(--accent-olive)]' : 'bg-[var(--accent-ochre)]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Earned Footer & Pin Control */}
                <div className="flex items-center justify-between gap-2">
                  {badge.earned ? (
                    <>
                      <span className="tabular-mono inline-flex items-center gap-1 font-mono text-[10px] text-[var(--accent-olive)]">
                        <Award strokeWidth={1.5} className="h-3 w-3" />
                        {badge.earnedAt
                          ? new Date(badge.earnedAt).toLocaleDateString()
                          : 'Earned'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onTogglePin(badge.code)}
                        aria-pressed={isPinned}
                        title={isPinned ? 'Unpin from Member Card' : 'Pin to Member Card (max 3)'}
                        className={`inline-flex min-h-[30px] items-center gap-1 border px-2 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors ${
                          isPinned
                            ? 'border-[var(--accent-olive)] bg-[var(--accent-olive)] text-[var(--canvas-primary)]'
                            : 'border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {isPinned ? (
                          <>
                            <PinOff strokeWidth={1.5} className="h-3 w-3" />
                            Pinned
                          </>
                        ) : (
                          <>
                            <Pin strokeWidth={1.5} className="h-3 w-3" />
                            Pin
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                      {Math.max(0, target - current)} {badge.unit || ''} to go
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
