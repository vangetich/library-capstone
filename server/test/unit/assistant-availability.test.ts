import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient } from '@prisma/client';
import { BookService } from '../../src/services/book.service';
import { AssistantService } from '../../src/services/assistant.service';
import { RecommendationService } from '../../src/services/recommendation.service';

describe('BookService.predictAvailability & AssistantService (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let bookService: BookService;
  let recommendationMock: { getRecommendationsForUser: ReturnType<typeof vi.fn> };
  let assistantService: AssistantService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    bookService = new BookService(prismaMock);
    recommendationMock = {
      getRecommendationsForUser: vi.fn().mockResolvedValue([]),
    };
    assistantService = new AssistantService(
      prismaMock,
      recommendationMock as unknown as RecommendationService
    );
  });

  describe('predictAvailability', () => {
    it('returns immediate HIGH-confidence availability when copies are on shelf', async () => {
      prismaMock.book.findUnique.mockResolvedValue({
        id: 'b1',
        availableCopies: 2,
        totalCopies: 3,
      } as any);
      prismaMock.borrowRequest.findMany
        .mockResolvedValueOnce([] as any)
        .mockResolvedValueOnce([] as any);
      prismaMock.waitlist.count.mockResolvedValue(0);

      const now = new Date('2026-12-03T12:00:00.000Z');
      const pred = await bookService.predictAvailability('b1', undefined, now);

      expect(pred.availableNow).toBe(true);
      expect(pred.estimatedWaitDays).toBe(0);
      expect(pred.confidence).toBe('HIGH');
    });

    it('forecasts estimated return date using earliest dueDate and waitlist queue position', async () => {
      const now = new Date('2026-12-03T12:00:00.000Z');
      const dueIn4Days = new Date('2026-12-07T12:00:00.000Z');

      prismaMock.book.findUnique.mockResolvedValue({
        id: 'b1',
        availableCopies: 0,
        totalCopies: 1,
      } as any);
      prismaMock.borrowRequest.findMany
        // active loans
        .mockResolvedValueOnce([{ dueDate: dueIn4Days, requestDate: now }] as any)
        // returned history (10-day average turnover)
        .mockResolvedValueOnce([
          {
            requestDate: new Date('2026-11-01T12:00:00.000Z'),
            returnDate: new Date('2026-11-11T12:00:00.000Z'),
          },
          {
            requestDate: new Date('2026-11-12T12:00:00.000Z'),
            returnDate: new Date('2026-11-22T12:00:00.000Z'),
          },
        ] as any);
      prismaMock.waitlist.count.mockResolvedValue(1);
      prismaMock.waitlist.findFirst.mockResolvedValue({ position: 2, status: 'WAITING' } as any);

      const pred = await bookService.predictAvailability('b1', 'u2', now);

      expect(pred.availableNow).toBe(false);
      expect(pred.userPosition).toBe(2);
      expect(pred.avgLoanDays).toBe(10);
      // 4 days until copy due back for Pos #1 + 10 days avg loan cycle = 14 days for Pos #2
      expect(pred.estimatedWaitDays).toBe(14);
      expect(pred.confidence).toBe('MEDIUM');
    });
  });

  describe('AssistantService', () => {
    it('detects beginner difficulty and ranks beginner-friendly JavaScript books highest', async () => {
      prismaMock.book.findMany.mockResolvedValue([
        {
          id: 'b_adv',
          title: 'Distributed Systems Internals',
          author: 'A. Smith',
          isbn: '978-1111111111',
          category: 'Architecture',
          era: null,
          imageUrl: null,
          availableCopies: 1,
          totalCopies: 2,
          description: 'Advanced distributed theory.',
          reviews: [{ rating: 4 }],
          _count: { borrowRequests: 1 },
        },
        {
          id: 'b_eloquent',
          title: 'Eloquent JavaScript (4th Edition)',
          author: 'Marijn Haverbeke',
          isbn: '978-1718504103',
          category: 'Programming',
          era: null,
          imageUrl: null,
          availableCopies: 3,
          totalCopies: 4,
          description: 'A modern introduction to JavaScript for beginners.',
          reviews: [{ rating: 5 }, { rating: 5 }],
          _count: { borrowRequests: 8 },
        },
      ] as any);

      const res = await assistantService.ask('I want beginner JavaScript books');

      expect(res.intent).toBe('SEARCH');
      expect(res.difficulty).toBe('beginner');
      expect(res.books[0].title).toBe('Eloquent JavaScript (4th Edition)');
      expect(res.books[0].matchReason).toContain('Beginner-friendly');
    });

    it('builds a structured 3-stage study plan when asked how to become a backend developer', async () => {
      prismaMock.book.findMany.mockResolvedValue([
        {
          id: 'b1',
          title: 'Clean Architecture',
          author: 'Robert C. Martin',
          isbn: '978-0134494166',
          category: 'Software Architecture',
          era: null,
          imageUrl: null,
          availableCopies: 2,
          totalCopies: 3,
          description: 'A craftsman guide to backend structure and design.',
          reviews: [{ rating: 5 }],
          _count: { borrowRequests: 6 },
        },
      ] as any);

      const res = await assistantService.ask('I want to become a backend developer');

      expect(res.intent).toBe('STUDY_PATH');
      expect(res.studyPlan).toHaveLength(3);
      expect(res.studyPlan[0].stage).toContain('Foundations');
      expect(res.books[0].title).toBe('Clean Architecture');
    });

    it('delegates personalized "what should i read next" prompts to RecommendationService when signed in', async () => {
      recommendationMock.getRecommendationsForUser.mockResolvedValue([
        {
          bookId: 'b_ref',
          score: 94,
          reason: 'Because you engaged with "Clean Code"',
          book: {
            id: 'b_ref',
            title: 'Refactoring',
            author: 'Martin Fowler',
            isbn: '978-0134757599',
            category: 'Programming',
            era: null,
            imageUrl: null,
            availableCopies: 2,
            totalCopies: 2,
            averageRating: 4.9,
            reviewCount: 4,
          },
        },
      ]);

      const res = await assistantService.ask('What should I read next for me?', 'u1');

      expect(res.intent).toBe('PERSONALIZED');
      expect(recommendationMock.getRecommendationsForUser).toHaveBeenCalledWith('u1', 6);
      expect(res.books[0].title).toBe('Refactoring');
    });
  });
});
