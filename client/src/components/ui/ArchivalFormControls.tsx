"use client";

import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { ChevronDown } from "lucide-react";

/* ==========================================================================
   SHARED FIELD WRAPPER
   ========================================================================== */
interface FieldShellProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

function FieldShell({
  id,
  label,
  required,
  hint,
  error,
  children,
}: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]"
        >
          {label}
          {required && (
            <span
              aria-hidden="true"
              className="ml-1 text-[var(--accent-ochre)]"
            >
              *
            </span>
          )}
        </label>
        {hint && !error && (
          <span className="font-mono text-[10px] text-[var(--ink-secondary)]/80">
            {hint}
          </span>
        )}
      </div>

      {children}

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="font-mono text-[11px] leading-snug text-[var(--accent-oxblood)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}

/* ==========================================================================
   ARCHIVAL INPUT
   ========================================================================== */
export interface ArchivalInputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  /** Enable monospace tabular typography for ISBNs, call numbers, and dates */
  mono?: boolean;
}

export const ArchivalInput = forwardRef<HTMLInputElement, ArchivalInputProps>(
  function ArchivalInput(
    { label, hint, error, mono = false, required, id, className = "", ...props },
    ref
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <FieldShell
        id={inputId}
        label={label}
        required={required}
        hint={hint}
        error={error}
      >
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`h-10 w-full rounded-none border bg-[var(--canvas-primary)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 transition-colors duration-150 focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--canvas-secondary)]/50 disabled:opacity-60 ${
            mono ? "font-mono text-xs tabular-nums" : "font-sans"
          } ${
            error
              ? "border-[var(--accent-oxblood)] focus:border-[var(--accent-oxblood)]"
              : "border-[var(--hairline-rule)] hover:border-[var(--ink-secondary)] focus:border-[var(--ink-primary)]"
          } ${className}`}
          {...props}
        />
      </FieldShell>
    );
  }
);

/* ==========================================================================
   ARCHIVAL SELECT
   ========================================================================== */
export interface ArchivalSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ArchivalSelectProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  options?: ArchivalSelectOption[];
}

export const ArchivalSelect = forwardRef<
  HTMLSelectElement,
  ArchivalSelectProps
>(function ArchivalSelect(
  {
    label,
    hint,
    error,
    placeholder,
    options,
    children,
    required,
    id,
    className = "",
    ...props
  },
  ref
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <FieldShell
      id={selectId}
      label={label}
      required={required}
      hint={hint}
      error={error}
    >
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${selectId}-error` : undefined}
          className={`h-10 w-full appearance-none rounded-none border bg-[var(--canvas-primary)] pr-9 pl-3 font-sans text-sm text-[var(--ink-primary)] transition-colors duration-150 focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--canvas-secondary)]/50 disabled:opacity-60 ${
            error
              ? "border-[var(--accent-oxblood)] focus:border-[var(--accent-oxblood)]"
              : "border-[var(--hairline-rule)] hover:border-[var(--ink-secondary)] focus:border-[var(--ink-primary)]"
          } ${className}`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options
            ? options.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.disabled}
                >
                  {opt.label}
                </option>
              ))
            : children}
        </select>

        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.25}
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-secondary)]"
        />
      </div>
    </FieldShell>
  );
});

/* ==========================================================================
   ARCHIVAL TEXTAREA
   ========================================================================== */
export interface ArchivalTextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
  error?: string;
}

export const ArchivalTextarea = forwardRef<
  HTMLTextAreaElement,
  ArchivalTextareaProps
>(function ArchivalTextarea(
  { label, hint, error, required, id, rows = 4, className = "", ...props },
  ref
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  return (
    <FieldShell
      id={textareaId}
      label={label}
      required={required}
      hint={hint}
      error={error}
    >
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${textareaId}-error` : undefined}
        className={`w-full resize-y rounded-none border bg-[var(--canvas-primary)] px-3 py-2.5 font-sans text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 transition-colors duration-150 focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--canvas-secondary)]/50 disabled:opacity-60 ${
          error
            ? "border-[var(--accent-oxblood)] focus:border-[var(--accent-oxblood)]"
            : "border-[var(--hairline-rule)] hover:border-[var(--ink-secondary)] focus:border-[var(--ink-primary)]"
        } ${className}`}
        {...props}
      />
    </FieldShell>
  );
});

/* ==========================================================================
   TWO-COLUMN EDITORIAL FORM SECTION
   Pairs sticky monospace section indices (01 / BIBLIOGRAPHIC) with fields.
   ========================================================================== */
export function ArchivalFormSection({
  index,
  title,
  description,
  children,
}: {
  index: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid grid-cols-1 gap-6 border-b border-[var(--hairline-rule)] py-7 last:border-b-0 md:grid-cols-12 md:gap-8">
      <div className="md:col-span-4">
        <div className="md:sticky md:top-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            {index} / {title}
          </p>
          {description && (
            <p className="mt-2 max-w-[30ch] text-xs leading-relaxed text-[var(--ink-secondary)]">
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="space-y-5 md:col-span-8">{children}</div>
    </section>
  );
}

/* ==========================================================================
   ARCHIVAL BUTTON (Sharp Ink-Inversion & Quiet Destructive Variant)
   ========================================================================== */
export type ArchivalButtonVariant =
  | "primary"
  | "secondary"
  | "destructive"
  | "ghost";

export interface ArchivalButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ArchivalButtonVariant;
  size?: "sm" | "md";
  isLoading?: boolean;
  loadingLabel?: string;
}

const BUTTON_VARIANTS: Record<ArchivalButtonVariant, string> = {
  primary:
    "border border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--canvas-primary)] hover:border-[var(--accent-olive)] hover:bg-[var(--accent-olive)]",
  secondary:
    "border border-[var(--hairline-rule)] bg-transparent text-[var(--ink-primary)] hover:border-[var(--ink-primary)] hover:bg-[var(--canvas-secondary)]",
  destructive:
    "border border-[var(--accent-oxblood)]/55 bg-transparent text-[var(--accent-oxblood)] hover:border-[var(--accent-oxblood)] hover:bg-[var(--accent-oxblood)] hover:text-[var(--canvas-primary)]",
  ghost:
    "border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--canvas-secondary)] hover:text-[var(--ink-primary)]",
};

const BUTTON_SIZES = {
  sm: "h-8 px-3 text-[10px] tracking-[0.12em]",
  md: "h-10 px-5 text-[11px] tracking-[0.12em]",
};

export const ArchivalButton = forwardRef<
  HTMLButtonElement,
  ArchivalButtonProps
>(function ArchivalButton(
  {
    variant = "primary",
    size = "md",
    isLoading = false,
    loadingLabel,
    disabled,
    children,
    className = "",
    type = "button",
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 rounded-none font-mono uppercase transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...props}
    >
      {isLoading && loadingLabel ? loadingLabel : children}
    </button>
  );
});
