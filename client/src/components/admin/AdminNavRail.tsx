"use client";

import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

export type NavBadgeTone = "default" | "olive" | "ochre" | "oxblood";

export interface AdminNavItem {
  label: string;
  href: string;
  /** Match exact pathname only (set true for root "/admin" overview) */
  exact?: boolean;
  /** Live tabular count rendered flush-right (e.g., 478, 14, 3) */
  count?: number;
  /** Highlight count subtly—use "oxblood" strictly for overdue/attention queues */
  badgeTone?: NavBadgeTone;
}

export interface AdminNavGroup {
  section: string;
  items: AdminNavItem[];
}

interface AdminNavRailProps {
  groups: AdminNavGroup[];
  pathname: string;
  /** Optional click callback to auto-close the mobile drawer on navigation */
  onNavigate?: () => void;
  /** Optional footer slot for current registrar name or role label */
  registrarLabel?: string;
}

const BADGE_TONE_CLASS: Record<NavBadgeTone, string> = {
  default: "text-[var(--ink-secondary)]",
  olive: "text-[var(--accent-olive)]",
  ochre: "text-[var(--accent-ochre)]",
  oxblood: "font-medium text-[var(--accent-oxblood)]",
};

export function isNavItemActive(item: AdminNavItem, pathname: string): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminNavRail({
  groups,
  pathname,
  onNavigate,
  registrarLabel,
}: AdminNavRailProps) {
  return (
    <div className="flex h-full flex-col justify-between bg-[var(--canvas-secondary)] text-[var(--ink-primary)]">
      {/* Hairline-separated navigation groups */}
      <nav
        aria-label="Backend administration navigation"
        className="flex-1 divide-y divide-[var(--hairline-rule)] overflow-y-auto"
      >
        {groups.map((group) => (
          <div key={group.section} className="py-4">
            <p className="px-5 pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              {group.section}
            </p>

            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isNavItemActive(item, pathname);
                const badgeTone = item.badgeTone ?? "default";

                return (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center justify-between gap-3 px-5 py-2 text-[13px] transition-colors duration-150 ${
                        active
                          ? "bg-[var(--canvas-primary)]/70 font-medium text-[var(--ink-primary)]"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--canvas-primary)]/40 hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {/* 2px Attic Olive active route vertical bar */}
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 w-[2px] transition-opacity duration-150 ${
                          active
                            ? "bg-[var(--accent-olive)] opacity-100"
                            : "bg-[var(--ink-primary)] opacity-0 group-hover:opacity-25"
                        }`}
                      />

                      <span className="truncate">{item.label}</span>

                      {typeof item.count === "number" && (
                        <span
                          className={`shrink-0 font-mono text-[11px] tabular-nums ${
                            item.count > 0 && item.badgeTone
                              ? BADGE_TONE_CLASS[badgeTone]
                              : active
                                ? "text-[var(--ink-primary)]"
                                : "text-[var(--ink-secondary)]"
                          }`}
                        >
                          {item.count.toLocaleString()}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Reading Room Link & Registrar Colophon */}
      <div className="border-t border-[var(--hairline-rule)]">
        <Link
          to="/app"
          onClick={onNavigate}
          className="flex items-center justify-between px-5 py-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--canvas-primary)]/50 hover:text-[var(--ink-primary)]"
        >
          <span>Public Reading Room</span>
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.25} />
        </Link>

        {registrarLabel && (
          <div className="border-t border-[var(--hairline-rule)] px-5 py-2.5">
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
              {registrarLabel}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
