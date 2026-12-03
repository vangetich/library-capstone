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

  describe('renewBorrow', () => {
    it('should extend dueDate by 7 days and increment renewalCount for approved loan', async () => {
      const currentDue = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 'req_1',
        userId: 'user_1',
        bookId: 'book_1',
        status: BorrowStatus.APPROVED,
        dueDate: currentDue,
        renewalCount: 0,
      } as any);

      prismaMock.borrowRequest.update.mockImplementation(((args: any) =>
        Promise.resolve({
          id: 'req_1',
          status: BorrowStatus.APPROVED,
          dueDate: args.data.dueDate,
          renewalCount: 1,
        })) as any);

      const renewed = await borrowService.renewBorrow('req_1', 'user_1', Role.USER);
      expect(renewed.renewalCount).toBe(1);
      expect(renewed.dueDate!.getTime()).toBeGreaterThan(currentDue.getTime() + 6 * 24 * 60 * 60 * 1000);
    });

    it('should reject renewal when max renewals (2) reached', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 'req_1',
        userId: 'user_1',
        status: BorrowStatus.APPROVED,
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        renewalCount: 2,
      } as any);

      await expect(
        borrowService.renewBorrow('req_1', 'user_1', Role.USER)
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('should block self-renewal of overdue loans for regular members but allow admin override', async () => {
      const pastDue = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 'req_overdue',
        userId: 'user_1',
        status: BorrowStatus.APPROVED,
        dueDate: pastDue,
        renewalCount: 0,
      } as any);

      await expect(
        borrowService.renewBorrow('req_overdue', 'user_1', Role.USER)
      ).rejects.toMatchObject({ statusCode: 400 });

      prismaMock.borrowRequest.update.mockResolvedValue({
        id: 'req_overdue',
        status: BorrowStatus.APPROVED,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        renewalCount: 1,
      } as any);

      const adminRenewed = await borrowService.renewBorrow('req_overdue', 'admin_1', Role.ADMIN);
      expect(adminRenewed.renewalCount).toBe(1);
    });
  });

  describe('cancelRequest', () => {
    it('should cancel a PENDING request owned by the member and block cancelling APPROVED loans', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValueOnce({
        id: 'req_p',
        userId: 'user_1',
        status: BorrowStatus.PENDING,
      } as any);
      prismaMock.borrowRequest.delete.mockResolvedValueOnce({ id: 'req_p' } as any);

      const res = await borrowService.cancelRequest('req_p', 'user_1', Role.USER);
      expect(res).toEqual({ message: 'Borrow request cancelled', id: 'req_p' });

      prismaMock.borrowRequest.findUnique.mockResolvedValueOnce({
        id: 'req_a',
        userId: 'user_1',
        status: BorrowStatus.APPROVED,
      } as any);

      await expect(
        borrowService.cancelRequest('req_a', 'user_1', Role.USER)
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  describe('getDueNotifications', () => {
    it('should classify OVERDUE and DUE_SOON loans and ignore loans due > 3 days away', async () => {
      const now = Date.now();
      const day = 24 * 60 * 60 * 1000;
      prismaMock.borrowRequest.findMany.mockResolvedValue([
        {
          id: 'loan_overdue',
          bookId: 'b1',
          dueDate: new Date(now - 2 * day),
          renewalCount: 1,
          book: { id: 'b1', title: 'The Republic', author: 'Plato' },
        },
        {
          id: 'loan_soon',
          bookId: 'b2',
          dueDate: new Date(now + 2 * day),
          renewalCount: 0,
          book: { id: 'b2', title: 'Meditations', author: 'Marcus Aurelius' },
        },
        {
          id: 'loan_ok',
          bookId: 'b3',
          dueDate: new Date(now + 10 * day),
          renewalCount: 0,
          book: { id: 'b3', title: 'Iliad', author: 'Homer' },
        },
      ] as any);

      const summary = await borrowService.getDueNotifications('user_1');
      expect(summary.overdueCount).toBe(1);
      expect(summary.dueSoonCount).toBe(1);
      expect(summary.totalAlerts).toBe(2);
      expect(summary.alerts[0]).toMatchObject({
        id: 'loan_overdue',
        severity: 'OVERDUE',
        bookTitle: 'The Republic',
      });
      expect(summary.alerts[1]).toMatchObject({
        id: 'loan_soon',
        severity: 'DUE_SOON',
        bookTitle: 'Meditations',
      });
    });
  });
});