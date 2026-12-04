import React from 'react';
import { BookOpenCheck, Download, ExternalLink, FileText, ShieldCheck } from 'lucide-react';

export const AdminManualCard: React.FC = () => {
  return (
    <section
      aria-label="Admin Operations Manual and Downloadable Guides"
      className="mb-6 border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/40 p-5 md:p-6"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
            <ShieldCheck strokeWidth={1.5} className="h-3.5 w-3.5" />
            ADMIN OPERATIONS PACKAGE · COMPLETE GOVERNANCE MANUAL
          </p>
          <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
            Administrator &amp; Librarian Operations Manual
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Download or print the complete guide covering all 7 Admin tabs — Member ID &amp;
            anti-fraud PIN governance, trial/one-time fee activations, AI metadata enrichment,
            circulation approvals, overdue fines, suggestion workflows, and CLI maintenance scripts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/admin-operations-package/AthenaLib-Admin-Operations-Manual.html"
            target="_blank"
            rel="noopener noreferrer"
            className="athena-btn-primary inline-flex min-h-[44px] items-center gap-2 px-4 text-[10px]"
          >
            <ExternalLink strokeWidth={1.5} className="h-3.5 w-3.5" />
            Open Printable Admin Manual
          </a>

          <a
            href="/admin-operations-package/01-ADMIN-OPERATIONS-MANUAL.md"
            download="AthenaLib-Admin-Operations-Manual.md"
            className="swiss-btn-ghost inline-flex min-h-[44px] items-center gap-1.5 px-3.5 text-[10px]"
          >
            <Download strokeWidth={1.5} className="h-3.5 w-3.5" />
            Operations Manual (.md)
          </a>

          <a
            href="/admin-operations-package/02-ADMIN-RUNBOOK-AND-MAINTENANCE.md"
            download="AthenaLib-Admin-Runbook.md"
            className="swiss-btn-ghost inline-flex min-h-[44px] items-center gap-1.5 px-3.5 text-[10px]"
          >
            <FileText strokeWidth={1.5} className="h-3.5 w-3.5" />
            Runbook &amp; CLI (.md)
          </a>

          <a
            href="/member-welcome-package/AthenaLib-Member-Handbook.html"
            target="_blank"
            rel="noopener noreferrer"
            className="swiss-btn-ghost inline-flex min-h-[44px] items-center gap-1.5 border-[var(--accent-olive)]/50 px-3.5 text-[10px] text-[var(--accent-olive)]"
          >
            <BookOpenCheck strokeWidth={1.5} className="h-3.5 w-3.5" />
            Member Welcome Guide
          </a>
        </div>
      </div>
    </section>
  );
};
