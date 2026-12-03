import type { ReactNode } from "react";
import { AdminShell } from "./AdminShell";
import type { AdminNavGroup } from "./AdminNavRail";
import { ArchivalToastProvider } from "../ui/ArchivalToast";

interface AdminLayoutProps {
  children: ReactNode;
  counts?: {
    activeLoans: number;
    overdueLoans: number;
    totalVolumes: number;
    registeredReaders: number;
  };
}

export default function AdminLayout({
  children,
  counts = {
    activeLoans: 14,
    overdueLoans: 3,
    totalVolumes: 478,
    registeredReaders: 62,
  },
}: AdminLayoutProps) {
  const navGroups: AdminNavGroup[] = [
    {
      section: "CIRCULATION",
      items: [
        { label: "Overview", href: "/admin", exact: true },
        {
          label: "Active Loans",
          href: "/admin/circulation",
          count: counts.activeLoans,
          badgeTone: "olive",
        },
        {
          label: "Overdue Queue",
          href: "/admin/overdue",
          count: counts.overdueLoans,
          badgeTone: counts.overdueLoans > 0 ? "oxblood" : "default",
        },
      ],
    },
    {
      section: "CATALOGING",
      items: [
        {
          label: "Holdings Ledger",
          href: "/admin/books",
          count: counts.totalVolumes,
        },
        { label: "Acquisitions", href: "/admin/acquisitions" },
        { label: "Taxonomy & Eras", href: "/admin/taxonomy" },
      ],
    },
    {
      section: "MEMBERS",
      items: [
        {
          label: "Reader Directory",
          href: "/admin/members",
          count: counts.registeredReaders,
        },
      ],
    },
    {
      section: "SYSTEM",
      items: [
        { label: "Audit Log", href: "/admin/audit" },
        { label: "Settings", href: "/admin/settings" },
      ],
    },
  ];

  return (
    <ArchivalToastProvider>
      <AdminShell groups={navGroups} registrarLabel="REGISTRAR · DESK 01">
        {children}
      </AdminShell>
    </ArchivalToastProvider>
  );
}
