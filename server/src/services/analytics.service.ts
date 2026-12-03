import { BookingStatus, BorrowStatus, FineStatus, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { FineService, fineService } from './fine.service';

export class AnalyticsService {
  private fines?: FineService;

  constructor(private prisma: PrismaClient = defaultPrisma, fines?: FineService) {
    this.fines = fines ?? (prisma === defaultPrisma ? fineService : undefined);
  }

  async getLibraryAnalytics() {
    if (this.fines) {
      try {
        await this.fines.syncOverdueFines();
      } catch {
        // Non-blocking sync
      }
    }

    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      totalBooks,
      totalUsers,
      totalReviews,
      borrows,
      bookings,
      fines,
      booksWithActivity,
      activeUsers,
      categoryGroups,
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
        take: 30,
        select: {
          id: true,
          name: true,
          email: true,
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
    ]);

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

    // Room Utilization Rate (per room hours vs 240 monthly study hours capacity)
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

    // Last 6 Months Circulation Trend
    const monthBuckets: Array<{ key: string; month: string; borrows: number; returns: number }> = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
      monthBuckets.push({ key, month: label, borrows: 0, returns: 0 });
    }
    const bucketMap = new Map(monthBuckets.map((m) => [m.key, m]));
    for (const b of borrows) {
      if (b.createdAt >= sixMonthsAgo) {
        const key = `${b.createdAt.getFullYear()}-${String(b.createdAt.getMonth() + 1).padStart(
          2,
          '0'
        )}`;
        const bucket = bucketMap.get(key);
        if (bucket) bucket.borrows += 1;
      }
      if (b.returnDate && b.returnDate >= sixMonthsAgo) {
        const key = `${b.returnDate.getFullYear()}-${String(
          b.returnDate.getMonth() + 1
        ).padStart(2, '0')}`;
        const bucket = bucketMap.get(key);
        if (bucket) bucket.returns += 1;
      }
    }

    const categoryDistribution = categoryGroups.map((g) => ({
      category: g.category,
      volumes: g._count.id,
    }));

    return {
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
    };
  }
}

export const analyticsService = new AnalyticsService();
