import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient } from '@prisma/client';
import {
  BADGE_DEFINITIONS,
  buildActivityHeatmap,
  GamificationService,
  resolveLevel,
  computeNextStreak,
  XP_REWARDS,
} from '../../src/services/gamification.service';
import { StudyService } from '../../src/services/study.service';

describe('GamificationService & Reading Progress (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let gamificationService: GamificationService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    gamificationService = new GamificationService(prismaMock);
  });

  it('resolves exact scholar levels and titles across XP thresholds', () => {
    expect(resolveLevel(0)).toMatchObject({ level: 1, title: 'Beginner Reader', nextXp: 100 });
    expect(resolveLevel(99)).toMatchObject({ level: 1, title: 'Beginner Reader' });
    expect(resolveLevel(100)).toMatchObject({ level: 2, title: 'Explorer', nextXp: 300 });
    expect(resolveLevel(300)).toMatchObject({ level: 3, title: 'Researcher', nextXp: 700 });
    expect(resolveLevel(720)).toMatchObject({ level: 4, title: 'Scholar', nextXp: 1500 });
    expect(resolveLevel(1500)).toMatchObject({ level: 5, title: 'Master Reader', nextXp: null });
  });

  it('computes reading streaks across same day, consecutive day, and gaps', () => {
    const today = new Date('2026-12-03T12:00:00.000Z');
    const sameDay = new Date('2026-12-03T08:00:00.000Z');
    const yesterday = new Date('2026-12-02T20:00:00.000Z');
    const threeDaysAgo = new Date('2026-11-30T10:00:00.000Z');

    expect(computeNextStreak(null, 0, today)).toBe(1);
    expect(computeNextStreak(sameDay, 4, today)).toBe(4);
    expect(computeNextStreak(yesterday, 4, today)).toBe(5);
    expect(computeNextStreak(threeDaysAgo, 9, today)).toBe(1);
  });

  it('awards XP, levels up, and unlocks First Checkout badge on borrow activity', async () => {
    prismaMock.userGamification.findUnique.mockResolvedValue({
      id: 'g1',
      userId: 'u1',
      xp: 85,
      level: 1,
      booksBorrowed: 0,
      booksReviewed: 0,
      booksCompleted: 0,
      roomsBooked: 0,
      pagesReadThisMonth: 0,
      streakDays: 2,
      lastActivityDate: new Date('2026-12-02T10:00:00.000Z'),
      updatedAt: new Date(),
    });

    prismaMock.userGamification.update.mockResolvedValue({
      id: 'g1',
      userId: 'u1',
      xp: 105,
      level: 2,
      booksBorrowed: 1,
      booksReviewed: 0,
      booksCompleted: 0,
      roomsBooked: 0,
      pagesReadThisMonth: 0,
      streakDays: 3,
      lastActivityDate: new Date('2026-12-03T10:00:00.000Z'),
      updatedAt: new Date(),
    });

    prismaMock.badge.findMany.mockResolvedValue([
      {
        id: 'badge_first_checkout',
        code: 'FIRST_CHECKOUT',
        name: 'First Checkout',
        description: 'Borrow your first volume from the archive.',
        category: 'BORROWING',
        imageUrl: null,
        createdAt: new Date(),
      },
    ]);
    prismaMock.userBadge.findMany.mockResolvedValue([]);
    prismaMock.userBadge.create.mockResolvedValue({ id: 'ub1' } as any);

    const res = await gamificationService.recordActivity('u1', 'BORROW_BOOK', {
      now: new Date('2026-12-03T10:00:00.000Z'),
    });

    expect(res.xpAwarded).toBe(XP_REWARDS.BORROW_BOOK);
    expect(res.levelInfo.level).toBe(2);
    expect(res.levelInfo.title).toBe('Explorer');
    expect(res.newlyUnlockedBadges).toHaveLength(1);
    expect(res.newlyUnlockedBadges[0].code).toBe('FIRST_CHECKOUT');
  });

  it('computes percentComplete from pages and awards +100 XP exactly once on completion', async () => {
    const mockGamification = {
      recordActivity: vi.fn().mockResolvedValue({
        xpAwarded: 100,
        newlyUnlockedBadges: [{ code: 'FIRST_COMPLETION', name: 'Finis Operis', description: '' }],
      }),
      addPagesRead: vi.fn(),
    } as unknown as GamificationService;

    const studyService = new StudyService(prismaMock, mockGamification);

    prismaMock.book.findUnique.mockResolvedValue({ id: 'b1' } as any);
    prismaMock.scholarlyState.findUnique.mockResolvedValueOnce({
      id: 's1',
      userId: 'u1',
      bookId: 'b1',
      status: 'On Desk',
      readingProgress: 'Page 100 of 200 (50%)',
      currentPage: 100,
      totalPages: 200,
      percentComplete: 50,
      completedAt: null,
      updatedAt: new Date(),
    });
    prismaMock.scholarlyState.upsert.mockResolvedValueOnce({
      id: 's1',
      userId: 'u1',
      bookId: 'b1',
      status: 'Completed',
      readingProgress: 'Page 200 of 200 (100%)',
      currentPage: 200,
      totalPages: 200,
      percentComplete: 100,
      completedAt: new Date(),
      updatedAt: new Date(),
    });

    const firstComplete = await studyService.updateReadingProgress('u1', 'b1', {
      currentPage: 200,
      totalPages: 200,
    });

    expect(firstComplete.state.percentComplete).toBe(100);
    expect(firstComplete.xpAwarded).toBe(100);
    expect(mockGamification.recordActivity).toHaveBeenCalledWith('u1', 'COMPLETE_BOOK', {
      pagesDelta: 100,
    });

    // Updating an already-completed book must NOT double-award +100 XP
    prismaMock.scholarlyState.findUnique.mockResolvedValueOnce({
      id: 's1',
      userId: 'u1',
      bookId: 'b1',
      status: 'Completed',
      readingProgress: 'Page 200 of 200 (100%)',
      currentPage: 200,
      totalPages: 200,
      percentComplete: 100,
      completedAt: new Date('2026-12-01T00:00:00.000Z'),
      updatedAt: new Date(),
    });
    prismaMock.scholarlyState.upsert.mockResolvedValueOnce({
      id: 's1',
      userId: 'u1',
      bookId: 'b1',
      status: 'Completed',
      readingProgress: 'Page 200 of 200 (100%)',
      currentPage: 200,
      totalPages: 200,
      percentComplete: 100,
      completedAt: new Date('2026-12-01T00:00:00.000Z'),
      updatedAt: new Date(),
    });

    const repeatUpdate = await studyService.updateReadingProgress('u1', 'b1', {
      percentComplete: 100,
    });
    expect(repeatUpdate.xpAwarded).toBe(0);
    expect(mockGamification.recordActivity).toHaveBeenCalledTimes(1);
  });

  it('defines 13 tiered badges including African heritage, streak, and habit distinctions', () => {
    const codes = BADGE_DEFINITIONS.map((b) => b.code);
    expect(codes).toHaveLength(13);
    expect(codes).toContain('HABIT_BUILDER');
    expect(codes).toContain('SEVEN_DAY_FLAME');
    expect(codes).toContain('GRIOTS_EAR');
    expect(codes).toContain('TIMBUKTU_SCHOLAR');
    expect(codes).toContain('POLYMATH');
    for (const b of BADGE_DEFINITIONS) {
      expect(['BRONZE', 'SILVER', 'GOLD']).toContain(b.tier);
      expect(b.target).toBeGreaterThanOrEqual(1);
      expect(b.xpBonus).toBeGreaterThan(0);
    }
  });

  it('builds an 84-day reading rhythm heatmap with intensity levels 0-3', () => {
    const now = new Date('2026-12-04T12:00:00.000Z');
    const heatmap = buildActivityHeatmap(
      [
        new Date('2026-12-04T08:00:00.000Z'),
        new Date('2026-12-04T09:00:00.000Z'),
        new Date('2026-12-04T10:00:00.000Z'),
        new Date('2026-12-04T11:00:00.000Z'),
        new Date('2026-12-03T10:00:00.000Z'),
      ],
      now,
      84
    );

    expect(heatmap).toHaveLength(84);
    const todayCell = heatmap[heatmap.length - 1];
    const yesterdayCell = heatmap[heatmap.length - 2];
    const olderEmpty = heatmap[0];

    expect(todayCell).toEqual({ date: '2026-12-04', count: 4, level: 3 });
    expect(yesterdayCell).toEqual({ date: '2026-12-03', count: 1, level: 1 });
    expect(olderEmpty.count).toBe(0);
    expect(olderEmpty.level).toBe(0);
  });

  it('compiles a Personal Study Dossier combining folios, marginalia citations, and earned seals', async () => {
    prismaMock.userGamification.findUnique.mockResolvedValue({
      id: 'g1',
      userId: 'u1',
      xp: 350,
      level: 3,
      booksBorrowed: 3,
      booksReviewed: 1,
      booksCompleted: 1,
      roomsBooked: 1,
      pagesReadThisMonth: 180,
      streakDays: 5,
      lastActivityDate: new Date(),
      updatedAt: new Date(),
    });
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'u1',
      name: 'Ada Scholar',
      email: 'ada@library.com',
      memberId: 'ATH-2026-100201',
      membershipStatus: 'ACTIVE',
      createdAt: new Date(),
    } as any);
    prismaMock.userBadge.findMany.mockResolvedValue([
      {
        earnedAt: new Date('2026-12-01T00:00:00Z'),
        badge: { code: 'GRIOTS_EAR', name: "Griot's Ear", category: 'COLLECTION' },
      },
    ] as any);
    prismaMock.folio.findMany.mockResolvedValue([
      {
        id: 'f1',
        name: 'MUS-204: African Music & Rhythm',
        description: '6-week syllabus',
        books: [
          {
            book: {
              id: 'b1',
              title: 'Kora Traditions of Mali',
              author: 'Eric Charry',
              category: 'African Instruments',
              era: '20th Century',
              region: 'West Africa',
              callNumber: 'AFR-INS-05002',
              isbn: '978-0-1',
            },
          },
        ],
      },
    ] as any);
    prismaMock.marginaliaNote.findMany.mockResolvedValue([
      {
        id: 'm1',
        bookId: 'b1',
        citation: 'Ch. 2, p. 42',
        note: 'Explains 21-string kora bridge tuning.',
        createdAt: new Date('2026-12-03T00:00:00Z'),
        book: {
          id: 'b1',
          title: 'Kora Traditions of Mali',
          author: 'Eric Charry',
          callNumber: 'AFR-INS-05002',
          category: 'African Instruments',
        },
      },
    ] as any);
    prismaMock.scholarlyState.findMany.mockResolvedValue([] as any);

    const dossier = await gamificationService.getPersonalDossier('u1');

    expect(dossier.scholar.memberId).toBe('ATH-2026-100201');
    expect(dossier.scholar.levelTitle).toBe('Researcher');
    expect(dossier.earnedSeals[0]).toMatchObject({ code: 'GRIOTS_EAR', tier: 'BRONZE' });
    expect(dossier.folios).toHaveLength(1);
    expect(dossier.marginalia[0].citation).toBe('Ch. 2, p. 42');
  });
});
