import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Check, Compass, FolderPlus, PenLine, X } from 'lucide-react';

interface FirstTenMinutesStripProps {
  userId?: string;
  stats: {
    booksReading: number;
    booksCompleted: number;
    readingListCount: number;
    marginaliaCount: number;
    foliosCount: number;
  };
}

interface OnboardingStep {
  number: string;
  timeWindow: string;
  title: string;
  description: string;
  silentEffect: string;
  done: boolean;
  actionLabel: string;
  actionTo: string;
  icon: React.ReactNode;
}

export const FirstTenMinutesStrip: React.FC<FirstTenMinutesStripProps> = ({ userId, stats }) => {
  const storageKey = `athena_dismiss_first10_${userId || 'guest'}`;
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  });

  const step1Done = stats.booksReading > 0 || stats.booksCompleted > 0 || stats.readingListCount > 0;
  const step2Done = stats.marginaliaCount > 0;
  const step3Done = stats.foliosCount > 0;

  const completedCount = [step1Done, step2Done, step3Done].filter(Boolean).length;

  // Auto-retire quietly for veteran members who are well past onboarding
  const isEstablishedScholar =
    completedCount === 3 && (stats.marginaliaCount >= 5 || stats.foliosCount >= 2);

  if (dismissed || isEstablishedScholar) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(storageKey, 'true');
    } catch {
      // Ignore storage quota errors
    }
  };

  const steps: OnboardingStep[] = [
    {
      number: '01',
      timeWindow: 'MIN 0–3',
      title: 'Set One Volume on Your Desk',
      description: 'Pick one work from the 4,650-volume catalog and open it on your Study Desk.',
      silentEffect: 'Opens Kiln Slot 1/2 & kindles your Quiet Lantern.',
      done: step1Done,
      actionLabel: 'Browse Catalog',
      actionTo: '/catalog',
      icon: <BookOpen strokeWidth={1.35} className="h-3.5 w-3.5" />,
    },
    {
      number: '02',
      timeWindow: 'MIN 3–7',
      title: 'Capture 1 Passage & Ask Librarian AI',
      description: 'Save one honest marginalia citation in /app and ask one clarifying question.',
      silentEffect: 'Seeds a 72h Brass Astrolabe orbit & Commonplace card.',
      done: step2Done,
      actionLabel: 'Open Study Desk',
      actionTo: '/app',
      icon: <PenLine strokeWidth={1.35} className="h-3.5 w-3.5" />,
    },
    {
      number: '03',
      timeWindow: 'MIN 7–10',
      title: 'Assemble Your First Personal Folio',
      description: 'Pair your volume with a companion text inside a named Folio to anchor your Dossier.',
      silentEffect: 'Earns a Lantern Wick & populates your printable Dossier.',
      done: step3Done,
      actionLabel: 'Curate Folio',
      actionTo: '/app',
      icon: <FolderPlus strokeWidth={1.35} className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <section
      className="border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/45 p-5 md:p-6"
      aria-label="First 10 Minutes Archival Welcome Strip"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--hairline-rule)] pb-3.5">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
            <Compass strokeWidth={1.4} className="h-3.5 w-3.5" />
            FIRST 10 MINUTES · ARCHIVAL WELCOME STRIP
          </p>
          <h2 className="mt-1 font-serif text-xl font-normal text-[var(--ink-primary)]">
            {completedCount === 3
              ? 'Your Archival Study Rhythm Is Underway'
              : 'Begin Calmly — Three Quiet Steps'}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <span className="tabular-mono border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-primary)]">
            {completedCount} / 3 COMPLETE
          </span>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss First 10 Minutes welcome strip"
            className="inline-flex h-8 items-center gap-1 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
          >
            <X strokeWidth={1.5} className="h-3 w-3" />
            <span>Dismiss</span>
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] md:grid-cols-3 md:divide-x md:divide-y-0">
        {steps.map((step) => (
          <div key={step.number} className="flex flex-col justify-between p-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  <span className={step.done ? 'text-[var(--accent-olive)]' : ''}>{step.icon}</span>
                  {step.number} · {step.timeWindow}
                </span>
                {step.done ? (
                  <span className="inline-flex items-center gap-1 border border-[var(--accent-olive)]/50 bg-[var(--accent-olive)]/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--accent-olive)]">
                    <Check strokeWidth={1.75} className="h-2.5 w-2.5" />
                    Done
                  </span>
                ) : (
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                    Pending
                  </span>
                )}
              </div>

              <h3 className="font-serif text-base font-normal text-[var(--ink-primary)]">
                {step.title}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                {step.description}
              </p>
            </div>

            <div className="mt-3 space-y-2 border-t border-[var(--hairline-rule)] pt-2.5">
              <p className="font-mono text-[10px] text-[var(--ink-secondary)]">
                {step.silentEffect}
              </p>
              {!step.done && (
                <Link
                  to={step.actionTo}
                  className="inline-flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-olive)] hover:text-[var(--ink-primary)] hover:underline"
                >
                  <span>{step.actionLabel}</span>
                  <ArrowUpRight strokeWidth={1.4} className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
