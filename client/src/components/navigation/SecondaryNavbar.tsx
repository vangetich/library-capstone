import React from 'react';
import type { NavLinkConfig } from '../../data/navigationConfig';
import { DashboardNavLink } from './DashboardNavLink';

interface SecondaryNavbarProps {
  items: NavLinkConfig[];
  ariaLabel?: string;
}

export const SecondaryNavbar: React.FC<SecondaryNavbarProps> = ({
  items,
  ariaLabel = 'Secondary dashboard navigation',
}) => {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label={ariaLabel}
      className="hidden border-t border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/45 md:block"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-0.5 px-4 md:gap-1 lg:gap-2">
        {items.map((item) => (
          <DashboardNavLink key={item.to} item={item} variant="secondary" />
        ))}
      </div>
    </nav>
  );
};
