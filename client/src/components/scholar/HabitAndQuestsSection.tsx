import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Compass, Flame } from 'lucide-react';

export interface HabitMilestone {
  code: string;
  title: string;
  description: string;
  completed: boolean;
  actionLabel: string;
  actionTo: string;
}

export interface HabitChallengeData {
  completedCount: number;
  totalCount: number;
  percentComplete: number;
  milestones: HabitMilestone[];
}

export interface WeeklyQuestItem {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  progressCurrent: number;
  progressTarget: number;
  completed: boolean;
  actionLabel: string;
  actionTo: string;
}

interface HabitAndQuestsSectionProps {
  habitChallenge?: HabitChallengeData;
  weeklyQuests?: WeeklyQuestItem[];
}

export const HabitAndQuestsSection: React.FC<HabitAndQuestsSectionProps> = ({
  habitChallenge,
  weeklyQuests = [],
}) => {
  const navigate = useNavigate();

  if (!habitChallenge && weeklyQuests.length === 0) return null;

  return (
    <section
      aria-label="14-Day Reading Habit Challenge and Weekly Quests"
      className="grid grid-cols-1 gap-6 lg:grid-cols-2"
    >
      {/* 14-Day Reading Habit Builder */}
      {habitChallenge && (
        <div className="athena-card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-[var(--hairline-rule)] pb-4">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
                  <Flame strokeWidth={1.5} className="h-3.5 w-3.5" />
                  14-DAY HABIT BUILDER
                </p>
                <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
                  Build Your Library Routine
                </h2>
              </div>
              <span className="tabular-mono border border-[var(--hairline-rule)] px-2.5 py-1 font-mono text-xs text-[var(--ink-primary)]">
                {habitChallenge.completedCount} / {habitChallenge.totalCount}
              </span>
            </div>

            {/* Overall Progress Bar */}
            <div className="mt-4">
              <div className="h-2 w-full border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]">
                <div
                  className="h-full bg-[var(--accent-olive)] transition-all duration-300"
                  style={{ width: `${habitChallenge.percentComplete}%` }}
                />
              </div>
              <p className="mt-1.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                {habitChallenge.completedCount === habitChallenge.totalCount
                  ? 'Habit Builder distinction unlocked (+60 XP)!'
                  : 'Complete all 4 steps to unlock the Habit Builder archival seal (+60 XP).'}
              </p>
            </div>

            {/* Milestones */}
            <ul className="mt-4 divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)]">
              {habitChallenge.milestones.map((m) => (
                <li
                  key={m.code}
                  className="flex flex-col justify-between gap-2.5 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-2.5">
                    {m.completed ? (
                      <CheckCircle2
                        strokeWidth={1.5}
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-olive)]"
                      />
                    ) : (
                      <Circle
                        strokeWidth={1.5}
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-secondary)]/60"
                      />
                    )}
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          m.completed
                            ? 'text-[var(--ink-secondary)] line-through'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {m.title}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">{m.description}</p>
                    </div>
                  </div>
                  {!m.completed && (
                    <button
                      type="button"
                      onClick={() => navigate(m.actionTo)}
                      className="swiss-btn-ghost min-h-[36px] shrink-0 gap-1 px-3 text-[10px]"
                    >
                      {m.actionLabel}
                      <ArrowRight strokeWidth={1.5} className="h-3 w-3" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Weekly Library Quests */}
      {weeklyQuests.length > 0 && (
        <div className="athena-card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-[var(--hairline-rule)] pb-4">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent-ochre)]">
                  <Compass strokeWidth={1.5} className="h-3.5 w-3.5" />
                  ACTIVE LIBRARY QUESTS
                </p>
                <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
                  Earn Bonus Scholar XP
                </h2>
              </div>
              <span className="tabular-mono border border-[var(--hairline-rule)] px-2.5 py-1 font-mono text-xs text-[var(--ink-secondary)]">
                {weeklyQuests.filter((q) => q.completed).length} / {weeklyQuests.length} DONE
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {weeklyQuests.map((quest) => {
                const pct = Math.min(
                  100,
                  Math.round((quest.progressCurrent / Math.max(1, quest.progressTarget)) * 100)
                );
                return (
                  <div
                    key={quest.id}
                    className={`border border-[var(--hairline-rule)] p-4 ${
                      quest.completed ? 'bg-[var(--accent-olive)]/[0.04]' : 'bg-[var(--canvas-primary)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-ochre)]">
                            +{quest.xpReward} XP
                          </span>
                          {quest.completed && (
                            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                              · COMPLETED
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-serif text-lg text-[var(--ink-primary)]">
                          {quest.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                          {quest.description}
                        </p>
                      </div>
                      {!quest.completed && (
                        <button
                          type="button"
                          onClick={() => navigate(quest.actionTo)}
                          className="athena-btn-primary min-h-[36px] shrink-0 px-3 text-[10px]"
                        >
                          {quest.actionLabel}
                        </button>
                      )}
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between font-mono text-[10px] text-[var(--ink-secondary)]">
                        <span>QUEST PROGRESS</span>
                        <span className="tabular-mono">
                          {quest.progressCurrent} / {quest.progressTarget}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full bg-[var(--canvas-secondary)]">
                        <div
                          className={`h-full transition-all duration-300 ${
                            quest.completed ? 'bg-[var(--accent-olive)]' : 'bg-[var(--accent-ochre)]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
