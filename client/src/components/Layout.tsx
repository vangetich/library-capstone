import React from 'react';
import { Outlet } from 'react-router-dom';
import { AthenaBackdrop } from './AthenaBackdrop';
import { AppNavbar } from './AppNavbar';

export const Layout: React.FC = () => {
  return (
    <div className="relative min-h-screen flex flex-col bg-parchment text-ink transition-colors duration-300 dark:bg-obsidian dark:text-[#F5F1EA]">
      {/* Fixed Bas-Relief Pallas Athena Watermark (z-0) */}
      <AthenaBackdrop />

      {/* Elevated Content Shell (relative z-10) */}
      <div className="athena-content-layer">
        <AppNavbar />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>

        <footer className="border-t border-stonehair/80 bg-parchment/70 py-5 text-center text-xs tracking-wide text-ink-muted backdrop-blur-sm dark:border-obsidian-border dark:bg-obsidian/70 dark:text-stone-400">
          <span className="font-serif text-sm font-semibold text-ink dark:text-[#F5F1EA]">
            AthenaLib
          </span>{' '}
          <span className="mx-1.5 text-bronze">•</span> Classical Library Management System
        </footer>
      </div>
    </div>
  );
};
