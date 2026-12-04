import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  Download,
  Monitor,
  SearchX,
  ShieldCheck,
  Smartphone,
  Star,
  Tablet,
} from 'lucide-react';

export type AnalyticsRange = '30d' | '6m' | '12m';

export interface LibraryAnalyticsPayload {
  kpis: {
    totalBooks: number;
    totalUsers: number;
    totalReviews: number;
    pendingBorrows: number;
    activeBorrows: number;
    overdueBorrows: number;
    returnedBorrows: number;
    confirmedBookings: number;
    avgRoomUtilization: number;
    outstandingFinesKes: number;
    collectedFinesKes: number;
  };
  mostBorrowed: Array<{
    id: string;
    title: string;
    author: string;
    category: string;
    borrowCount: number;
    availableCopies: number;
    totalCopies: number;
  }>;
  leastBorrowed: Array<{
    id: string;
    title: string;
    author: string;
    category: string;
    borrowCount: number;
    availableCopies: number;
    totalCopies: number;
  }>;
  highestRated: Array<{
    id: string;
    title: string;
    author: string;
    category: string;
    averageRating: number;
    reviewCount: number;
  }>;
  mostActiveReaders: Array<{
    id: string;
    name: string;
    email: string;
    borrowsCount: number;
    reviewsCount: number;
    bookingsCount: number;
    xp: number;
    level: number;
  }>;
  roomUtilization: Array<{
    roomName: string;
    bookingsCount: number;
    totalHours: number;
    utilizationRate: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    volumes: number;
  }>;
  monthlyTrend: Array<{
    month: string;
    borrows: number;
    returns: number;
  }>;
  range?: AnalyticsRange;
  actionableAlerts?: {
    reorderCandidates: Array<{
      bookId: string;
      title: string;
      author: string;
      category: string;
      availableCopies: number;
      totalCopies: number;
      waitlistCount: number;
      holdToCopyRatio: number;
    }>;
    zeroResultSearches: Array<{ query: string; count: number }>;
    expiringTrialsCount: number;
    dormantVolumesCount: number;
  };
  membershipAnalytics?: {
    trialCount: number;
    activeCount: number;
    expiredCount: number;
    suspendedCount: number;
    trialToPaidRatePct: number;
    totalRevenueUsd: number;
    paymentsCount: number;
  };
  engagementComparison?: {
    digitalActions: number;
    physicalActions: number;
    breakdown: Array<{ label: string; count: number; channel: string }>;
    africanArchiveStats: {
      totalVolumes: number;
      shareOfCatalogPct: number;
    };
  };
  discoveryTelemetry?: {
    totalSearches: number;
    zeroResultCount: number;
    zeroResultRatePct: number;
    searchClickThroughRatePct: number;
    topFilters: Array<{ facet: string; count: number }>;
    funnel: Array<{ stage: string; count: number }>;
    deviceProfiles: { mobile: number; tablet: number; desktop: number };
    accessibilityProfiles: { darkModePct: number; reducedMotionPct: number };
  };
}

interface LibraryAnalyticsPanelProps {
  analytics: LibraryAnalyticsPayload | null;
  onRefresh: () => void;
  range?: AnalyticsRange;
  onRangeChange?: (range: AnalyticsRange) => void;
}

const SWISS_TOOLTIP_STYLE: React.CSSProperties = {
  borderRadius: '0px',
  border: '1px solid var(--hairline-rule)',
  backgroundColor: 'var(--canvas-primary)',
  color: 'var(--ink-primary)',
  fontSize: '11px',
  fontFamily: '"JetBrains Mono", monospace',
  boxShadow: 'none',
};

export const LibraryAnalyticsPanel: React.FC<LibraryAnalyticsPanelProps> = ({
  analytics,
  onRefresh,
  range = '6m',
  onRangeChange,
}) => {
  if (!analytics) {
    return (
      <div className="athena-card p-10 text-center font-mono text-xs text-[var(--ink-secondary)]">
        Analytics telemetry unavailable.{' '}
        <button type="button" onClick={onRefresh} className="underline">
          Retry
        </button>
      </div>
    );
  }

  const {
    kpis,
    mostBorrowed,
    leastBorrowed,
    highestRated,
    mostActiveReaders,
    roomUtilization,
    categoryDistribution,
    monthlyTrend,
    actionableAlerts,
    membershipAnalytics,
    engagementComparison,
    discoveryTelemetry,
  } = analytics;

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Timeframe', range],
      ['Total Books', String(kpis.totalBooks)],
      ['Total Users', String(kpis.totalUsers)],
      ['Active Borrows', String(kpis.activeBorrows)],
      ['Overdue Borrows', String(kpis.overdueBorrows)],
      ['Confirmed Room Bookings', String(kpis.confirmedBookings)],
      ['Avg Room Utilization (%)', String(kpis.avgRoomUtilization)],
      ['Outstanding Fines (KES)', String(kpis.outstandingFinesKes)],
      ['Collected Fines (KES)', String(kpis.collectedFinesKes)],
      ...(membershipAnalytics
        ? [
            ['Trial Members', String(membershipAnalytics.trialCount)],
            ['Active Paid Members', String(membershipAnalytics.activeCount)],
            ['Trial-to-Paid Conversion (%)', String(membershipAnalytics.trialToPaidRatePct)],
            ['One-Time Membership Revenue (USD)', String(membershipAnalytics.totalRevenueUsd)],
          ]
        : []),
      ...(discoveryTelemetry
        ? [
            ['Total OPAC Searches', String(discoveryTelemetry.totalSearches)],
            ['Zero-Result Search Rate (%)', String(discoveryTelemetry.zeroResultRatePct)],
          ]
        : []),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `athenalib-analytics-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Seasonal Timeframe Selector + Export Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline-rule)] pb-4">
        <div className="flex items-center gap-2" role="tablist" aria-label="Analytics timeframe">
          {(
            [
              { key: '30d', label: '30 Days' },
              { key: '6m', label: '6 Months' },
              { key: '12m', label: '12 Months (YoY)' },
            ] as { key: AnalyticsRange; label: string }[]
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              role="tab"
              aria-selected={range === opt.key}
              onClick={() => onRangeChange?.(opt.key)}
              className={`min-h-[38px] border px-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                range === opt.key
                  ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                  : 'border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="swiss-btn-ghost inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-[10px]"
        >
          <Download strokeWidth={1.5} className="h-3.5 w-3.5" />
          Export CSV Report
        </button>
      </div>

      {/* Actionable Admin Triggers Banner */}
      {actionableAlerts && (
        <section
          aria-label="Actionable Librarian Triggers"
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          <div className="athena-card border-l-2 border-l-[var(--accent-ochre)] p-4">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-ochre)]">
              <AlertTriangle strokeWidth={1.5} className="h-3.5 w-3.5" />
              HIGH HOLD-TO-COPY REORDER QUEUE
            </p>
            <p className="tabular-mono mt-1.5 font-serif text-2xl text-[var(--ink-primary)]">
              {actionableAlerts.reorderCandidates.length} title(s) flagged
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              {actionableAlerts.reorderCandidates[0]
                ? `Top hold: "${actionableAlerts.reorderCandidates[0].title}" (${actionableAlerts.reorderCandidates[0].waitlistCount} waiting)`
                : 'No hold bottlenecks right now.'}
            </p>
          </div>

          <div className="athena-card border-l-2 border-l-[var(--oxblood)] p-4">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--oxblood)]">
              <SearchX strokeWidth={1.5} className="h-3.5 w-3.5" />
              ZERO-RESULT SEARCH GAPS
            </p>
            <p className="tabular-mono mt-1.5 font-serif text-2xl text-[var(--ink-primary)]">
              {discoveryTelemetry?.zeroResultCount ?? 0} unmet queries
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              {actionableAlerts.zeroResultSearches[0]
                ? `Top gap: "${actionableAlerts.zeroResultSearches[0].query}"`
                : 'All recent patron searches matched catalog entries.'}
            </p>
          </div>

          <div className="athena-card border-l-2 border-l-[var(--accent-olive)] p-4">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-olive)]">
              <ShieldCheck strokeWidth={1.5} className="h-3.5 w-3.5" />
              TRIAL EXPIRATIONS &amp; DORMANT STACKS
            </p>
            <p className="tabular-mono mt-1.5 font-serif text-2xl text-[var(--ink-primary)]">
              {actionableAlerts.expiringTrialsCount} expiring trials
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              {actionableAlerts.dormantVolumesCount.toLocaleString()} zero-circulation volumes ready
              for spotlighting.
            </p>
          </div>
        </section>
      )}

      {/* Executive Analytics KPI Strip */}
      <div className="grid grid-cols-2 divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            PENDING / OVERDUE
          </p>
          <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--ink-primary)]">
            {kpis.pendingBorrows} /{' '}
            <span className={kpis.overdueBorrows > 0 ? 'text-[var(--oxblood)]' : ''}>
              {kpis.overdueBorrows}
            </span>
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
            {kpis.activeBorrows} active · {kpis.returnedBorrows} returned
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            OUTSTANDING FINES
          </p>
          <p
            className={`tabular-mono mt-1.5 font-serif text-3xl ${
              kpis.outstandingFinesKes > 0 ? 'text-[var(--oxblood)]' : 'text-[var(--ink-primary)]'
            }`}
          >
            KES {kpis.outstandingFinesKes.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
            KES 50 / day late tariff
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            ROOM UTILIZATION
          </p>
          <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--ink-primary)]">
            {kpis.avgRoomUtilization}%
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
            {kpis.confirmedBookings} confirmed reservations
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            COLLECTED FINES
          </p>
          <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--accent-olive)]">
            KES {kpis.collectedFinesKes.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
            {kpis.totalReviews} reader reviews logged
          </p>
        </div>
      </div>

      {/* Recharts Visualizations Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 6-Month Circulation Trend */}
        <div className="athena-card p-5">
          <div className="mb-4 flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                01 / CIRCULATION VELOCITY
              </p>
              <h3 className="mt-0.5 font-serif text-xl text-[var(--ink-primary)]">
                6-Month Borrows vs. Returns
              </h3>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="var(--hairline-rule)" strokeWidth={1} vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10, fill: 'var(--ink-secondary)', fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: 'var(--hairline-rule)' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: 'var(--ink-secondary)', fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={SWISS_TOOLTIP_STYLE} />
                <Legend
                  wrapperStyle={{
                    fontSize: '10px',
                    fontFamily: 'JetBrains Mono, monospace',
                    textTransform: 'uppercase',
                  }}
                />
                <Bar dataKey="borrows" name="Borrows" fill="var(--accent-olive)" radius={0} />
                <Bar dataKey="returns" name="Returns" fill="var(--accent-ochre)" radius={0} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Holdings Distribution */}
        <div className="athena-card p-5">
          <div className="mb-4 flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                02 / ARCHIVE COMPOSITION
              </p>
              <h3 className="mt-0.5 font-serif text-xl text-[var(--ink-primary)]">
                Top Categories by Volume Count
              </h3>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryDistribution}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 20, bottom: 0 }}
              >
                <CartesianGrid stroke="var(--hairline-rule)" strokeWidth={1} horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 10, fill: 'var(--ink-secondary)', fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: 'var(--hairline-rule)' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={110}
                  tick={{ fontSize: 10, fill: 'var(--ink-secondary)', fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={SWISS_TOOLTIP_STYLE} />
                <Bar dataKey="volumes" name="Volumes" fill="var(--ink-primary)" radius={0} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Room Utilization Rate */}
      <div className="athena-card p-5">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              03 / STUDY ROOM UTILIZATION
            </p>
            <h3 className="mt-0.5 font-serif text-xl text-[var(--ink-primary)]">
              Space Occupancy &amp; Booked Hours
            </h3>
          </div>
        </div>
        {roomUtilization.length === 0 ? (
          <p className="font-mono text-xs text-[var(--ink-secondary)]">
            No confirmed study room bookings recorded yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-56 w-full lg:col-span-7">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={roomUtilization} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="var(--hairline-rule)" strokeWidth={1} vertical={false} />
                  <XAxis
                    dataKey="roomName"
                    tick={{ fontSize: 10, fill: 'var(--ink-secondary)', fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: 'var(--hairline-rule)' }}
                    tickLine={false}
                  />
                  <YAxis
                    unit="%"
                    tick={{ fontSize: 10, fill: 'var(--ink-secondary)', fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={SWISS_TOOLTIP_STYLE} />
                  <Bar dataKey="utilizationRate" name="Utilization %" fill="var(--accent-olive)" radius={0} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] lg:col-span-5">
              {roomUtilization.map((room) => (
                <div
                  key={room.roomName}
                  className="flex items-center justify-between px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-medium text-[var(--ink-primary)]">{room.roomName}</p>
                    <p className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                      {room.bookingsCount} sessions · {room.totalHours}h booked
                    </p>
                  </div>
                  <span className="tabular-mono font-mono text-xs font-medium text-[var(--accent-olive)]">
                    {room.utilizationRate}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 4 Analytical Ranking Ledgers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Most Borrowed */}
        <div className="athena-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            HIGH DEMAND · MOST BORROWED
          </p>
          <ul className="mt-3 divide-y divide-[var(--hairline-rule)]">
            {mostBorrowed.map((b, idx) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="tabular-mono w-5 font-mono text-[10px] text-[var(--ink-secondary)]">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-serif text-base text-[var(--ink-primary)]">
                      {b.title}
                    </p>
                    <p className="truncate text-[11px] text-[var(--ink-secondary)]">{b.author}</p>
                  </div>
                </div>
                <span className="tabular-mono shrink-0 font-mono text-[11px] text-[var(--accent-olive)]">
                  {b.borrowCount} loans
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Highest Rated */}
        <div className="athena-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            CRITICAL ACCLAIM · HIGHEST RATED
          </p>
          {highestRated.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--ink-secondary)]">
              Ratings appear here once members submit volume reviews.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--hairline-rule)]">
              {highestRated.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-serif text-base text-[var(--ink-primary)]">
                      {b.title}
                    </p>
                    <p className="truncate text-[11px] text-[var(--ink-secondary)]">{b.author}</p>
                  </div>
                  <span className="tabular-mono inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[var(--ink-primary)]">
                    <Star strokeWidth={1.25} className="h-3 w-3 fill-accent text-accent" />
                    {b.averageRating} ({b.reviewCount})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Least Borrowed */}
        <div className="athena-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            UNDERUTILIZED · LEAST BORROWED
          </p>
          <ul className="mt-3 divide-y divide-[var(--hairline-rule)]">
            {leastBorrowed.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-serif text-base text-[var(--ink-primary)]">
                    {b.title}
                  </p>
                  <p className="truncate text-[11px] text-[var(--ink-secondary)]">
                    {b.author} · {b.category}
                  </p>
                </div>
                <span className="tabular-mono shrink-0 font-mono text-[10px] text-[var(--ink-secondary)]">
                  {b.borrowCount} loans
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Most Active Readers */}
        <div className="athena-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            SCHOLAR ENGAGEMENT · MOST ACTIVE READERS
          </p>
          <ul className="mt-3 divide-y divide-[var(--hairline-rule)]">
            {mostActiveReaders.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--ink-primary)]">{r.name}</p>
                  <p className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                    {r.borrowsCount} borrows · {r.reviewsCount} reviews · {r.bookingsCount} rooms
                  </p>
                </div>
                <span className="tabular-mono shrink-0 font-mono text-[11px] text-[var(--accent-olive)]">
                  Lv.{r.level} · {r.xp} XP
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* Privacy-First Discovery, Membership Conversion & Digital vs Physical Intelligence */}
      {(membershipAnalytics || engagementComparison || discoveryTelemetry) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Membership Funnel & Revenue */}
          {membershipAnalytics && (
            <div className="athena-card p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                MEMBERSHIP &amp; ONE-TIME REVENUE
              </p>
              <div className="mt-3 flex items-baseline justify-between border-b border-[var(--hairline-rule)] pb-3">
                <span className="tabular-mono font-serif text-3xl text-[var(--accent-olive)]">
                  ${membershipAnalytics.totalRevenueUsd.toFixed(2)}
                </span>
                <span className="tabular-mono font-mono text-[11px] text-[var(--ink-secondary)]">
                  {membershipAnalytics.trialToPaidRatePct}% PAID CONVERSION
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="border border-[var(--hairline-rule)] p-2.5">
                  <span className="text-[var(--ink-secondary)]">TRIAL</span>
                  <p className="tabular-mono mt-0.5 text-lg text-[var(--accent-ochre)]">
                    {membershipAnalytics.trialCount}
                  </p>
                </div>
                <div className="border border-[var(--hairline-rule)] p-2.5">
                  <span className="text-[var(--ink-secondary)]">ACTIVE PAID</span>
                  <p className="tabular-mono mt-0.5 text-lg text-[var(--accent-olive)]">
                    {membershipAnalytics.activeCount}
                  </p>
                </div>
                <div className="border border-[var(--hairline-rule)] p-2.5">
                  <span className="text-[var(--ink-secondary)]">EXPIRED</span>
                  <p className="tabular-mono mt-0.5 text-lg text-[var(--oxblood)]">
                    {membershipAnalytics.expiredCount}
                  </p>
                </div>
                <div className="border border-[var(--hairline-rule)] p-2.5">
                  <span className="text-[var(--ink-secondary)]">SUSPENDED</span>
                  <p className="tabular-mono mt-0.5 text-lg text-[var(--ink-primary)]">
                    {membershipAnalytics.suspendedCount}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Digital vs Physical + African Archive Share */}
          {engagementComparison && (
            <div className="athena-card p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                DIGITAL VS. PHYSICAL ENGAGEMENT
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 border-b border-[var(--hairline-rule)] pb-3">
                <div>
                  <span className="font-mono text-[10px] text-[var(--ink-secondary)]">
                    DIGITAL STUDY
                  </span>
                  <p className="tabular-mono font-serif text-2xl text-[var(--accent-olive)]">
                    {engagementComparison.digitalActions.toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] text-[var(--ink-secondary)]">
                    LOANS &amp; ROOMS
                  </span>
                  <p className="tabular-mono font-serif text-2xl text-[var(--accent-ochre)]">
                    {engagementComparison.physicalActions.toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="mt-3 space-y-2 text-xs">
                {engagementComparison.breakdown.map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="text-[var(--ink-primary)]">{row.label}</span>
                    <span className="tabular-mono font-mono text-[11px] text-[var(--ink-secondary)]">
                      {row.count.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 border-t border-[var(--hairline-rule)] pt-2.5 font-mono text-[10px] text-[var(--accent-olive)]">
                AFRICAN HERITAGE HOLDINGS:{' '}
                {engagementComparison.africanArchiveStats.totalVolumes.toLocaleString()} VOLS (
                {engagementComparison.africanArchiveStats.shareOfCatalogPct}% OF ARCHIVE)
              </div>
            </div>
          )}

          {/* Patron Funnel, Search Friction & Device/Accessibility Profiles */}
          {discoveryTelemetry && (
            <div className="athena-card p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                DISCOVERY TELEMETRY · PRIVACY-FIRST
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 border-b border-[var(--hairline-rule)] pb-3 font-mono text-[11px]">
                <div>
                  <span className="text-[10px] text-[var(--ink-secondary)]">ZERO-RESULT RATE</span>
                  <p className="tabular-mono font-serif text-2xl text-[var(--oxblood)]">
                    {discoveryTelemetry.zeroResultRatePct}%
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--ink-secondary)]">OPAC SEARCHES</span>
                  <p className="tabular-mono font-serif text-2xl text-[var(--ink-primary)]">
                    {discoveryTelemetry.totalSearches}
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  PATRON FUNNEL
                </p>
                {discoveryTelemetry.funnel.map((step) => (
                  <div key={step.stage} className="flex items-center justify-between text-xs">
                    <span className="text-[var(--ink-primary)]">{step.stage}</span>
                    <span className="tabular-mono font-mono text-[11px] text-[var(--ink-secondary)]">
                      {step.count}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline-rule)] pt-2.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <Smartphone className="h-3 w-3" /> {discoveryTelemetry.deviceProfiles.mobile}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Tablet className="h-3 w-3" /> {discoveryTelemetry.deviceProfiles.tablet}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Monitor className="h-3 w-3" /> {discoveryTelemetry.deviceProfiles.desktop}
                </span>
                <span>DARK {discoveryTelemetry.accessibilityProfiles.darkModePct}%</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Zero-Result Queries & Reorder Detail Lists */}
      {actionableAlerts &&
        (actionableAlerts.zeroResultSearches.length > 0 ||
          actionableAlerts.reorderCandidates.length > 0) && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="athena-card p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--oxblood)]">
                ACQUISITION SIGNALS · ZERO-RESULT PATRON SEARCHES
              </p>
              {actionableAlerts.zeroResultSearches.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--ink-secondary)]">
                  No zero-result searches recorded in this timeframe.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[var(--hairline-rule)]">
                  {actionableAlerts.zeroResultSearches.map((item) => (
                    <li key={item.query} className="flex items-center justify-between py-2 text-xs">
                      <span className="font-mono text-[var(--ink-primary)]">
                        &ldquo;{item.query}&rdquo;
                      </span>
                      <span className="tabular-mono font-mono text-[10px] text-[var(--oxblood)]">
                        {item.count}× unmet
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="athena-card p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-ochre)]">
                INVENTORY VELOCITY · HIGH HOLD-TO-COPY REORDER CANDIDATES
              </p>
              {actionableAlerts.reorderCandidates.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--ink-secondary)]">
                  No waitlist hold bottlenecks detected.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[var(--hairline-rule)]">
                  {actionableAlerts.reorderCandidates.map((item) => (
                    <li key={item.bookId} className="flex items-center justify-between gap-2 py-2 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-serif text-base text-[var(--ink-primary)]">
                          {item.title}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--ink-secondary)]">
                          {item.category} · {item.availableCopies}/{item.totalCopies} on shelf
                        </p>
                      </div>
                      <span className="tabular-mono shrink-0 border border-[var(--accent-ochre)]/50 px-2 py-0.5 font-mono text-[10px] text-[var(--accent-ochre)]">
                        {item.waitlistCount} holds ({item.holdToCopyRatio}:1)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
    </div>
  );
};
