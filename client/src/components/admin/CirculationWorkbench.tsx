"use client";

import { useState } from "react";
import { ArchivalMetricStrip } from "./ArchivalMetricStrip";
import {
  CirculationLedger,
  type CirculationFilter,
  type CirculationRecord,
} from "./CirculationLedger";

export function CirculationWorkbench({
  records,
  totalVolumes,
  onMarkReturned,
  onRenewLoan,
  onInspect,
  processingId,
  isLoading = false,
  initialFilter = "all",
}: {
  records: CirculationRecord[];
  totalVolumes: number;
  onMarkReturned: (record: CirculationRecord) => void;
  onRenewLoan: (record: CirculationRecord) => void;
  onInspect?: (record: CirculationRecord) => void;
  processingId?: string | null;
  isLoading?: boolean;
  initialFilter?: CirculationFilter;
}) {
  const [filter, setFilter] = useState<CirculationFilter>(initialFilter);

  const activeCount = records.filter((r) => r.status === "active").length;
  const dueSoonCount = records.filter((r) => r.status === "due_soon").length;
  const overdueCount = records.filter((r) => r.status === "overdue").length;

  function toggleFilter(target: CirculationFilter) {
    setFilter((prev) => (prev === target ? "all" : target));
  }

  return (
    <div className="bg-[var(--canvas-primary)]">
      <ArchivalMetricStrip
        metrics={[
          {
            id: "catalog",
            label: "CATALOG HOLDINGS",
            value: totalVolumes,
            context: `${totalVolumes.toLocaleString()} REGISTERED VOLUMES`,
            tone: "default",
            active: filter === "all",
            onClick: () => setFilter("all"),
          },
          {
            id: "active",
            label: "ACTIVE LOANS",
            value: activeCount,
            context: "CURRENTLY IN CIRCULATION",
            tone: "olive",
            active: filter === "active",
            onClick: () => toggleFilter("active"),
          },
          {
            id: "due_soon",
            label: "DUE WITHIN 72H",
            value: dueSoonCount,
            context: "REMINDER WINDOW",
            tone: "ochre",
            active: filter === "due_soon",
            onClick: () => toggleFilter("due_soon"),
          },
          {
            id: "overdue",
            label: "OVERDUE VOLUMES",
            value: overdueCount,
            context: overdueCount > 0 ? "REQUIRES REGISTRAR FOLLOW-UP" : "LEDGER CLEAR",
            tone: overdueCount > 0 ? "oxblood" : "olive",
            active: filter === "overdue",
            onClick: () => toggleFilter("overdue"),
          },
        ]}
      />

      <CirculationLedger
        records={records}
        statusFilter={filter}
        onStatusFilterChange={setFilter}
        processingId={processingId}
        isLoading={isLoading}
        onMarkReturned={onMarkReturned}
        onRenewLoan={onRenewLoan}
        onInspect={onInspect}
      />
    </div>
  );
}
