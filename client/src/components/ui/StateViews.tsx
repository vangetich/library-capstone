import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BookOpen, RefreshCw } from 'lucide-react';

interface LoadingStateProps {
  label?: string;
  compact?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  label = 'Loading archive...',
  compact = false,
}) => (
  <div
    role="status"
    aria-live="polite"
    className={`flex flex-col items-center justify-center text-center ${
      compact ? 'py-10' : 'min-h-[40vh] py-16'
    }`}
  >
    <div
      aria-hidden="true"
      className="h-6 w-6 animate-spin border-2 border-[var(--hairline-rule)] border-t-[var(--accent-olive)]"
    />
    <p className="mt-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
      {label}
    </p>
  </div>
);

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="athena-card flex flex-col items-center justify-center px-6 py-12 text-center">
    <BookOpen
      aria-hidden="true"
      strokeWidth={1.25}
      className="h-7 w-7 text-[var(--ink-secondary)]/60"
    />
    <h2 className="mt-3 font-serif text-2xl font-normal text-[var(--ink-primary)]">{title}</h2>
    {description && (
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)]">
        {description}
      </p>
    )}
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="athena-btn-primary mt-5 min-h-[44px] px-5 text-[11px]"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load section',
  message,
  onRetry,
}) => (
  <div
    role="alert"
    className="athena-card flex flex-col items-center justify-center border-[var(--oxblood)] px-6 py-12 text-center"
  >
    <AlertCircle aria-hidden="true" strokeWidth={1.25} className="h-7 w-7 text-[var(--oxblood)]" />
    <h2 className="mt-3 font-serif text-2xl font-normal text-[var(--ink-primary)]">{title}</h2>
    <p className="mt-1.5 max-w-md font-mono text-xs text-[var(--oxblood)]">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="swiss-btn-ghost mt-5 inline-flex min-h-[44px] items-center gap-2 px-5 text-[11px]"
      >
        <RefreshCw aria-hidden="true" strokeWidth={1.25} className="h-3.5 w-3.5" />
        Try Again
      </button>
    )}
  </div>
);

export const NotFoundPage: React.FC = () => (
  <div className="mx-auto max-w-lg py-16 text-center">
    <div className="athena-card p-8 md:p-10">
      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-ochre)]">
        404 / ARCHIVE ENTRY NOT FOUND
      </p>
      <h1 className="mt-2 font-serif text-4xl font-normal text-[var(--ink-primary)]">
        Page Not Found
      </h1>
      <p className="mt-2.5 text-sm text-[var(--ink-secondary)]">
        The requested route does not exist in the AthenaLib catalog. Return to the main catalog or
        your reading session below.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link to="/catalog" className="athena-btn-primary min-h-[44px] px-5">
          Library Catalog
        </Link>
        <Link to="/app" className="swiss-btn-ghost min-h-[44px] px-5">
          Classic Library Session
        </Link>
      </div>
    </div>
  </div>
);
