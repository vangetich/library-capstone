"use client";

import { useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { Navbar } from "../navigation/Navbar";
import { AdminNavRail, type AdminNavGroup } from "./AdminNavRail";

interface AdminShellProps {
  groups: AdminNavGroup[];
  registrarLabel?: string;
  breadcrumb?: string;
  children: ReactNode;
}

export function AdminShell({
  groups,
  registrarLabel,
  breadcrumb = "ADMIN / CONSOLE",
  children,
}: AdminShellProps) {
  const location = useLocation();
  const [railOpen, setRailOpen] = useState(true);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[var(--canvas-primary)] text-[var(--ink-primary)]">
      <Navbar
        variant="admin"
        breadcrumb={breadcrumb}
        railOpen={railOpen}
        onToggleRail={() => {
          if (window.innerWidth < 1024) {
            setMobileRailOpen((prev) => !prev);
          } else {
            setRailOpen((prev) => !prev);
          }
        }}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {railOpen && (
          <aside
            aria-label="Desktop administration rail"
            className="hidden w-[240px] shrink-0 border-r border-[var(--hairline-rule)] lg:block"
          >
            <AdminNavRail
              groups={groups}
              pathname={location.pathname}
              registrarLabel={registrarLabel}
            />
          </aside>
        )}

        {mobileRailOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              aria-hidden="true"
              onClick={() => setMobileRailOpen(false)}
              className="swiss-scrim archival-scrim-enter fixed inset-0"
            />
            <aside
              aria-label="Mobile administration rail"
              className="archival-rail-enter relative z-10 flex h-full w-[260px] flex-col border-r border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]"
            >
              <div className="flex h-12 items-center justify-between border-b border-[var(--hairline-rule)] px-4">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                  ADMINISTRATION
                </span>
                <button
                  type="button"
                  onClick={() => setMobileRailOpen(false)}
                  aria-label="Close administration rail"
                  className="p-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  <X strokeWidth={1.25} className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1">
                <AdminNavRail
                  groups={groups}
                  pathname={location.pathname}
                  onNavigate={() => setMobileRailOpen(false)}
                  registrarLabel={registrarLabel}
                />
              </div>
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1 overflow-y-auto px-5 py-7 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
