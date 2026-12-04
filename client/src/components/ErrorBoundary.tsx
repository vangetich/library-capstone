import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AthenaLib ErrorBoundary]', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReturnHome = () => {
    window.location.href = '/catalog';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-ink dark:bg-obsidian dark:text-[#F2EFE9]"
        >
          <div className="athena-card w-full max-w-lg p-8 text-center">
            <AlertCircle
              aria-hidden="true"
              strokeWidth={1.25}
              className="mx-auto h-8 w-8 text-[var(--oxblood)]"
            />
            <p className="mt-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--oxblood)]">
              SYSTEM RECOVERY
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-normal text-[var(--ink-primary)]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              AthenaLib encountered an unexpected error. Your saved session and database records
              remain safe.
            </p>
            {this.state.errorMessage && (
              <p className="mt-3 border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-3 py-2 font-mono text-[11px] text-[var(--ink-secondary)]">
                {this.state.errorMessage}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="athena-btn-primary inline-flex min-h-[44px] items-center gap-2 px-5"
              >
                <RefreshCw aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
                Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleReturnHome}
                className="swiss-btn-ghost min-h-[44px] px-5"
              >
                Return to Catalog
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
