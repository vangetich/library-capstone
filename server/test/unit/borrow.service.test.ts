import { describe, it, expect, beforeEach } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient, BorrowStatus, Role } from '@prisma/client';
import { BorrowService } from '../../src/services/borrow.service';

describe('BorrowService (Unit Tests with Mocked Prisma)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let borrowService: BorrowService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    borrowService = new BorrowService(prismaMock);
  });

  describe('createRequest', () => {
    it('should create a PENDING borrow request when copies are available', async () => {
      prismaMock.book.findUnique.mockResolvedValue({
        id: 'book_1',
        title: 'Eloquent JavaScript',
        availableCopies: 3,
      } as any);
      prismaMock.borrowRequest.findFirst.mockResolvedValue(null);
      prismaMock.borrowRequest.create.mockResolvedValue({
        id: 'req_1',
        userId: 'user_1',
        bookId: 'book_1',
        status: BorrowStatus.PENDING,
        requestDate: new Date(),
        dueDate: null,
        returnDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const res = await borrowService.createRequest('user_1', 'book_1');
      expect(res.status).toBe(BorrowStatus.PENDING);
      expect(prismaMock.borrowRequest.create).toHaveBeenCalledOnce();
    });

    it('should throw 400 when book has 0 available copies', async () => {
      prismaMock.book.findUnique.mockResolvedValue({
        id: 'book_out',
        title: 'Clean Code',
        availableCopies: 0,
      } as any);

      await expect(borrowService.createRequest('user_1', 'book_out')).rejects.toMatchObject({
        message: 'No copies of this book are currently available',
        statusCode: 400,
      });
    });

    it('should throw 409 when user already has a PENDING or APPROVED request for the book', async () => {
      prismaMock.book.findUnique.mockResolvedValue({
        id: 'book_1',
        availableCopies: 2,
      } as any);
      prismaMock.borrowRequest.findFirst.mockResolvedValue({
        id: 'req_existing',
        status: BorrowStatus.APPROVED,
      } as any);

      await expect(borrowService.createRequest('user_1', 'book_1')).rejects.toMatchObject({
        statusCode: 409,
      });
    });
  });

  describe('approveRequest', () => {
    it('should approve request, set dueDate, and decrement availableCopies atomically', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 'req_1',
        userId: 'user_1',
        bookId: 'book_1',
        status: BorrowStatus.PENDING,
        book: { id: 'book_1', availableCopies: 4 },
      } as any);

      prismaMock.$transaction.mockResolvedValue([
        { id: 'req_1', status: BorrowStatus.APPROVED, dueDate: new Date() },
        { id: 'book_1', availableCopies: 3 },
      ]);

      const result = await borrowService.approveRequest('req_1');

      expect(result.status).toBe(BorrowStatus.APPROVED);
      expect(prismaMock.$transaction).toHaveBeenCalledOnce();
      expect(prismaMock.book.update).toHaveBeenCalledWith({
        where: { id: 'book_1' },
        data: { availableCopies: { decrement: 1 } },
      });
    });

    it('should throw 400 if request is not PENDING', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 'req_1',
        status: BorrowStatus.APPROVED,
        book: { availableCopies: 2 },
      } as any);

      await expect(borrowService.approveRequest('req_1')).rejects.toMatchObject({
        statusCode: 400,
      });
    });
  });

  describe('returnBook', () => {
    it('should mark approved borrow as RETURNED and increment availableCopies', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 'req_1',
        userId: 'user_1',
        bookId: 'book_1',
        status: BorrowStatus.APPROVED,
      } as any);

      prismaMock.$transaction.mockResolvedValue([
        { id: 'req_1', status: BorrowStatus.RETURNED, returnDate: new Date() },
        { id: 'book_1', availableCopies: 4 },
      ]);

      const result = await borrowService.returnBook('req_1', 'user_1', Role.USER);

      expect(result.status).toBe(BorrowStatus.RETURNED);
      expect(prismaMock.$transaction).toHaveBeenCalledOnce();
      expect(prismaMock.book.update).toHaveBeenCalledWith({
        where: { id: 'book_1' },
        data: { availableCopies: { increment: 1 } },
      });
    });

    it('should forbid a different non-admin user from returning the book', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 'req_1',
        userId: 'user_1',
        bookId: 'book_1',
        status: BorrowStatus.APPROVED,
      } as any);

      await expect(
        borrowService.returnBook('req_1', 'other_user', Role.USER)
      ).rejects.toMatchObject({
        statusCode: 403,
      });
    });
  });
});