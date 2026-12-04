import React from 'react';
import { Outlet } from 'react-router-dom';
import { AppNavbar } from './AppNavbar';

export const Layout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink transition-colors duration-200 dark:bg-obsidian dark:text-[#F2EFE9]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <AppNavbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 outline-none sm:px-6 lg:px-8"
      >
        <Outlet />
      </main>

      <footer className="border-t border-rule bg-canvas py-5 text-xs tracking-wide text-ink-muted dark:border-obsidian-border dark:bg-obsidian dark:text-[#9A958C]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            {/* Minimal subtle Athena colophon mark */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4 text-accent/70 dark:text-accent-dark/70"
            >
              <path
                d="M6 19h12M8 19V11a4 4 0 0 1 8 0v8M12 3v4M9 5h6"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="square"
              />
            </svg>
            <span>
              <strong className="font-serif text-sm font-medium text-ink dark:text-[#F2EFE9]">
                AthenaLib
              </strong>{' '}
              <span className="mx-1.5 text-accent dark:text-accent-dark">•</span> Classical Library
              Management System
            </span>
          </div>
          <span className="tabular-mono hidden text-[11px] sm:inline">ARCHIVAL EDITION</span>
        </div>
      </footer>
    </div>
  );
};
