import React from 'react';
import { BookOpenCheck, Download, ExternalLink, FileText } from 'lucide-react';

export const MemberHandbookCard: React.FC = () => {
  return (
    <section
      aria-label="Member Welcome Package and Reading Habit Guide"
      className="athena-card p-6 md:p-7"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
            <BookOpenCheck strokeWidth={1.5} className="h-3.5 w-3.5" />
            MEMBER WELCOME PACKAGE · ONBOARDING &amp; HABIT GUIDE
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-normal text-[var(--ink-primary)]">
            Member User Manual &amp; 14-Day Reading Habit Playbook
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Everything you need to get the most out of AthenaLib — Library ID &amp; PIN tips,
            Classic Library Session shortcuts, a day-by-day 14-day reading habit blueprint, and the
            complete 13-seal badge reference. Read online, print as PDF, or save to your personal
            folder.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/member-welcome-package/AthenaLib-Member-Handbook.html"
            target="_blank"
            rel="noopener noreferrer"
            className="athena-btn-primary inline-flex min-h-[44px] items-center gap-2 px-4 text-[10px]"
          >
            <ExternalLink strokeWidth={1.5} className="h-3.5 w-3.5" />
            Open Printable Handbook
          </a>

          <a
            href="/member-welcome-package/01-MEMBER-USER-MANUAL.md"
            download="AthenaLib-Member-User-Manual.md"
            className="swiss-btn-ghost inline-flex min-h-[44px] items-center gap-1.5 px-3.5 text-[10px]"
          >
            <Download strokeWidth={1.5} className="h-3.5 w-3.5" />
            User Manual (.md)
          </a>

          <a
            href="/member-welcome-package/02-14-DAY-READING-HABIT-PLAYBOOK.md"
            download="AthenaLib-14-Day-Reading-Habit-Playbook.md"
            className="swiss-btn-ghost inline-flex min-h-[44px] items-center gap-1.5 px-3.5 text-[10px]"
          >
            <FileText strokeWidth={1.5} className="h-3.5 w-3.5" />
            14-Day Playbook (.md)
          </a>
        </div>
      </div>
    </section>
  );
};
