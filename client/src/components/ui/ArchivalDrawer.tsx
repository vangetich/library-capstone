"use client";

import { useEffect, useId, type ReactNode } from "react";
import { X } from "lucide-react";

interface ArchivalDrawerProps {
  open: boolean;
  onClose: () => void;
  /** Monospace index eyebrow, e.g., "CATALOGING / NEW VOLUME" */
  eyebrow: string;
  /** Display Serif title, e.g., "Acquire Edition" */
  title: string;
  subtitle?: string;
  size?: "md" | "lg";
  footer?: ReactNode;
  children: ReactNode;
}

export function ArchivalDrawer({
  open,
  onClose,
  eyebrow,
  title,
  subtitle,
  size = "md",
  footer,
  children,
}: ArchivalDrawerProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const widthClass = size === "lg" ? "max-w-[680px]" : "max-w-[520px]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Calm archival scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        style={{ backgroundColor: "var(--scrim)" }}
        className="archival-scrim-enter fixed inset-0"
      />

      {/* Sharp 1px-bordered drawer panel */}
      <div
        className={`archival-drawer-enter relative z-10 flex h-full w-full flex-col border-l border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-primary)] ${widthClass}`}
      >
        {/* Fixed Header */}
        <header className="flex items-start justify-between gap-4 border-b border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/45 px-6 py-5">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              {eyebrow}
            </p>
            <h2
              id={titleId}
              className="mt-1 truncate font-serif text-3xl leading-[1.1] tracking-[-0.015em] text-[var(--ink-primary)]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 truncate text-xs text-[var(--ink-secondary)]">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer (Esc)"
            title="Close (Esc)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:bg-[var(--canvas-secondary)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.25} />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>

        {/* Optional Fixed Footer */}
        {footer && (
          <footer className="flex items-center justify-end gap-3 border-t border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/35 px-6 py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
