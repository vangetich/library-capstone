import {
  BookingStatus,
  BorrowStatus,
  FineStatus,
  MembershipStatus,
  PaymentStatus,
  PrismaClient,
  WaitlistStatus,
} from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { FineService, fineService } from './fine.service';

export type AnalyticsRange = '30d' | '6m' | '12m';

function safeArray<T>(val: T[] | null | undefined): T[] {
  return Array.isArray(val) ? val : [];
}

function safeCount(val: number | null | undefined): number {
  return typeof val === 'number' && !Number.isNaN(val) ? val : 0;
}

export class AnalyticsService {
  private fines?: FineService;

  constructor(private prisma: PrismaClient = defaultPrisma, fines?: FineService) {
    this.fines = fines ?? (prisma === defaultPrisma ? fineService : undefined);
  }

  async getLibraryAnalytics(range: AnalyticsRange = '6m') {
    if (this.fines) {
      try {
        await this.fines.syncOverdueFines();
      } catch {
        // Non-blocking sync
      }
    }

    const now = new Date();
    const monthsCount = range === '12m' ? 12 : range === '30d' ? 1 : 6;
    const rangeStart =
      range === '30d'
        ? new Date(now.getTime() - 30 * 86_400_000)
        : new Date(now.getFullYear(), now.getMonth() - (monthsCount - 1), 1);

    const [
      totalBooks,
      totalUsers,
      totalReviews,
      borrowsRaw,
      bookingsRaw,
      finesRaw,
      booksWithActivityRaw,
      activeUsersRaw,
      categoryGroupsRaw,
      waitlistsRaw,
      paymentsRaw,
      marginaliaCountRaw,
      foliosCountRaw,
      readingListCountRaw,
      searchesRaw,
      eventsRaw,
      africanCountRaw,
      dormantCountRaw,
    ] = await Promise.all([
      this.prisma.book.count(),
      this.prisma.user.count(),
      this.prisma.review.count(),
      this.prisma.borrowRequest.findMany({
        select: {
          id: true,
          status: true,
          dueDate: true,
          returnDate: true,
          createdAt: true,
          bookId: true,
        },
      }),
      this.prisma.booking.findMany({
        where: { status: BookingStatus.CONFIRMED },
        select: {
          id: true,
          roomName: true,
          startTime: true,
          endTime: true,
        },
      }),
      this.prisma.fine.findMany({
        select: { amountKes: true, status: true },
      }),
      this.prisma.book.findMany({
        take: 150,
        orderBy: [{ borrowRequests: { _count: 'desc' } }],
        select: {
          id: true,
          title: true,
          author: true,
          category: true,
          availableCopies: true,
          totalCopies: true,
          reviews: { select: { rating: true } },
          _count: { select: { borrowRequests: true } },
        },
      }),
      this.prisma.user.findMany({
        take: 100,
        select: {
          id: true,
          name: true,
          email: true,
          membershipStatus: true,
          trialEndsAt: true,
          gamification: { select: { xp: true, level: true } },
          _count: { select: { borrowRequests: true, reviews: true, bookings: true } },
        },
      }),
      this.prisma.book.groupBy({
        by: ['category'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 8,
      }),
      Promise.resolve(
        this.prisma.waitlist?.findMany({
          where: { status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] } },
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                category: true,
                availableCopies: true,
                totalCopies: true,
              },
            },
          },
        })
      ).catch(() => []),
      Promise.resolve(
        this.prisma.membershipPayment?.findMany({
          where: { status: PaymentStatus.COMPLETED },
          select: { amountCents: true, paidAt: true },
        })
      ).catch(() => []),
      Promise.resolve(this.prisma.marginaliaNote?.count()).catch(() => 0),
      Promise.resolve(this.prisma.folio?.count()).catch(() => 0),
      Promise.resolve(this.prisma.readingList?.count()).catch(() => 0),
      Promise.resolve(
        this.prisma.searchTelemetry?.findMany({
          where: { createdAt: { gte: rangeStart } },
          orderBy: { createdAt: 'desc' },
          take: 2000,
        })
      ).catch(() => []),
      Promise.resolve(
        this.prisma.interactionEvent?.findMany({
          where: { createdAt: { gte: rangeStart } },
          orderBy: { createdAt: 'desc' },
          take: 4000,
        })
      ).catch(() => []),
      Promise.resolve(
        this.prisma.book.count({
          where: {
            OR: [
              { category: { startsWith: 'African' } },
              { region: { contains: 'Africa', mode: 'insensitive' } },
            ],
          },
        })
      ).catch(() => 0),
      Promise.resolve(
        this.prisma.book.count({
          where: {
            borrowRequests: { none: {} },
            reviews: { none: {} },
            readingLists: { none: {} },
          },
        })
      ).catch(() => 0),
    ]);

    const borrows = safeArray(borrowsRaw);
    const bookings = safeArray(bookingsRaw);
    const fines = safeArray(finesRaw);
    const booksWithActivity = safeArray(booksWithActivityRaw);
    const activeUsers = safeArray(activeUsersRaw);
    const categoryGroups = safeArray(categoryGroupsRaw);
    const waitlists = safeArray(waitlistsRaw as any[]);
    const payments = safeArray(paymentsRaw as any[]);
    const searches = safeArray(searchesRaw as any[]);
    const events = safeArray(eventsRaw as any[]);

    const pendingBorrows = borrows.filter((b) => b.status === BorrowStatus.PENDING).length;
    const activeBorrows = borrows.filter((b) => b.status === BorrowStatus.APPROVED).length;
    const returnedBorrows = borrows.filter((b) => b.status === BorrowStatus.RETURNED).length;
    const overdueBorrows = borrows.filter(
      (b) => b.status === BorrowStatus.APPROVED && b.dueDate && b.dueDate < now
    ).length;

    const outstandingFinesKes = fines
      .filter((f) => f.status === FineStatus.UNPAID)
      .reduce((sum, f) => sum + f.amountKes, 0);
    const collectedFinesKes = fines
      .filter((f) => f.status === FineStatus.PAID)
      .reduce((sum, f) => sum + f.amountKes, 0);

    // Most Borrowed & Least Borrowed
    const shapedBooks = booksWithActivity.map((b) => {
      const reviewCount = b.reviews.length;
      const averageRating =
        reviewCount > 0
          ? Number((b.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount).toFixed(2))
          : 0;
      return {
        id: b.id,
        title: b.title,
        author: b.author,
        category: b.category,
        borrowCount: b._count.borrowRequests,
        availableCopies: b.availableCopies,
        totalCopies: b.totalCopies,
        averageRating,
        reviewCount,
      };
    });

    const mostBorrowed = [...shapedBooks]
      .sort((a, b) => b.borrowCount - a.borrowCount)
      .slice(0, 6);

    const leastBorrowed = [...shapedBooks]
      .sort((a, b) => a.borrowCount - b.borrowCount)
      .slice(0, 6);

    const highestRated = shapedBooks
      .filter((b) => b.reviewCount > 0)
      .sort((a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount)
      .slice(0, 6);

    // Most Active Readers
    const mostActiveReaders = activeUsers
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        borrowsCount: u._count.borrowRequests,
        reviewsCount: u._count.reviews,
        bookingsCount: u._count.bookings,
        xp: u.gamification?.xp ?? 0,
        level: u.gamification?.level ?? 1,
        activityScore:
          u._count.borrowRequests * 3 + u._count.reviews * 2 + u._count.bookings,
      }))
      .sort((a, b) => b.activityScore - a.activityScore || b.xp - a.xp)
      .slice(0, 6);

    // Room Utilization Rate
    const ROOM_CAPACITY_HOURS = 240;
    const roomMap = new Map<string, { bookingsCount: number; totalHours: number }>();
    for (const bk of bookings) {
      const durationHours = Math.max(
        0.5,
        (bk.endTime.getTime() - bk.startTime.getTime()) / (1000 * 60 * 60)
      );
      const curr = roomMap.get(bk.roomName) || { bookingsCount: 0, totalHours: 0 };
      curr.bookingsCount += 1;
      curr.totalHours += durationHours;
      roomMap.set(bk.roomName, curr);
    }

    const roomUtilization = Array.from(roomMap.entries())
      .map(([roomName, data]) => ({
        roomName,
        bookingsCount: data.bookingsCount,
        totalHours: Number(data.totalHours.toFixed(1)),
        utilizationRate: Math.min(
          100,
          Math.round((data.totalHours / ROOM_CAPACITY_HOURS) * 100)
        ),
      }))
      .sort((a, b) => b.totalHours - a.totalHours);

    const avgRoomUtilization =
      roomUtilization.length > 0
        ? Math.round(
            roomUtilization.reduce((s, r) => s + r.utilizationRate, 0) /
              roomUtilization.length
          )
        : 0;

    // Circulation Trend Buckets (Seasonal 30d / 6m / 12m)
    const monthBuckets: Array<{ key: string; month: string; borrows: number; returns: number }> = [];
    if (range === '30d') {
      for (let w = 3; w >= 0; w -= 1) {
        const start = new Date(now.getTime() - (w + 1) * 7 * 86_400_000);
        const end = new Date(now.getTime() - w * 7 * 86_400_000);
        const bCount = borrows.filter((b) => b.createdAt >= start && b.createdAt < end).length;
        const rCount = borrows.filter(
          (b) => b.returnDate && b.returnDate >= start && b.returnDate < end
        ).length;
        monthBuckets.push({
          key: `W-${w}`,
          month: w === 0 ? 'THIS WK' : `${w}W AGO`,
          borrows: bCount,
          returns: rCount,
        });
      }
    } else {
      for (let offset = monthsCount - 1; offset >= 0; offset -= 1) {
        const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
        monthBuckets.push({ key, month: label, borrows: 0, returns: 0 });
      }
      const bucketMap = new Map(monthBuckets.map((m) => [m.key, m]));
      for (const b of borrows) {
        if (b.createdAt >= rangeStart) {
          const key = `${b.createdAt.getFullYear()}-${String(b.createdAt.getMonth() + 1).padStart(
            2,
            '0'
          )}`;
          const bucket = bucketMap.get(key);
          if (bucket) bucket.borrows += 1;
        }
        if (b.returnDate && b.returnDate >= rangeStart) {
          const key = `${b.returnDate.getFullYear()}-${String(
            b.returnDate.getMonth() + 1
          ).padStart(2, '0')}`;
          const bucket = bucketMap.get(key);
          if (bucket) bucket.returns += 1;
        }
      }
    }

    const categoryDistribution = categoryGroups.map((g) => ({
      category: g.category,
      volumes: g._count.id,
    }));

    // 1. Actionable Admin Alerts: High Hold-to-Copy Reorder Candidates
    const holdByBook = new Map<
      string,
      {
        bookId: string;
        title: string;
        author: string;
        category: string;
        availableCopies: number;
        totalCopies: number;
        waitlistCount: number;
      }
    >();
    for (const wl of waitlists) {
      if (!wl?.book) continue;
      const existing = holdByBook.get(wl.book.id) || {
        bookId: wl.book.id,
        title: wl.book.title,
        author: wl.book.author,
        category: wl.book.category,
        availableCopies: wl.book.availableCopies,
        totalCopies: wl.book.totalCopies,
        waitlistCount: 0,
      };
      existing.waitlistCount += 1;
      holdByBook.set(wl.book.id, existing);
    }
    const reorderCandidates = Array.from(holdByBook.values())
      .map((item) => ({
        ...item,
        holdToCopyRatio: Number(
          (item.waitlistCount / Math.max(1, item.totalCopies)).toFixed(2)
        ),
      }))
      .sort((a, b) => b.holdToCopyRatio - a.holdToCopyRatio || b.waitlistCount - a.waitlistCount)
      .slice(0, 6);

    // 2. Membership & Trial Conversion Telemetry
    let trialCount = 0;
    let activeCount = 0;
    let expiredCount = 0;
    let suspendedCount = 0;
    let expiringTrialsCount = 0;
    const threeDaysFromNow = new Date(now.getTime() + 3 * 86_400_000);

    for (const u of activeUsers) {
      const st = (u as any).membershipStatus as MembershipStatus | undefined;
      const endsAt = (u as any).trialEndsAt as Date | null | undefined;
      if (st === MembershipStatus.ACTIVE) {
        activeCount += 1;
      } else if (st === MembershipStatus.SUSPENDED) {
        suspendedCount += 1;
      } else if (st === MembershipStatus.EXPIRED || (st === MembershipStatus.TRIAL && endsAt && endsAt <= now)) {
        expiredCount += 1;
      } else {
        trialCount += 1;
        if (endsAt && endsAt > now && endsAt <= threeDaysFromNow) {
          expiringTrialsCount += 1;
        }
      }
    }

    const totalRevenueCents = payments.reduce((sum, p) => sum + (p.amountCents || 0), 0);
    const eligibleDenominator = Math.max(1, trialCount + activeCount + expiredCount);
    const trialToPaidRatePct = Math.round((activeCount / eligibleDenominator) * 100);

    // 3. Search Friction & Zero-Result Queries (Privacy-First Telemetry)
    const zeroResultMap = new Map<string, number>();
    let zeroResultCount = 0;
    let clickedSearchCount = 0;
    const filterCounts = new Map<string, number>();

    for (const s of searches) {
      if (s.resultCount === 0) {
        zeroResultCount += 1;
        zeroResultMap.set(s.query, (zeroResultMap.get(s.query) || 0) + 1);
      }
      if (s.clickedBook) clickedSearchCount += 1;
      if (s.filterFacet) {
        filterCounts.set(s.filterFacet, (filterCounts.get(s.filterFacet) || 0) + 1);
      }
    }

    const zeroResultSearches = Array.from(zeroResultMap.entries())
      .map(([query, count]) => ({ query, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Funnel, Filter Usage, Device & Accessibility Profiles
    const funnelCounts = new Map<string, number>();
    const deviceProfiles = { mobile: 0, tablet: 0, desktop: 0 };
    let darkEvents = 0;
    let reducedMotionEvents = 0;

    for (const ev of events) {
      if (ev.eventType === 'FILTER_USE') {
        filterCounts.set(ev.eventName, (filterCounts.get(ev.eventName) || 0) + 1);
      }
      if (ev.eventType === 'FUNNEL_STEP' || ev.eventType === 'PAGE_VIEW') {
        funnelCounts.set(ev.eventName, (funnelCounts.get(ev.eventName) || 0) + 1);
      }
      if (ev.eventType === 'SEARCH_CLICK') {
        clickedSearchCount += 1;
      }
      if (ev.deviceBucket === 'mobile') deviceProfiles.mobile += 1;
      else if (ev.deviceBucket === 'tablet') deviceProfiles.tablet += 1;
      else deviceProfiles.desktop += 1;

      if (ev.themeMode === 'nocturne') darkEvents += 1;
      if (ev.reducedMotion) reducedMotionEvents += 1;
    }

    const topFilters = Array.from(filterCounts.entries())
      .map(([facet, count]) => ({ facet, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const funnel = [
      { stage: 'Landing', count: funnelCounts.get('page:/') || 0 },
      {
        stage: 'Catalog & Study',
        count: (funnelCounts.get('page:/catalog') || 0) + (funnelCounts.get('page:/app') || 0),
      },
      { stage: 'Book Detail', count: funnelCounts.get('page:/books') || 0 },
      { stage: 'User Portal', count: funnelCounts.get('page:/scholar') || 0 },
      { stage: 'Loans & Rooms', count: borrows.length + bookings.length },
    ];

    const totalEvents = Math.max(1, events.length);
    const totalSearches = searches.length;

    // 4. Digital vs. Physical Engagement + African Archive Health
    const marginaliaCount = safeCount(marginaliaCountRaw);
    const foliosCount = safeCount(foliosCountRaw);
    const readingListCount = safeCount(readingListCountRaw);
    const digitalActions = marginaliaCount + foliosCount + readingListCount + totalSearches;
    const physicalActions = borrows.length + bookings.length;
    const africanVolumes = safeCount(africanCountRaw);

    return {
      range,
      kpis: {
        totalBooks,
        totalUsers,
        totalReviews,
        pendingBorrows,
        activeBorrows,
        overdueBorrows,
        returnedBorrows,
        confirmedBookings: bookings.length,
        avgRoomUtilization,
        outstandingFinesKes,
        collectedFinesKes,
      },
      mostBorrowed,
      leastBorrowed,
      highestRated,
      mostActiveReaders,
      roomUtilization,
      categoryDistribution,
      monthlyTrend: monthBuckets.map(({ month, borrows: bCount, returns }) => ({
        month,
        borrows: bCount,
        returns,
      })),
      actionableAlerts: {
        reorderCandidates,
        zeroResultSearches,
        expiringTrialsCount,
        dormantVolumesCount: safeCount(dormantCountRaw),
      },
      membershipAnalytics: {
        trialCount,
        activeCount,
        expiredCount,
        suspendedCount,
        trialToPaidRatePct,
        totalRevenueUsd: Number((totalRevenueCents / 100).toFixed(2)),
        paymentsCount: payments.length,
      },
      engagementComparison: {
        digitalActions,
        physicalActions,
        breakdown: [
          { label: 'Reading List', count: readingListCount, channel: 'DIGITAL' },
          { label: 'Marginalia', count: marginaliaCount, channel: 'DIGITAL' },
          { label: 'Custom Folios', count: foliosCount, channel: 'DIGITAL' },
          { label: 'OPAC Searches', count: totalSearches, channel: 'DIGITAL' },
          { label: 'Book Loans', count: borrows.length, channel: 'PHYSICAL' },
          { label: 'Room Bookings', count: bookings.length, channel: 'PHYSICAL' },
        ],
        africanArchiveStats: {
          totalVolumes: africanVolumes,
          shareOfCatalogPct:
            totalBooks > 0 ? Math.round((africanVolumes / totalBooks) * 100) : 0,
        },
      },
      discoveryTelemetry: {
        totalSearches,
        zeroResultCount,
        zeroResultRatePct:
          totalSearches > 0 ? Math.round((zeroResultCount / totalSearches) * 100) : 0,
        searchClickThroughRatePct:
          totalSearches > 0
            ? Math.min(100, Math.round((clickedSearchCount / totalSearches) * 100))
            : 0,
        topFilters,
        funnel,
        deviceProfiles,
        accessibilityProfiles: {
          darkModePct: events.length > 0 ? Math.round((darkEvents / totalEvents) * 100) : 0,
          reducedMotionPct:
            events.length > 0 ? Math.round((reducedMotionEvents / totalEvents) * 100) : 0,
        },
      },
    };
  }
}

export const analyticsService = new AnalyticsService();
