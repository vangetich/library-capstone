import { describe, it, expect, beforeEach } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient } from '@prisma/client';
import { BookService } from '../../src/services/book.service';
import { ReadingListService } from '../../src/services/readingList.service';

describe('BookService & ReadingListService (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let bookService: BookService;
  let readingListService: ReadingListService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    bookService = new BookService(prismaMock);
    readingListService = new ReadingListService(prismaMock);
  });

  describe('BookService', () => {
    it('should filter by search term and category and compute average rating', async () => {
      prismaMock.book.findMany.mockResolvedValue([
        {
          id: 'b1',
          title: 'Eloquent JavaScript',
          author: 'Marijn Haverbeke',
          isbn: '978-1718504103',
          category: 'Programming',
          description: 'JS guide',
          imageUrl: null,
          totalCopies: 5,
          availableCopies: 4,
          createdAt: new Date(),
          updatedAt: new Date(),
          reviews: [{ rating: 5 }, { rating: 4 }],
        } as any,
      ]);

      const books = await bookService.getAllBooks({
        search: 'JavaScript',
        category: 'Programming',
      });

      expect(prismaMock.book.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            category: 'Programming',
            OR: expect.arrayContaining([
              { title: { contains: 'JavaScript', mode: 'insensitive' } },
              { author: { contains: 'JavaScript', mode: 'insensitive' } },
              { isbn: { contains: 'JavaScript', mode: 'insensitive' } },
            ]),
          },
        })
      );

      expect(books[0].averageRating).toBe(4.5);
      expect(books[0].reviewCount).toBe(2);
    });

    it('should throw 404 when book ID does not exist', async () => {
      prismaMock.book.findUnique.mockResolvedValue(null);

      await expect(bookService.getBookById('missing_id')).rejects.toMatchObject({
        message: 'Book not found',
        statusCode: 404,
      });
    });

    it('should paginate books server-side with multi-token search and availableOnly filter', async () => {
      prismaMock.book.findMany.mockResolvedValue([
        {
          id: 'b2',
          title: 'The Odyssey',
          author: 'Homer',
          isbn: 'ATH-0701',
          category: 'Classics',
          totalCopies: 3,
          availableCopies: 2,
          reviews: [{ rating: 5 }],
        } as any,
      ]);
      prismaMock.book.count.mockResolvedValue(50);

      const res = await bookService.getBooksPaginated({
        search: 'Odyssey Homer',
        availableOnly: true,
        sort: 'title_asc',
        page: 2,
        limit: 24,
      });

      expect(prismaMock.book.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 24,
          take: 24,
          orderBy: [{ title: 'asc' }],
          where: expect.objectContaining({
            availableCopies: { gt: 0 },
            AND: expect.any(Array),
          }),
        })
      );
      expect(res.books).toHaveLength(1);
      expect(res.pagination).toEqual({
        page: 2,
        limit: 24,
        total: 50,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: true,
      });
    });
  });

  describe('ReadingListService', () => {
    it('should add a book to user reading list', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 'b1', title: 'Dune' } as any);
      prismaMock.readingList.findUnique.mockResolvedValue(null);
      prismaMock.readingList.create.mockResolvedValue({
        id: 'rl_1',
        userId: 'u1',
        bookId: 'b1',
        createdAt: new Date(),
      });

      const result = await readingListService.addToReadingList('u1', 'b1');
      expect(result.bookId).toBe('b1');
      expect(prismaMock.readingList.create).toHaveBeenCalledOnce();
    });

    it('should reject duplicate reading list entries with 409', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 'b1' } as any);
      prismaMock.readingList.findUnique.mockResolvedValue({ id: 'rl_1' } as any);

      await expect(readingListService.addToReadingList('u1', 'b1')).rejects.toMatchObject({
        message: 'Book is already in your reading list',
        statusCode: 409,
      });
    });

    it('should remove an existing book from reading list', async () => {
      prismaMock.readingList.findUnique.mockResolvedValue({ id: 'rl_1' } as any);
      prismaMock.readingList.delete.mockResolvedValue({ id: 'rl_1' } as any);

      const res = await readingListService.removeFromReadingList('u1', 'b1');
      expect(res.message).toBe('Removed from reading list');
    });
  });
});