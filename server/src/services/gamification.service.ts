import { BorrowStatus, BookingStatus, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';

export type GamificationEvent =
  | 'BORROW_BOOK'
  | 'RETURN_ON_TIME'
  | 'WRITE_REVIEW'
  | 'BOOK_SPACE'
  | 'COMPLETE_BOOK'
  | 'JOIN_WAITLIST'
  | 'WAITLIST_FULFILLED';

export const XP_REWARDS: Record<GamificationEvent, number> = {
  BORROW_BOOK: 20,
  RETURN_ON_TIME: 50,
  WRITE_REVIEW: 30,
  BOOK_SPACE: 15,
  COMPLETE_BOOK: 100,
  JOIN_WAITLIST: 10,
  WAITLIST_FULFILLED: 25,
};

export interface LevelDefinition {
  level: number;
  title: string;
  minXp: number;
  nextXp: number | null;
}

export const LEVELS: LevelDefinition[] = [
  { level: 1, title: 'Beginner Reader', minXp: 0, nextXp: 100 },
  { level: 2, title: 'Explorer', minXp: 100, nextXp: 300 },
  { level: 3, title: 'Researcher', minXp: 300, nextXp: 700 },
  { level: 4, title: 'Scholar', minXp: 700, nextXp: 1500 },
  { level: 5, title: 'Master Reader', minXp: 1500, nextXp: null },
];

export const BADGE_DEFINITIONS = [
  {
    code: 'FIRST_CHECKOUT',
    name: 'First Checkout',
    description: 'Borrow your first volume from the archive.',
    category: 'BORROWING',
  },
  {
    code: 'BOOKWORM',
    name: 'Bookworm',
    description: 'Borrow 10 volumes across your scholarly journey.',
    category: 'BORROWING',
  },
  {
    code: 'KNOWLEDGE_HUNTER',
    name: 'Knowledge Hunter',
    description: 'Borrow 50 volumes from the library stacks.',
    category: 'BORROWING',
  },
  {
    code: 'CRITIC',
    name: 'Critic',
    description: 'Publish 5 critical reader reviews.',
    category: 'REVIEWING',
  },
  {
    code: 'TOP_REVIEWER',
    name: 'Top Reviewer',
    description: 'Publish 20 critical reader reviews.',
    category: 'REVIEWING',
  },
  {
    code: 'STUDY_CHAMPION',
    name: 'Study Champion',
    description: 'Reserve 10 study room sessions.',
    category: 'BOOKING',
  },
  {
    code: 'FIRST_COMPLETION',
    name: 'Finis Operis',
    description: 'Complete your first volume at 100% reading progress.',
    category: 'READING',
  },
  {
    code: 'PATIENCE_BADGE',
    name: 'Patience Badge',
    description: 'Waited in queue for a high-demand volume.',
    category: 'WAITLIST',
  },
] as const;

export function resolveLevel(xp: number): LevelDefinition {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (xp >= lvl.minXp) current = lvl;
  }
  return current;
}

function toUtcDayKey(d: Date): string {
  return d.toISOString().split('T')[0];
}

export function computeNextStreak(lastActivityDate: Date | null, currentStreak: number, now: Date): number {
  if (!lastActivityDate) return Math.max(1, currentStreak || 1);
  const todayKey = toUtcDayKey(now);
  const lastKey = toUtcDayKey(lastActivityDate);
  if (todayKey === lastKey) {
    return Math.max(1, currentStreak);
  }
  const yesterday = new Date(now);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  if (toUtcDayKey(yesterday) === lastKey) {
    return Math.max(1, currentStreak) + 1;
  }
  return 1;
}

export class GamificationService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  async ensureProfile(userId: string) {
    const existing = await this.prisma.userGamification.findUnique({ where: { userId } });
    if (existing) return existing;

    // Backfill historical stats for existing scholars on first access
    const [booksBorrowed, booksReviewed, roomsBooked, booksCompleted] = await Promise.all([
      this.prisma.borrowRequest.count({
        where: { userId, status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED, BorrowStatus.RETURNED] } },
      }),
      this.prisma.review.count({ where: { userId } }),
      this.prisma.booking.count({ where: { userId, status: BookingStatus.CONFIRMED } }),
      this.prisma.scholarlyState.count({
        where: { userId, OR: [{ percentComplete: 100 }, { status: 'Completed' }] },
      }),
    ]);

    const initialXp =
      booksBorrowed * XP_REWARDS.BORROW_BOOK +
      booksReviewed * XP_REWARDS.WRITE_REVIEW +
      roomsBooked * XP_REWARDS.BOOK_SPACE +
      booksCompleted * XP_REWARDS.COMPLETE_BOOK;

    const levelDef = resolveLevel(initialXp);

    const created = await this.prisma.userGamification.create({
      data: {
        userId,
        xp: initialXp,
        level: levelDef.level,
        booksBorrowed,
        booksReviewed,
        booksCompleted,
        roomsBooked,
        streakDays: initialXp > 0 ? 1 : 0,
        lastActivityDate: initialXp > 0 ? new Date() : null,
      },
    });

    await this.evaluateAndAwardBadges(userId, created);
    return created;
  }

  async recordActivity(
    userId: string,
    event: GamificationEvent,
    options?: { pagesDelta?: number; now?: Date }
  ) {
    const now = options?.now ?? new Date();
    const profile = await this.ensureProfile(userId);
    const xpDelta = XP_REWARDS[event];
    const nextXp = profile.xp + xpDelta;
    const nextLevel = resolveLevel(nextXp).level;
    const nextStreak = computeNextStreak(profile.lastActivityDate, profile.streakDays, now);

    const updated = await this.prisma.userGamification.update({
      where: { userId },
      data: {
        xp: nextXp,
        level: nextLevel,
        streakDays: nextStreak,
        lastActivityDate: now,
        ...(event === 'BORROW_BOOK' ? { booksBorrowed: { increment: 1 } } : {}),
        ...(event === 'WRITE_REVIEW' ? { booksReviewed: { increment: 1 } } : {}),
        ...(event === 'BOOK_SPACE' ? { roomsBooked: { increment: 1 } } : {}),
        ...(event === 'COMPLETE_BOOK' ? { booksCompleted: { increment: 1 } } : {}),
        ...(options?.pagesDelta && options.pagesDelta > 0
          ? { pagesReadThisMonth: { increment: options.pagesDelta } }
          : {}),
      },
    });

    const newlyUnlocked = await this.evaluateAndAwardBadges(
      userId,
      updated,
      event === 'WAITLIST_FULFILLED' ? ['PATIENCE_BADGE'] : []
    );

    return {
      profile: updated,
      xpAwarded: xpDelta,
      levelInfo: resolveLevel(updated.xp),
      newlyUnlockedBadges: newlyUnlocked,
    };
  }

  async addPagesRead(userId: string, pagesDelta: number) {
    if (pagesDelta <= 0) return;
    const profile = await this.ensureProfile(userId);
    const now = new Date();
    await this.prisma.userGamification.update({
      where: { userId },
      data: {
        pagesReadThisMonth: { increment: pagesDelta },
        streakDays: computeNextStreak(profile.lastActivityDate, profile.streakDays, now),
        lastActivityDate: now,
      },
    });
  }

  async evaluateAndAwardBadges(
    userId: string,
    profile: {
      booksBorrowed: number;
      booksReviewed: number;
      booksCompleted: number;
      roomsBooked: number;
    },
    extraCodes: string[] = []
  ) {
    const eligibleCodes = new Set<string>(extraCodes);
    if (profile.booksBorrowed >= 1) eligibleCodes.add('FIRST_CHECKOUT');
    if (profile.booksBorrowed >= 10) eligibleCodes.add('BOOKWORM');
    if (profile.booksBorrowed >= 50) eligibleCodes.add('KNOWLEDGE_HUNTER');
    if (profile.booksReviewed >= 5) eligibleCodes.add('CRITIC');
    if (profile.booksReviewed >= 20) eligibleCodes.add('TOP_REVIEWER');
    if (profile.roomsBooked >= 10) eligibleCodes.add('STUDY_CHAMPION');
    if (profile.booksCompleted >= 1) eligibleCodes.add('FIRST_COMPLETION');

    if (eligibleCodes.size === 0) return [];

    const badges = await this.prisma.badge.findMany({
      where: { code: { in: Array.from(eligibleCodes) } },
    });
    if (!badges || badges.length === 0) return [];

    const existingUserBadges = await this.prisma.userBadge.findMany({
      where: { userId, badgeId: { in: badges.map((b) => b.id) } },
      select: { badgeId: true },
    });
    const ownedIds = new Set(existingUserBadges.map((ub) => ub.badgeId));

    const toGrant = badges.filter((b) => !ownedIds.has(b.id));
    const newlyUnlocked: Array<{ code: string; name: string; description: string }> = [];

    for (const badge of toGrant) {
      try {
        await this.prisma.userBadge.create({
          data: { userId, badgeId: badge.id },
        });
        newlyUnlocked.push({
          code: badge.code,
          name: badge.name,
          description: badge.description,
        });
      } catch {
        // Ignore concurrent duplicate grants
      }
    }

    return newlyUnlocked;
  }

  async getScholarDashboard(userId: string) {
    const profile = await this.ensureProfile(userId);
    const levelInfo = resolveLevel(profile.xp);
    const now = new Date();

    const [
      allBadges,
      earnedBadges,
      scholarlyStates,
      activeBorrows,
      upcomingBookings,
      marginaliaCount,
      foliosCount,
      readingListCount,
    ] = await Promise.all([
      this.prisma.badge.findMany({ orderBy: { createdAt: 'asc' } }),
      this.prisma.userBadge.findMany({
        where: { userId },
        include: { badge: true },
        orderBy: { earnedAt: 'desc' },
      }),
      this.prisma.scholarlyState.findMany({
        where: { userId },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              category: true,
              imageUrl: true,
              callNumber: true,
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.borrowRequest.findMany({
        where: { userId, status: BorrowStatus.APPROVED },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              category: true,
              imageUrl: true,
              callNumber: true,
            },
          },
        },
        orderBy: { dueDate: 'asc' },
      }),
      this.prisma.booking.findMany({
        where: { userId, status: BookingStatus.CONFIRMED, endTime: { gte: now } },
        orderBy: { startTime: 'asc' },
        take: 3,
      }),
      this.prisma.marginaliaNote.count({ where: { userId } }),
      this.prisma.folio.count({ where: { userId } }),
      this.prisma.readingList.count({ where: { userId } }),
    ]);

    const earnedMap = new Map(earnedBadges.map((eb) => [eb.badge.code, eb.earnedAt.toISOString()]));

    const badgeCatalog = allBadges.map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      description: b.description,
      category: b.category,
      earned: earnedMap.has(b.code),
      earnedAt: earnedMap.get(b.code) || null,
    }));

    // Build unified "Current Reading" list from ScholarlyState + Active Approved Borrows
    const stateByBookId = new Map(scholarlyStates.map((s) => [s.bookId, s]));
    const currentReadingMap = new Map<
      string,
      {
        bookId: string;
        title: string;
        author: string;
        category: string;
        imageUrl: string | null;
        status: string;
        currentPage: number;
        totalPages: number;
        percentComplete: number;
        readingProgress: string;
        dueDate: string | null;
      }
    >();

    for (const st of scholarlyStates) {
      if (st.status === 'On Desk' || (st.percentComplete > 0 && st.percentComplete < 100)) {
        currentReadingMap.set(st.bookId, {
          bookId: st.bookId,
          title: st.book.title,
          author: st.book.author,
          category: st.book.category,
          imageUrl: st.book.imageUrl,
          status: st.status,
          currentPage: st.currentPage,
          totalPages: st.totalPages,
          percentComplete: st.percentComplete,
          readingProgress: st.readingProgress,
          dueDate: null,
        });
      }
    }

    for (const borrow of activeBorrows) {
      const st = stateByBookId.get(borrow.bookId);
      const existing = currentReadingMap.get(borrow.bookId);
      if (existing) {
        existing.dueDate = borrow.dueDate ? borrow.dueDate.toISOString() : null;
      } else if (!st || st.percentComplete < 100) {
        currentReadingMap.set(borrow.bookId, {
          bookId: borrow.bookId,
          title: borrow.book.title,
          author: borrow.book.author,
          category: borrow.book.category,
          imageUrl: borrow.book.imageUrl,
          status: st?.status || 'On Desk',
          currentPage: st?.currentPage ?? 0,
          totalPages: st?.totalPages ?? 0,
          percentComplete: st?.percentComplete ?? 0,
          readingProgress: st?.readingProgress ?? '',
          dueDate: borrow.dueDate ? borrow.dueDate.toISOString() : null,
        });
      }
    }

    const completedBooks = scholarlyStates
      .filter((s) => s.percentComplete === 100 || s.status === 'Completed')
      .map((s) => ({
        bookId: s.bookId,
        title: s.book.title,
        author: s.book.author,
        category: s.book.category,
        completedAt: (s.completedAt || s.updatedAt).toISOString(),
      }));

    // Category distribution across engaged volumes
    const categoryCounts = new Map<string, number>();
    for (const st of scholarlyStates) {
      categoryCounts.set(st.book.category, (categoryCounts.get(st.book.category) || 0) + 1);
    }
    for (const b of activeBorrows) {
      if (!stateByBookId.has(b.bookId)) {
        categoryCounts.set(b.book.category, (categoryCounts.get(b.book.category) || 0) + 1);
      }
    }
    const categoryBreakdown = Array.from(categoryCounts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      gamification: {
        xp: profile.xp,
        level: levelInfo.level,
        levelTitle: levelInfo.title,
        minXp: levelInfo.minXp,
        nextXp: levelInfo.nextXp,
        streakDays: profile.streakDays,
        booksBorrowed: profile.booksBorrowed,
        booksReviewed: profile.booksReviewed,
        booksCompleted: Math.max(profile.booksCompleted, completedBooks.length),
        roomsBooked: profile.roomsBooked,
        pagesReadThisMonth: profile.pagesReadThisMonth,
      },
      stats: {
        booksReading: currentReadingMap.size,
        booksCompleted: Math.max(profile.booksCompleted, completedBooks.length),
        pagesReadThisMonth: profile.pagesReadThisMonth,
        marginaliaCount,
        foliosCount,
        readingListCount,
      },
      badges: badgeCatalog,
      currentReading: Array.from(currentReadingMap.values()),
      completedBooks: completedBooks.slice(0, 8),
      upcomingBookings: upcomingBookings.map((b) => ({
        id: b.id,
        roomName: b.roomName,
        bookingDate: b.bookingDate.toISOString(),
        startTime: b.startTime.toISOString(),
        endTime: b.endTime.toISOString(),
      })),
      categoryBreakdown,
    };
  }

  async getLeaderboard(limit = 10) {
    const rows = await this.prisma.userGamification.findMany({
      orderBy: [{ xp: 'desc' }, { booksCompleted: 'desc' }],
      take: Math.min(Math.max(1, limit), 25),
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    return rows.map((r, index) => {
      const info = resolveLevel(r.xp);
      return {
        rank: index + 1,
        userId: r.userId,
        name: r.user.name,
        xp: r.xp,
        level: info.level,
        levelTitle: info.title,
        booksBorrowed: r.booksBorrowed,
        booksCompleted: r.booksCompleted,
        streakDays: r.streakDays,
      };
    });
  }

  async recalculateProfile(userId: string) {
    const [borrows, booksReviewed, roomsBooked, booksCompleted, waitlistsCount, fulfilledWaitlists] =
      await Promise.all([
        this.prisma.borrowRequest.findMany({
          where: {
            userId,
            status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED, BorrowStatus.RETURNED] },
          },
          select: { status: true, dueDate: true, returnDate: true },
        }),
        this.prisma.review.count({ where: { userId } }),
        this.prisma.booking.count({ where: { userId, status: BookingStatus.CONFIRMED } }),
        this.prisma.scholarlyState.count({
          where: { userId, OR: [{ percentComplete: 100 }, { status: 'Completed' }] },
        }),
        this.prisma.waitlist.count({ where: { userId } }),
        this.prisma.waitlist.count({
          where: { userId, status: { in: ['NOTIFIED', 'FULFILLED'] } },
        }),
      ]);

    const booksBorrowed = borrows.length;
    const onTimeReturns = borrows.filter(
      (b) =>
        b.status === BorrowStatus.RETURNED &&
        (!b.dueDate || !b.returnDate || b.returnDate <= b.dueDate)
    ).length;

    const totalXp =
      booksBorrowed * XP_REWARDS.BORROW_BOOK +
      onTimeReturns * XP_REWARDS.RETURN_ON_TIME +
      booksReviewed * XP_REWARDS.WRITE_REVIEW +
      roomsBooked * XP_REWARDS.BOOK_SPACE +
      booksCompleted * XP_REWARDS.COMPLETE_BOOK +
      waitlistsCount * XP_REWARDS.JOIN_WAITLIST +
      fulfilledWaitlists * XP_REWARDS.WAITLIST_FULFILLED;

    const levelDef = resolveLevel(totalXp);

    const updated = await this.prisma.userGamification.upsert({
      where: { userId },
      update: {
        xp: totalXp,
        level: levelDef.level,
        booksBorrowed,
        booksReviewed,
        booksCompleted,
        roomsBooked,
      },
      create: {
        userId,
        xp: totalXp,
        level: levelDef.level,
        booksBorrowed,
        booksReviewed,
        booksCompleted,
        roomsBooked,
        streakDays: totalXp > 0 ? 1 : 0,
        lastActivityDate: totalXp > 0 ? new Date() : null,
      },
    });

    const newlyUnlockedBadges = await this.evaluateAndAwardBadges(
      userId,
      updated,
      fulfilledWaitlists > 0 ? ['PATIENCE_BADGE'] : []
    );

    return {
      profile: {
        ...updated,
        levelTitle: levelDef.title,
        minXp: levelDef.minXp,
        nextXp: levelDef.nextXp,
      },
      breakdown: {
        booksBorrowed,
        onTimeReturns,
        booksReviewed,
        roomsBooked,
        booksCompleted,
        waitlistsCount,
      },
      newlyUnlockedBadges,
    };
  }
}

export const gamificationService = new GamificationService();
