import React from 'react';
import { ChevronDown } from 'lucide-react';

const CONTROL_BASE =
  'w-full rounded-none border bg-canvas/95 px-3.5 text-sm text-ink transition-colors duration-150 placeholder:text-ink-muted/60 focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-obsidian dark:text-[#F2EFE9] dark:placeholder:text-stone-500 dark:[color-scheme:dark]';

const CONTROL_VALID =
  'border-stone-300/80 focus:border-accent focus:ring-accent dark:border-obsidian-border dark:focus:border-accent-dark dark:focus:ring-accent-dark';

const CONTROL_ERROR =
  'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-700 dark:focus:border-rose-500';

/**
 * Extracts inline field-level error messages from Express/Zod validation responses
 * (`{ message: 'Validation failed', errors: [{ field, message }] }`).
 */
export function extractFieldErrors(err: any): Record<string, string> {
  const list = err?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  const map: Record<string, string> = {};
  for (const item of list) {
    if (item?.field && item?.message && !map[item.field]) {
      map[item.field] = item.message;
    }
  }
  return map;
}

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  srOnlyLabel?: boolean;
  helperText?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  srOnlyLabel = false,
  helperText,
  error,
  className = '',
  children,
}) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label
        htmlFor={htmlFor}
        className={
          srOnlyLabel
            ? 'sr-only'
            : 'block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted dark:text-[#9A958C]'
        }
        style={srOnlyLabel ? undefined : { fontVariantNumeric: 'tabular-nums' }}
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-ink-muted/80 dark:text-stone-400">{helperText}</p>
      ) : null}
    </div>
  );
};

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ hasError = false, leftIcon, className = '', ...props }, ref) => {
    if (leftIcon) {
      return (
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-bronze/80 dark:text-bronze-light/70">
            {leftIcon}
          </span>
          <input
            ref={ref}
            aria-invalid={hasError || undefined}
            className={`${CONTROL_BASE} h-11 pl-10 ${hasError ? CONTROL_ERROR : CONTROL_VALID} ${className}`}
            {...props}
          />
        </div>
      );
    }

    return (
      <input
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`${CONTROL_BASE} h-11 ${hasError ? CONTROL_ERROR : CONTROL_VALID} ${className}`}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ hasError = false, className = '', children, ...props }, ref) => {
    return (
      <div className="relative">
        <select
          ref={ref}
          aria-invalid={hasError || undefined}
          className={`${CONTROL_BASE} h-11 appearance-none pr-9 ${
            hasError ? CONTROL_ERROR : CONTROL_VALID
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted dark:text-stone-400" />
      </div>
    );
  }
);
Select.displayName = 'Select';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ hasError = false, className = '', ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`${CONTROL_BASE} py-2.5 leading-relaxed ${
          hasError ? CONTROL_ERROR : CONTROL_VALID
        } ${className}`}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
