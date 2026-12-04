import { BorrowStatus, BookingStatus, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { evaluateCommonplaceKeychain } from './pacing.service';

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

export type BadgeTier = 'BRONZE' | 'SILVER' | 'GOLD';

export interface BadgeDefinitionMeta {
  code: string;
  name: string;
  description: string;
  category: string;
  tier: BadgeTier;
  xpBonus: number;
  target: number;
  unit: string;
}

export const BADGE_DEFINITIONS: readonly BadgeDefinitionMeta[] = [
  {
    code: 'FIRST_CHECKOUT',
    name: 'First Checkout',
    description: 'Borrow your first volume from the archive.',
    category: 'BORROWING',
    tier: 'BRONZE',
    xpBonus: 25,
    target: 1,
    unit: 'volume',
  },
  {
    code: 'BOOKWORM',
    name: 'Bookworm',
    description: 'Borrow 10 volumes across your scholarly journey.',
    category: 'BORROWING',
    tier: 'SILVER',
    xpBonus: 75,
    target: 10,
    unit: 'volumes',
  },
  {
    code: 'KNOWLEDGE_HUNTER',
    name: 'Knowledge Hunter',
    description: 'Borrow 50 volumes from the library stacks.',
    category: 'BORROWING',
    tier: 'GOLD',
    xpBonus: 200,
    target: 50,
    unit: 'volumes',
  },
  {
    code: 'CRITIC',
    name: 'Critic',
    description: 'Publish 5 critical reader reviews.',
    category: 'REVIEWING',
    tier: 'SILVER',
    xpBonus: 75,
    target: 5,
    unit: 'reviews',
  },
  {
    code: 'TOP_REVIEWER',
    name: 'Top Reviewer',
    description: 'Publish 20 critical reader reviews.',
    category: 'REVIEWING',
    tier: 'GOLD',
    xpBonus: 200,
    target: 20,
    unit: 'reviews',
  },
  {
    code: 'STUDY_CHAMPION',
    name: 'Study Champion',
    description: 'Reserve 10 study room sessions.',
    category: 'BOOKING',
    tier: 'SILVER',
    xpBonus: 100,
    target: 10,
    unit: 'sessions',
  },
  {
    code: 'FIRST_COMPLETION',
    name: 'Finis Operis',
    description: 'Complete your first volume at 100% reading progress.',
    category: 'READING',
    tier: 'BRONZE',
    xpBonus: 50,
    target: 1,
    unit: 'volume',
  },
  {
    code: 'PATIENCE_BADGE',
    name: 'Patience Badge',
    description: 'Waited in queue for a high-demand volume.',
    category: 'WAITLIST',
    tier: 'BRONZE',
    xpBonus: 40,
    target: 1,
    unit: 'waitlist',
  },
  {
    code: 'HABIT_BUILDER',
    name: 'Habit Builder',
    description: 'Complete all 4 milestones of the 14-Day Reading Habit Challenge.',
    category: 'HABIT',
    tier: 'BRONZE',
    xpBonus: 60,
    target: 4,
    unit: 'milestones',
  },
  {
    code: 'SEVEN_DAY_FLAME',
    name: 'Seven-Day Flame',
    description: 'Maintain a 7-day reading & library activity streak.',
    category: 'STREAK',
    tier: 'SILVER',
    xpBonus: 100,
    target: 7,
    unit: 'days',
  },
  {
    code: 'GRIOTS_EAR',
    name: "Griot's Ear",
    description: 'Engage with 2 volumes in African Music, Instruments, or Oral Traditions.',
    category: 'COLLECTION',
    tier: 'BRONZE',
    xpBonus: 75,
    target: 2,
    unit: 'volumes',
  },
  {
    code: 'TIMBUKTU_SCHOLAR',
    name: 'Timbuktu Scholar',
    description: 'Engage with 3 volumes in African Art, Ancient Culture, History, or Languages.',
    category: 'COLLECTION',
    tier: 'SILVER',
    xpBonus: 90,
    target: 3,
    unit: 'volumes',
  },
  {
    code: 'POLYMATH',
    name: 'Archival Polymath',
    description: 'Explore volumes across 4 or more distinct archive categories.',
    category: 'COLLECTION',
    tier: 'GOLD',
    xpBonus: 150,
    target: 4,
    unit: 'categories',
  },
] as const;

const BADGE_META_BY_CODE = new Map<string, BadgeDefinitionMeta>(
  BADGE_DEFINITIONS.map((b) => [b.code, b])
);

const GRIOT_CATEGORIES = new Set([
  'African Music',
  'African Instruments',
  'African Oral Traditions',
  'African Dance',
]);

const TIMBUKTU_CATEGORIES = new Set([
  'African Art',
  'African History',
  'African Ancient Culture',
  'African Languages',
  'African Philosophy',
  'African Architecture & Design',
  'African Textiles & Crafts',
  'African Literature',
  'West African Studies',
  'East & Horn of Africa',
  'Southern & Central Africa',
  'North African & Saharan Studies',
  'African Cinema, Cuisine & Science',
]);

export function buildActivityHeatmap(timestamps: Date[], now = new Date(), totalDays = 84) {
  const countsByDay = new Map<string, number>();
  for (const ts of timestamps) {
    const key = ts.toISOString().split('T')[0];
    countsByDay.set(key, (countsByDay.get(key) || 0) + 1);
  }

  const days: Array<{ date: string; count: number; level: 0 | 1 | 2 | 3 }> = [];
  const baseUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const msDay = 86_400_000;

  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const d = new Date(baseUtc - offset * msDay);
    const key = d.toISOString().split('T')[0];
    const count = countsByDay.get(key) || 0;
    const level: 0 | 1 | 2 | 3 = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;
    days.push({ date: key, count, level });
  }

  return days;
}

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
      streakDays?: number;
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
    if ((profile.streakDays ?? 0) >= 7) eligibleCodes.add('SEVEN_DAY_FLAME');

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

    const eightyFourDaysAgo = new Date(now.getTime() - 84 * 86_400_000);

    const [
      allBadges,
      earnedBadges,
      scholarlyStates,
      activeBorrows,
      upcomingBookings,
      marginaliaRecent,
      foliosCount,
      readingListItems,
      recentReviews,
      recentBookings,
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
      this.prisma.marginaliaNote.findMany({
        where: { userId },
        select: { createdAt: true },
      }),
      this.prisma.folio.count({ where: { userId } }),
      this.prisma.readingList.findMany({
        where: { userId },
        include: { book: { select: { id: true, category: true } } },
      }),
      this.prisma.review.findMany({
        where: { userId, createdAt: { gte: eightyFourDaysAgo } },
        select: { createdAt: true },
      }),
      this.prisma.booking.findMany({
        where: { userId, createdAt: { gte: eightyFourDaysAgo } },
        select: { createdAt: true },
      }),
    ]);

    const marginaliaCount = marginaliaRecent.length;
    const readingListCount = readingListItems.length;

    // Aggregate engaged books & categories across reading list, scholarly states, and active borrows
    const engagedBooks = new Map<string, string>();
    for (const st of scholarlyStates) engagedBooks.set(st.bookId, st.book.category);
    for (const b of activeBorrows) engagedBooks.set(b.bookId, b.book.category);
    for (const rl of readingListItems) engagedBooks.set(rl.bookId, rl.book.category);

    let griotCount = 0;
    let timbuktuCount = 0;
    const distinctCategories = new Set<string>();
    for (const cat of engagedBooks.values()) {
      distinctCategories.add(cat);
      if (GRIOT_CATEGORIES.has(cat)) griotCount += 1;
      if (TIMBUKTU_CATEGORIES.has(cat)) timbuktuCount += 1;
    }

    const completedCount = Math.max(
      profile.booksCompleted,
      scholarlyStates.filter((s) => s.percentComplete === 100 || s.status === 'Completed').length
    );

    // 14-Day Reading Habit Challenge (4 milestones)
    const habitMilestones = [
      {
        code: 'FIRST_BOOKMARK',
        title: 'Save a Volume to Reading List',
        description: 'Bookmark any book you want to explore during your trial.',
        completed: readingListCount >= 1,
        actionLabel: 'Browse Catalog',
        actionTo: '/catalog',
      },
      {
        code: 'ACTIVE_STUDY',
        title: 'Start a Reading Session',
        description: 'Borrow a volume or log your first pages on the Reading Desk.',
        completed: profile.booksBorrowed >= 1 || scholarlyStates.length >= 1,
        actionLabel: 'Classic Library Session',
        actionTo: '/app',
      },
      {
        code: 'FIRST_REFLECTION',
        title: 'Record a Note or Review',
        description: 'Capture 1 marginalia footnote or publish a book review.',
        completed: marginaliaCount >= 1 || profile.booksReviewed >= 1,
        actionLabel: 'Add Marginalia',
        actionTo: '/app',
      },
      {
        code: 'THREE_DAY_STREAK',
        title: 'Build a 3-Day Reading Streak',
        description: 'Visit and engage with the library on 3 consecutive days.',
        completed: profile.streakDays >= 3,
        actionLabel: 'Keep Streak Going',
        actionTo: '/catalog',
      },
    ];
    const habitCompletedCount = habitMilestones.filter((m) => m.completed).length;

    // Auto-grant any newly qualified collection, streak, or habit badges
    const dynamicExtraCodes: string[] = [];
    if (habitCompletedCount >= 4) dynamicExtraCodes.push('HABIT_BUILDER');
    if (profile.streakDays >= 7) dynamicExtraCodes.push('SEVEN_DAY_FLAME');
    if (griotCount >= 2) dynamicExtraCodes.push('GRIOTS_EAR');
    if (timbuktuCount >= 3) dynamicExtraCodes.push('TIMBUKTU_SCHOLAR');
    if (distinctCategories.size >= 4) dynamicExtraCodes.push('POLYMATH');

    const earnedMap = new Map(earnedBadges.map((eb) => [eb.badge.code, eb.earnedAt.toISOString()]));
    const ungrantedDynamic = dynamicExtraCodes.filter((c) => !earnedMap.has(c));
    if (ungrantedDynamic.length > 0) {
      try {
        const granted = await this.evaluateAndAwardBadges(userId, profile, ungrantedDynamic);
        for (const g of granted) {
          earnedMap.set(g.code, now.toISOString());
        }
      } catch {
        // Non-blocking auto-grant
      }
    }

    const computeBadgeProgress = (code: string, target: number): number => {
      switch (code) {
        case 'FIRST_CHECKOUT':
        case 'BOOKWORM':
        case 'KNOWLEDGE_HUNTER':
          return Math.min(target, profile.booksBorrowed);
        case 'CRITIC':
        case 'TOP_REVIEWER':
          return Math.min(target, profile.booksReviewed);
        case 'STUDY_CHAMPION':
          return Math.min(target, profile.roomsBooked);
        case 'FIRST_COMPLETION':
          return Math.min(target, completedCount);
        case 'PATIENCE_BADGE':
          return earnedMap.has('PATIENCE_BADGE') ? 1 : 0;
        case 'HABIT_BUILDER':
          return Math.min(target, habitCompletedCount);
        case 'SEVEN_DAY_FLAME':
          return Math.min(target, profile.streakDays);
        case 'GRIOTS_EAR':
          return Math.min(target, griotCount);
        case 'TIMBUKTU_SCHOLAR':
          return Math.min(target, timbuktuCount);
        case 'POLYMATH':
          return Math.min(target, distinctCategories.size);
        default:
          return earnedMap.has(code) ? target : 0;
      }
    };

    // Merge DB badges with BADGE_DEFINITIONS so new distinctions always render with progress
    const dbBadgeByCode = new Map(allBadges.map((b) => [b.code, b]));
    const orderedCodes = [
      ...BADGE_DEFINITIONS.map((b) => b.code),
      ...allBadges.map((b) => b.code).filter((c) => !BADGE_META_BY_CODE.has(c)),
    ];

    const badgeCatalog = orderedCodes.map((code) => {
      const dbBadge = dbBadgeByCode.get(code);
      const meta = BADGE_META_BY_CODE.get(code);
      const target = meta?.target ?? 1;
      const earned = earnedMap.has(code);
      const current = earned ? target : computeBadgeProgress(code, target);
      const progressPct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));

      return {
        id: dbBadge?.id || `virtual-${code}`,
        code,
        name: dbBadge?.name || meta?.name || code,
        description: dbBadge?.description || meta?.description || '',
        category: dbBadge?.category || meta?.category || 'GENERAL',
        tier: meta?.tier || 'BRONZE',
        xpBonus: meta?.xpBonus || 25,
        unit: meta?.unit || 'items',
        progressCurrent: current,
        progressTarget: target,
        progressPct,
        earned,
        earnedAt: earnedMap.get(code) || null,
      };
    });

    const africanTotalCount = griotCount + timbuktuCount;
    const weeklyQuests = [
      {
        id: 'quest-african-archive',
        title: 'Explore an African Heritage Volume',
        description: 'Bookmark or study a book in African Art, Music, History, Dance, or Languages.',
        xpReward: 50,
        progressCurrent: Math.min(1, africanTotalCount),
        progressTarget: 1,
        completed: africanTotalCount >= 1,
        actionLabel: 'Explore African Art',
        actionTo: '/catalog?category=African%20Art',
      },
      {
        id: 'quest-pages-25',
        title: 'Log 25 Pages of Active Reading',
        description: 'Update your page progress on any active volume this month.',
        xpReward: 40,
        progressCurrent: Math.min(25, profile.pagesReadThisMonth),
        progressTarget: 25,
        completed: profile.pagesReadThisMonth >= 25,
        actionLabel: 'Open Study Desk',
        actionTo: '/app',
      },
      {
        id: 'quest-study-space',
        title: 'Reserve a Quiet Study Space',
        description: 'Book a study pod or group room to lock in focused reading time.',
        xpReward: 30,
        progressCurrent: Math.min(1, profile.roomsBooked),
        progressTarget: 1,
        completed: profile.roomsBooked >= 1,
        actionLabel: 'Book Space',
        actionTo: '/bookings',
      },
    ];

    const heatmapTimestamps: Date[] = [
      ...scholarlyStates.map((s) => s.updatedAt),
      ...activeBorrows.map((b) => b.requestDate),
      ...readingListItems.map((r) => r.createdAt),
      ...marginaliaRecent.map((m) => m.createdAt),
      ...recentReviews.map((r) => r.createdAt),
      ...recentBookings.map((b) => b.createdAt),
      ...(profile.lastActivityDate ? [profile.lastActivityDate] : []),
    ];
    const activityHeatmap = buildActivityHeatmap(heatmapTimestamps, now, 84);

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
      habitChallenge: {
        completedCount: habitCompletedCount,
        totalCount: habitMilestones.length,
        percentComplete: Math.round((habitCompletedCount / habitMilestones.length) * 100),
        milestones: habitMilestones,
      },
      weeklyQuests,
      activityHeatmap,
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

  /**
   * Collision #4: Compiles a permanent, printable Personal Study Dossier
   * combining the member's Folios, Marginalia citations, Completed Volumes,
   * and Earned Archival Seals.
   */
  async getPersonalDossier(userId: string) {
    const profile = await this.ensureProfile(userId);
    const levelInfo = resolveLevel(profile.xp);

    const [user, earnedBadges, folios, marginalia, completedStates] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          memberId: true,
          membershipStatus: true,
          createdAt: true,
        },
      }),
      this.prisma.userBadge.findMany({
        where: { userId },
        include: { badge: true },
        orderBy: { earnedAt: 'desc' },
      }),
      this.prisma.folio.findMany({
        where: { userId },
        include: {
          books: {
            include: {
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true,
                  category: true,
                  era: true,
                  region: true,
                  callNumber: true,
                  isbn: true,
                },
              },
            },
            orderBy: { addedAt: 'asc' },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.marginaliaNote.findMany({
        where: { userId },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              callNumber: true,
              category: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.scholarlyState.findMany({
        where: {
          userId,
          OR: [{ percentComplete: 100 }, { status: 'Completed' }],
        },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              category: true,
              callNumber: true,
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    const keychainColophon = evaluateCommonplaceKeychain(
      marginalia.map((m) => ({
        id: m.id,
        bookId: m.bookId,
        bookTitle: m.book.title,
        bookAuthor: m.book.author,
        bookCategory: m.book.category,
        bookCallNumber: m.book.callNumber,
        citation: m.citation,
        note: m.note,
        createdAt: m.createdAt,
      }))
    );

    return {
      generatedAt: new Date().toISOString(),
      scholar: {
        name: user?.name || 'AthenaLib Scholar',
        memberId: user?.memberId || null,
        membershipStatus: user?.membershipStatus || 'TRIAL',
        level: levelInfo.level,
        levelTitle: levelInfo.title,
        xp: profile.xp,
        streakDays: profile.streakDays,
        pagesReadThisMonth: profile.pagesReadThisMonth,
      },
      colophon: {
        forgedKeys: keychainColophon.forgedKeys,
        distinctPillars: keychainColophon.distinctPillars,
        comparativeSeminarUnlocked: keychainColophon.comparativeSeminarUnlocked,
      },
      earnedSeals: earnedBadges.map((eb) => {
        const meta = BADGE_META_BY_CODE.get(eb.badge.code);
        return {
          code: eb.badge.code,
          name: eb.badge.name,
          category: eb.badge.category,
          tier: meta?.tier || 'BRONZE',
          earnedAt: eb.earnedAt.toISOString(),
        };
      }),
      folios: folios.map((f) => ({
        id: f.id,
        name: f.name,
        description: f.description,
        books: f.books.map((fb) => fb.book),
      })),
      marginalia: marginalia.map((m) => ({
        id: m.id,
        bookId: m.bookId,
        bookTitle: m.book.title,
        bookAuthor: m.book.author,
        callNumber: m.book.callNumber,
        category: m.book.category,
        citation: m.citation,
        note: m.note,
        createdAt: m.createdAt.toISOString(),
      })),
      completedVolumes: completedStates.map((cs) => ({
        bookId: cs.bookId,
        title: cs.book.title,
        author: cs.book.author,
        category: cs.book.category,
        callNumber: cs.book.callNumber,
        completedAt: (cs.completedAt || cs.updatedAt).toISOString(),
      })),
    };
  }
}

export const gamificationService = new GamificationService();
