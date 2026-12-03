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
import { Star } from 'lucide-react';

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
}

interface LibraryAnalyticsPanelProps {
  analytics: LibraryAnalyticsPayload | null;
  onRefresh: () => void;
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
  } = analytics;

  return (
    <div className="space-y-8">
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
    </div>
  );
};
