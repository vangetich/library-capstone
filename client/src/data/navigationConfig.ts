import {
  Award,
  BookOpen,
  Bookmark,
  Calendar,
  Clock,
  ShieldCheck,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavLinkConfig {
  to: string;
  label: string;
  icon: LucideIcon;
  matchPrefix?: string;
}

export const USER_PRIMARY_LINKS: NavLinkConfig[] = [
  {
    to: '/catalog',
    label: 'Library Catalog',
    icon: BookOpen,
    matchPrefix: '/books',
  },
];

export const USER_SECONDARY_LINKS: NavLinkConfig[] = [
  {
    to: '/assistant',
    label: 'Librarian AI',
    icon: Sparkles,
  },
  {
    to: '/scholar',
    label: 'User',
    icon: Award,
  },
  {
    to: '/reading-list',
    label: 'Reading',
    icon: Bookmark,
  },
  {
    to: '/borrows',
    label: 'My Borrows',
    icon: Clock,
  },
  {
    to: '/bookings',
    label: 'Space Booking',
    icon: Calendar,
  },
  {
    to: '/groups',
    label: 'Study Groups',
    icon: Users,
  },
];

export const ADMIN_LINK: NavLinkConfig = {
  to: '/admin',
  label: 'Admin',
  icon: ShieldCheck,
};

export const ADMIN_SECONDARY_LINKS: NavLinkConfig[] = [
  ...USER_SECONDARY_LINKS,
  ADMIN_LINK,
];
