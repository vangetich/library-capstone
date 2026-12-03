"use client";

import { useEffect, useId, useState } from "react";
import { X } from "lucide-react";
import { ArchivalButton, ArchivalInput } from "./ArchivalFormControls";

interface ArchivalConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  eyebrow?: string;
  title: string;
  description: string;
  /** Optional record reference shown in a crisp monospace ledger box */
  recordLabel?: string;
  /** Optional phrase the admin must type before the destructive action unlocks */
  confirmPhrase?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
}

export function ArchivalConfirmDialog({
  open,
  onClose,
  onConfirm,
  eyebrow = "REGISTRAR CONFIRMATION / IRREVERSIBLE",
  title,
  description,
  recordLabel,
  confirmPhrase,
  confirmLabel = "Confirm Removal",
  cancelLabel = "Cancel",
  isLoading = false,
}: ArchivalConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const [typedPhrase, setTypedPhrase] = useState("");

  useEffect(() => {
    if (!open) {
      setTypedPhrase("");
      return;
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isLoading) {
        e.preventDefault();
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isLoading, onClose]);

  if (!open) return null;

  const phraseSatisfied =
    !confirmPhrase ||
    typedPhrase.trim().toLowerCase() === confirmPhrase.trim().toLowerCase();

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Scrim */}
      <div
        aria-hidden="true"
        onClick={() => {
          if (!isLoading) onClose();
        }}
        style={{ backgroundColor: "var(--scrim)" }}
        className="archival-scrim-enter fixed inset-0"
      />

      {/* Sharp hairline dialog */}
      <div className="archival-toast-enter relative z-10 w-full max-w-[460px] border border-[var(--hairline-rule)] border-t-2 border-t-[var(--accent-oxblood)] bg-[var(--canvas-primary)] text-[var(--ink-primary)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--hairline-rule)] px-6 py-4">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 bg-[var(--accent-oxblood)]"
            />
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-oxblood)]">
              {eyebrow}
            </span>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="inline-flex h-6 w-6 items-center justify-center text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] disabled:opacity-40"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.25} />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <h2
            id={titleId}
            className="font-serif text-2xl leading-tight tracking-[-0.015em] text-[var(--ink-primary)]"
          >
            {title}
          </h2>

          <p
            id={descId}
            className="text-sm leading-relaxed text-[var(--ink-secondary)]"
          >
            {description}
          </p>

          {recordLabel && (
            <div className="border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/55 px-3.5 py-2.5 font-mono text-xs text-[var(--ink-primary)]">
              {recordLabel}
            </div>
          )}

          {confirmPhrase && (
            <div className="pt-1">
              <ArchivalInput
                label={`Type "${confirmPhrase}" to confirm`}
                mono
                value={typedPhrase}
                onChange={(e) => setTypedPhrase(e.target.value)}
                placeholder={confirmPhrase}
                autoComplete="off"
                disabled={isLoading}
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/35 px-6 py-4">
          <ArchivalButton
            variant="secondary"
            size="sm"
            disabled={isLoading}
            onClick={onClose}
          >
            {cancelLabel}
          </ArchivalButton>

          <ArchivalButton
            variant="destructive"
            size="sm"
            isLoading={isLoading}
            loadingLabel="Processing..."
            disabled={!phraseSatisfied}
            onClick={onConfirm}
          >
            {confirmLabel}
          </ArchivalButton>
        </div>
      </div>
    </div>
  );
}
