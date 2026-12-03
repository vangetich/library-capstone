import React from 'react';
import { NavLink as RouterNavLink, useLocation } from 'react-router-dom';
import type { NavLinkConfig } from '../../data/navigationConfig';

interface DashboardNavLinkProps {
  item: NavLinkConfig;
  variant?: 'primary' | 'secondary' | 'mobile';
  onClick?: () => void;
}

export const DashboardNavLink: React.FC<DashboardNavLinkProps> = ({
  item,
  variant = 'secondary',
  onClick,
}) => {
  const location = useLocation();
  const Icon = item.icon;

  return (
    <RouterNavLink
      to={item.to}
      onClick={onClick}
      className={({ isActive }) => {
        const active =
          isActive || Boolean(item.matchPrefix && location.pathname.startsWith(item.matchPrefix));

        if (variant === 'mobile') {
          return `flex min-h-[44px] items-center justify-between px-4 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] ${
            active
              ? 'bg-[var(--canvas-secondary)] text-[var(--ink-primary)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-secondary)]/60 hover:text-[var(--ink-primary)]'
          }`;
        }

        if (variant === 'primary') {
          return `relative flex h-12 items-center gap-2 px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] ${
            active
              ? 'text-[var(--ink-primary)] after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:bg-[var(--accent-olive)]'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`;
        }

        return `relative inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.1em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] lg:px-3 lg:tracking-[0.12em] ${
          active
            ? 'text-[var(--ink-primary)] after:absolute after:inset-x-1.5 after:bottom-0 after:h-[2px] after:bg-[var(--accent-olive)]'
            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
        }`;
      }}
    >
      {({ isActive }) => {
        const active =
          isActive || Boolean(item.matchPrefix && location.pathname.startsWith(item.matchPrefix));
        return variant === 'mobile' ? (
          <>
            <span className="inline-flex items-center gap-2.5">
              <Icon strokeWidth={1.25} className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {active && <span aria-hidden="true" className="h-1.5 w-1.5 bg-[var(--accent-olive)]" />}
          </>
        ) : (
          <>
            <Icon strokeWidth={1.25} className="h-3.5 w-3.5 shrink-0" />
            <span>{item.label}</span>
          </>
        );
      }}
    </RouterNavLink>
  );
};
