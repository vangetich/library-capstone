import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient } from '@prisma/client';
import { BookService } from '../../src/services/book.service';
import {
  AssistantService,
  detectConceptFriction,
  selectSideDoorEdition,
} from '../../src/services/assistant.service';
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

    it('generates a multi-week Syllabus pulled from catalog works with REQUIRED/SUPPLEMENTAL tags', async () => {
      prismaMock.book.findMany.mockResolvedValue([
        {
          id: 'b1',
          title: 'African Music & Rhythm',
          author: 'Kwabena Nketia',
          isbn: '978-0-1',
          category: 'African Music',
          era: '20th Century',
          region: 'West Africa',
          callNumber: 'AFR-MUS-04001',
          imageUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg',
          availableCopies: 3,
          totalCopies: 3,
          reviews: [],
        },
        {
          id: 'b2',
          title: 'Kora Traditions of Mali',
          author: 'Eric Charry',
          isbn: '978-0-2',
          category: 'African Instruments',
          era: '20th Century',
          region: 'West Africa',
          callNumber: 'AFR-INS-05002',
          imageUrl: 'https://covers.openlibrary.org/b/id/2-L.jpg',
          availableCopies: 3,
          totalCopies: 3,
          reviews: [],
        },
        {
          id: 'b3',
          title: 'African Dance & Masquerade',
          author: 'Kariamu Welsh',
          isbn: '978-0-3',
          category: 'African Dance',
          era: '20th Century',
          region: 'Africa',
          callNumber: 'AFR-DAN-06003',
          imageUrl: 'https://covers.openlibrary.org/b/id/3-L.jpg',
          availableCopies: 2,
          totalCopies: 3,
          reviews: [],
        },
      ] as any);

      const syllabus = await assistantService.buildSyllabus({
        topic: 'African Music and Instruments',
        courseCode: 'MUS-204',
        weeks: 3,
      });

      expect(syllabus.courseCode).toBe('MUS-204');
      expect(syllabus.suggestedFolioName).toContain('MUS-204');
      expect(syllabus.weeks).toHaveLength(3);
      expect(syllabus.weeks[0].priority).toBe('REQUIRED');
      expect(syllabus.weeks[2].priority).toBe('SUPPLEMENTAL');
    });

    it('scopes Study Companion answers strictly to works and marginalia inside the selected Folio', async () => {
      prismaMock.folio.findFirst.mockResolvedValue({
        id: 'folio_1',
        name: 'HIST-204: African Cinema & Culture',
        books: [
          {
            book: {
              id: 'b_afr',
              title: 'African Cinema: Politics & Culture',
              author: 'Manthia Diawara',
              isbn: '978-0-9',
              category: 'African Cinema, Cuisine & Science',
              era: '20th Century',
              region: 'Africa',
              callNumber: 'AFR-CCS-17007',
              imageUrl: null,
              availableCopies: 3,
              totalCopies: 3,
              reviews: [],
            },
          },
        ],
      } as any);
      prismaMock.marginaliaNote.findMany.mockResolvedValue([
        {
          id: 'm1',
          bookId: 'b_afr',
          citation: 'Ch. 2, p. 42',
          note: 'Discusses West African oral cinema aesthetics.',
          book: { id: 'b_afr', title: 'African Cinema: Politics & Culture' },
        },
      ] as any);

      const res = await assistantService.ask('Review my notes on cinema', 'u1', {
        folioId: 'folio_1',
      });

      expect(res.intent).toBe('FOLIO_COMPANION');
      expect(res.scopedFolio?.id).toBe('folio_1');
      expect(res.books).toHaveLength(1);
      expect(res.books[0].callNumber).toBe('AFR-CCS-17007');
      expect(res.marginaliaMatches).toHaveLength(1);
    });

    it('Bridge #3 (Side-Door Edition): detects concept-friction prompts and selects a contrasting-format archival anchor', () => {
      expect(detectConceptFriction('Show me books on astronomy')).toEqual({
        triggered: false,
        frictionType: null,
      });
      expect(detectConceptFriction('I am confused — explain what eudaimonia means')).toMatchObject({
        triggered: true,
        frictionType: 'Comprehension Friction',
      });

      const sideDoor = selectSideDoorEdition(
        [
          {
            id: 'b_source',
            title: 'Nicomachean Ethics',
            author: 'Aristotle',
            category: 'Philosophy',
            callNumber: 'PHI-01',
            format: 'Hardcover',
            era: 'Classical',
            region: 'Mediterranean',
            bilingualFacingText: false,
            availableCopies: 2,
            totalCopies: 2,
          },
          {
            id: 'b_bilingual',
            title: 'Nicomachean Ethics (Bilingual Facing Greek-English)',
            author: 'Aristotle',
            category: 'Philosophy',
            callNumber: 'PHI-BIL-02',
            format: 'Bilingual Edition',
            era: 'Classical',
            region: 'Mediterranean',
            bilingualFacingText: true,
            availableCopies: 1,
            totalCopies: 1,
          },
        ],
        {
          id: 'b_source',
          title: 'Nicomachean Ethics',
          category: 'Philosophy',
          format: 'Hardcover',
          bilingualFacingText: false,
        },
        'Concept Clarification'
      );

      expect(sideDoor).not.toBeNull();
      expect(sideDoor!.bridgeType).toBe('SIDE_DOOR_EDITION');
      expect(sideDoor!.book.id).toBe('b_bilingual');
      expect(sideDoor!.lensLabel).toBe('Bilingual Facing-Text Edition');
    });
  });
});
