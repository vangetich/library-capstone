"use client";

import { useMemo, useRef, useState, KeyboardEvent } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";

export type ActivityCategory = "circulation" | "catalog" | "member" | "system";
export type ActivityFilter = "all" | ActivityCategory;
export type ActivityTone = "olive" | "ochre" | "oxblood" | "neutral" | "hollow";

export interface ActivityLogEvent {
  id: string;
  /** ISO timestamp (e.g., "2026-12-03T08:14:22Z") or display date/time string */
  timestamp: string;
  /** Optional explicit day label if timestamp is already time-only (e.g., "2026-12-03") */
  dateGroup?: string;
  category: ActivityCategory;
  /** Maps directly to our 6px × 6px geometric status square */
  tone: ActivityTone;
  /** Crisp uppercase ledger code, e.g., "LOAN.RETURNED", "LOAN.OVERDUE", "VOL.ACQUIRED" */
  actionCode: string;
  /** Plain-language event description rendered in Swiss Sans */
  summary: string;
  /** Optional canonical volume title rendered in Display Serif */
  subjectTitle?: string;
  /** Operator, reader, or automated service name */
  actor: string;
  /** Optional record reference (e.g., "LN-0412", "LA.STO.008", "MEM-0194") */
  referenceId?: string;
  /** Optional forensic key-value details revealed inline on click */
  metadata?: Record<string, string>;
}

interface ActivityTimelineProps {
  events: ActivityLogEvent[];
  /** Optional controlled category filter */
  categoryFilter?: ActivityFilter;
  onCategoryFilterChange?: (next: ActivityFilter) => void;
  /** Optional click handler to jump to the underlying loan/volume record */
  onInspectEvent?: (event: ActivityLogEvent) => void;
  /** Optional pagination controls for long audit histories */
  hasMore?: boolean;
  onLoadMore?: () => void;
  isLoading?: boolean;
  isLoadingMore?: boolean;
  /** Optional heading override for the top strip */
  title?: string;
}

const FILTER_TABS: { id: ActivityFilter; label: string }[] = [
  { id: "all", label: "ALL" },
  { id: "circulation", label: "CIRCULATION" },
  { id: "catalog", label: "CATALOG" },
  { id: "member", label: "MEMBERS" },
  { id: "system", label: "SYSTEM" },
];

const TONE_SQUARE: Record<ActivityTone, { square: string; code: string }> = {
  olive: {
    square: "bg-[var(--accent-olive)]",
    code: "text-[var(--ink-secondary)]",
  },
  ochre: {
    square: "bg-[var(--accent-ochre)]",
    code: "text-[var(--accent-ochre)]",
  },
  oxblood: {
    square: "bg-[var(--accent-oxblood)]",
    code: "text-[var(--accent-oxblood)]",
  },
  neutral: {
    square: "bg-[var(--ink-primary)]",
    code: "text-[var(--ink-secondary)]",
  },
  hollow: {
    square: "border border-[var(--ink-secondary)] bg-transparent",
    code: "text-[var(--ink-secondary)]",
  },
};

function parseTimestampParts(event: ActivityLogEvent): {
  dayKey: string;
  timeDisplay: string;
} {
  const parsed = Date.parse(event.timestamp);
  if (!Number.isNaN(parsed) && event.timestamp.includes("T")) {
    const d = new Date(parsed);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    const sec = String(d.getSeconds()).padStart(2, "0");
    return {
      dayKey: event.dateGroup ?? `${yyyy}-${mm}-${dd}`,
      timeDisplay: `${hh}:${min}:${sec}`,
    };
  }

  return {
    dayKey: event.dateGroup ?? "ACTIVITY LOG",
    timeDisplay: event.timestamp,
  };
}

function TimelineSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading activity log"
      className="divide-y divide-[var(--hairline-rule)]"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="grid grid-cols-12 items-center gap-4 px-6 py-3.5 md:px-8"
        >
          <div className="col-span-3 h-3 animate-pulse bg-[var(--canvas-secondary)] md:col-span-2" />
          <div className="col-span-7 space-y-2 md:col-span-8">
            <div className="h-3.5 w-3/4 animate-pulse bg-[var(--canvas-secondary)]" />
            <div className="h-2.5 w-1/3 animate-pulse bg-[var(--canvas-secondary)]" />
          </div>
          <div className="col-span-2 ml-auto h-3 w-16 animate-pulse bg-[var(--canvas-secondary)]" />
        </div>
      ))}
    </div>
  );
}

export function ActivityTimeline({
  events,
  categoryFilter,
  onCategoryFilterChange,
  onInspectEvent,
  hasMore = false,
  onLoadMore,
  isLoading = false,
  isLoadingMore = false,
  title = "AUDIT & ACTIVITY REGISTER",
}: ActivityTimelineProps) {
  const [internalFilter, setInternalFilter] = useState<ActivityFilter>("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const activeFilter = categoryFilter ?? internalFilter;

  function handleFilterChange(next: ActivityFilter) {
    if (onCategoryFilterChange) {
      onCategoryFilterChange(next);
    } else {
      setInternalFilter(next);
    }
  }

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const counts = useMemo(() => {
    const map: Record<ActivityFilter, number> = {
      all: events.length,
      circulation: 0,
      catalog: 0,
      member: 0,
      system: 0,
    };
    for (const ev of events) {
      map[ev.category] += 1;
    }
    return map;
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (activeFilter === "all") return events;
    return events.filter((ev) => ev.category === activeFilter);
  }, [events, activeFilter]);

  const groupedByDay = useMemo(() => {
    const groups: {
      dayKey: string;
      items: { event: ActivityLogEvent; timeDisplay: string; flatIndex: number }[];
    }[] = [];
    const indexByKey = new Map<string, number>();

    filteredEvents.forEach((event, flatIndex) => {
      const { dayKey, timeDisplay } = parseTimestampParts(event);
      let groupIdx = indexByKey.get(dayKey);
      if (groupIdx === undefined) {
        groupIdx = groups.length;
        indexByKey.set(dayKey, groupIdx);
        groups.push({ dayKey, items: [] });
      }
      groups[groupIdx].items.push({ event, timeDisplay, flatIndex });
    });

    return groups;
  }, [filteredEvents]);

  function handleRowKeyDown(
    e: KeyboardEvent<HTMLDivElement>,
    flatIndex: number,
    event: ActivityLogEvent
  ) {
    if ((e.target as HTMLElement).tagName === "BUTTON") return;

    if (e.key === "ArrowDown" || e.key === "j" || e.key === "J") {
      e.preventDefault();
      const next = filteredEvents[Math.min(flatIndex + 1, filteredEvents.length - 1)];
      if (next) rowRefs.current[next.id]?.focus();
    } else if (e.key === "ArrowUp" || e.key === "k" || e.key === "K") {
      e.preventDefault();
      const prev = filteredEvents[Math.max(flatIndex - 1, 0)];
      if (prev) rowRefs.current[prev.id]?.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (event.metadata && Object.keys(event.metadata).length > 0) {
        toggleExpanded(event.id);
      } else if (onInspectEvent) {
        onInspectEvent(event);
      }
    }
  }

  return (
    <section
      aria-label={title}
      className="border-y border-[var(--hairline-rule)] bg-[var(--canvas-primary)]"
    >
      {/* Top Category Filter & Register Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/35 px-6 py-3 md:px-8">
        <div className="flex flex-wrap items-center gap-6">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            {title}
          </span>

          <div
            role="tablist"
            aria-label="Filter activity log by domain"
            className="flex flex-wrap items-center gap-5"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleFilterChange(tab.id)}
                  className={`inline-flex items-baseline gap-1.5 pb-0.5 font-mono text-[11px] tracking-[0.12em] transition-colors ${
                    isActive
                      ? "border-b border-[var(--accent-olive)] font-medium text-[var(--ink-primary)]"
                      : "border-b border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[10px] tabular-nums text-[var(--ink-secondary)]">
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)] lg:inline">
          J / K Navigate · ↵ Details
        </span>
      </div>

      {/* Body: Loading / Empty / Hairline Timeline */}
      {isLoading ? (
        <TimelineSkeleton />
      ) : filteredEvents.length === 0 ? (
        <div className="px-6 py-16 md:px-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            AUDIT LOG / CLEAR
          </p>
          <p className="mt-2 max-w-[46ch] font-serif text-2xl leading-snug text-[var(--ink-primary)]">
            No circulation or system events recorded under this filter.
          </p>
          {activeFilter !== "all" && (
            <button
              type="button"
              onClick={() => handleFilterChange("all")}
              className="mt-4 border border-[var(--hairline-rule)] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:bg-[var(--ink-primary)] hover:text-[var(--canvas-primary)]"
            >
              Show All Events
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[var(--hairline-rule)]">
          {groupedByDay.map((group) => (
            <div key={group.dayKey}>
              {/* Day Section Header Bar */}
              <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/55 px-6 py-2 md:px-8">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] tabular-nums text-[var(--ink-secondary)]">
                  {group.dayKey}
                </span>
                <span className="font-mono text-[10px] tabular-nums text-[var(--ink-secondary)]">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "ENTRY" : "ENTRIES"}
                </span>
              </div>

              {/* Event Rows */}
              <div
                role="list"
                aria-label={`Events for ${group.dayKey}`}
                className="divide-y divide-[var(--hairline-rule)]"
              >
                {group.items.map(({ event, timeDisplay, flatIndex }) => {
                  const tone = TONE_SQUARE[event.tone];
                  const hasMetadata =
                    Boolean(event.metadata) &&
                    Object.keys(event.metadata ?? {}).length > 0;
                  const isExpanded = Boolean(expandedIds[event.id]);

                  return (
                    <div
                      key={event.id}
                      ref={(el) => {
                        rowRefs.current[event.id] = el;
                      }}
                      role="listitem"
                      tabIndex={0}
                      onKeyDown={(e) => handleRowKeyDown(e, flatIndex, event)}
                      onClick={() => {
                        if (hasMetadata) {
                          toggleExpanded(event.id);
                        } else if (onInspectEvent) {
                          onInspectEvent(event);
                        }
                      }}
                      className={`group relative transition-colors duration-150 ${
                        hasMetadata || onInspectEvent ? "cursor-pointer" : ""
                      } ${
                        isExpanded
                          ? "bg-[var(--canvas-secondary)]/65"
                          : "hover:bg-[var(--canvas-secondary)]/50"
                      }`}
                    >
                      {/* Subtle 2px left bar for expanded or oxblood alert rows */}
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 w-[2px] transition-opacity ${
                          isExpanded
                            ? "bg-[var(--accent-olive)] opacity-100"
                            : event.tone === "oxblood"
                              ? "bg-[var(--accent-oxblood)] opacity-80"
                              : "bg-[var(--ink-primary)] opacity-0 group-hover:opacity-20"
                        }`}
                      />

                      {/* Primary Row: Left Mono Timestamp | Center Narrative | Right Status Square */}
                      <div className="flex flex-col gap-2 px-6 py-3.5 md:flex-row md:items-center md:gap-0 md:px-8">
                        {/* Left Column: Fixed-Width Monospace Timestamp */}
                        <div className="flex items-center justify-between md:w-[132px] md:shrink-0 md:border-r md:border-[var(--hairline-rule)] md:pr-5">
                          <time
                            dateTime={event.timestamp}
                            className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]"
                          >
                            {timeDisplay}
                          </time>

                          {/* Mobile-only right action code + 6px status square */}
                          <div className="flex items-center gap-2 md:hidden">
                            <span
                              className={`font-mono text-[10px] uppercase tracking-[0.1em] ${tone.code}`}
                            >
                              {event.actionCode}
                            </span>
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 shrink-0 ${tone.square}`}
                            />
                          </div>
                        </div>

                        {/* Center Column: Plain-Language Narrative + Serif Subject */}
                        <div className="min-w-0 flex-1 md:px-6">
                          <p className="text-[13px] leading-relaxed text-[var(--ink-primary)]">
                            <span>{event.summary}</span>
                            {event.subjectTitle && (
                              <>
                                {" "}
                                <span className="font-serif text-[18px] leading-none tracking-[-0.01em] text-[var(--ink-primary)]">
                                  {event.subjectTitle}
                                </span>
                              </>
                            )}
                          </p>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--ink-secondary)]">
                            <span>{event.actor}</span>
                            {event.referenceId && (
                              <span className="font-mono text-[10px] tabular-nums">
                                · {event.referenceId}
                              </span>
                            )}
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em]">
                              · {event.category}
                            </span>
                          </div>
                        </div>

                        {/* Right Column (Desktop): Action Code + 6px Status Square + Optional Chevron/Arrow */}
                        <div className="hidden shrink-0 items-center justify-end gap-4 md:flex md:pl-4">
                          <span
                            className={`font-mono text-[10px] uppercase tracking-[0.12em] ${tone.code}`}
                          >
                            {event.actionCode}
                          </span>

                          <span
                            aria-hidden="true"
                            title={event.actionCode}
                            className={`h-1.5 w-1.5 shrink-0 ${tone.square}`}
                          />

                          {hasMetadata ? (
                            <ChevronDown
                              strokeWidth={1.25}
                              className={`h-3.5 w-3.5 text-[var(--ink-secondary)] transition-transform duration-150 ${
                                isExpanded
                                  ? "rotate-180 text-[var(--ink-primary)]"
                                  : "group-hover:text-[var(--ink-primary)]"
                              }`}
                            />
                          ) : onInspectEvent ? (
                            <ArrowRight
                              strokeWidth={1.25}
                              className="h-3.5 w-3.5 text-[var(--ink-secondary)] opacity-55 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--ink-primary)] group-hover:opacity-100"
                            />
                          ) : (
                            <span className="w-3.5" aria-hidden="true" />
                          )}
                        </div>
                      </div>

                      {/* Expandable Forensic Metadata Ledger (Zero Modals) */}
                      {hasMetadata && isExpanded && event.metadata && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="border-t border-[var(--hairline-rule)] bg-[var(--canvas-primary)]/75 px-6 py-3.5 md:pl-[188px] md:pr-8"
                        >
                          <dl className="grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
                            {Object.entries(event.metadata).map(([key, val]) => (
                              <div key={key} className="min-w-0">
                                <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                                  {key}
                                </dt>
                                <dd className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-[var(--ink-primary)]">
                                  {val}
                                </dd>
                              </div>
                            ))}
                          </dl>

                          {onInspectEvent && (
                            <div className="mt-3.5 border-t border-[var(--hairline-rule)] pt-3">
                              <button
                                type="button"
                                onClick={() => onInspectEvent(event)}
                                className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-primary)] underline decoration-[var(--hairline-rule)] underline-offset-4 transition-colors hover:decoration-[var(--ink-primary)]"
                              >
                                Open Linked Record
                                <ArrowRight
                                  className="h-3 w-3"
                                  strokeWidth={1.25}
                                />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Architectural Load-More Footer */}
      {hasMore && onLoadMore && (
        <div className="flex items-center justify-between border-t border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/35 px-6 py-3.5 md:px-8">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] tabular-nums text-[var(--ink-secondary)]">
            SHOWING {filteredEvents.length} LOGGED EVENTS
          </span>
          <button
            type="button"
            disabled={isLoadingMore}
            onClick={onLoadMore}
            className="inline-flex items-center gap-2 border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--canvas-primary)] transition-colors duration-150 hover:border-[var(--accent-olive)] hover:bg-[var(--accent-olive)] disabled:opacity-45"
          >
            {isLoadingMore ? "Retrieving Entries..." : "Load Older Entries →"}
          </button>
        </div>
      )}
    </section>
  );
}
