import { PrismaClient, BorrowStatus, Role } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export class BorrowService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  async createRequest(userId: string, bookId: string) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    if (book.availableCopies <= 0) {
      throw new AppError('No copies of this book are currently available', 400);
    }

    const existingActive = await this.prisma.borrowRequest.findFirst({
      where: {
        userId,
        bookId,
        status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
      },
    });

    if (existingActive) {
      throw new AppError(
        'You already have an active or pending borrow request for this book',
        409
      );
    }

    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId,
        status: BorrowStatus.PENDING,
      },
      include: {
        book: { select: { id: true, title: true, author: true, imageUrl: true } },
      },
    });
  }

  async getUserRequests(userId: string) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            category: true,
            imageUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAllRequests() {
    return this.prisma.borrowRequest.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            availableCopies: true,
            totalCopies: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approveRequest(requestId: string) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id: requestId },
      include: { book: true },
    });

    if (!request) {
      throw new AppError('Borrow request not found', 404);
    }

    if (request.status !== BorrowStatus.PENDING) {
      throw new AppError(`Cannot approve a request with status ${request.status}`, 400);
    }

    if (request.book.availableCopies <= 0) {
      throw new AppError('Cannot approve: no available copies remaining', 400);
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14); // 14-day loan period

    const [updatedRequest] = await this.prisma.$transaction([
      this.prisma.borrowRequest.update({
        where: { id: requestId },
        data: {
          status: BorrowStatus.APPROVED,
          dueDate,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          book: true,
        },
      }),
      this.prisma.book.update({
        where: { id: request.bookId },
        data: {
          availableCopies: { decrement: 1 },
        },
      }),
    ]);

    return updatedRequest;
  }

  async rejectRequest(requestId: string) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new AppError('Borrow request not found', 404);
    }

    if (request.status !== BorrowStatus.PENDING) {
      throw new AppError(`Cannot reject a request with status ${request.status}`, 400);
    }

    return this.prisma.borrowRequest.update({
      where: { id: requestId },
      data: { status: BorrowStatus.REJECTED },
      include: {
        user: { select: { id: true, name: true, email: true } },
        book: true,
      },
    });
  }

  async returnBook(requestId: string, actorUserId: string, actorRole: Role) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new AppError('Borrow request not found', 404);
    }

    if (request.userId !== actorUserId && actorRole !== Role.ADMIN) {
      throw new AppError('Forbidden: You cannot return another user’s book', 403);
    }

    if (request.status !== BorrowStatus.APPROVED) {
      throw new AppError('Only approved borrows can be marked as returned', 400);
    }

    const [updatedRequest] = await this.prisma.$transaction([
      this.prisma.borrowRequest.update({
        where: { id: requestId },
        data: {
          status: BorrowStatus.RETURNED,
          returnDate: new Date(),
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          book: true,
        },
      }),
      this.prisma.book.update({
        where: { id: request.bookId },
        data: {
          availableCopies: { increment: 1 },
        },
      }),
    ]);

    return updatedRequest;
  }
}

export const borrowService = new BorrowService();