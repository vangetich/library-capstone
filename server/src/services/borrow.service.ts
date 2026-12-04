import { PrismaClient, BorrowStatus, Role, WaitlistStatus } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';
import { GamificationService, gamificationService } from './gamification.service';
import { WaitlistService, waitlistService } from './waitlist.service';
import { FineService, fineService } from './fine.service';
import { MembershipService } from './membership.service';

export const MAX_RENEWALS = 2;
export const RENEWAL_EXTENSION_DAYS = 7;
export const DUE_SOON_DAYS = 3;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

export interface DueAlert {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  dueDate: string;
  renewalCount: number;
  maxRenewals: number;
  severity: 'OVERDUE' | 'DUE_SOON';
  daysDelta: number;
}

export class BorrowService {
  private gamification?: GamificationService;
  private waitlist?: WaitlistService;
  private fines?: FineService;
  private membership: MembershipService;

  constructor(
    private prisma: PrismaClient = defaultPrisma,
    gamification?: GamificationService,
    waitlist?: WaitlistService,
    fines?: FineService
  ) {
    this.gamification = gamification ?? (prisma === defaultPrisma ? gamificationService : undefined);
    this.waitlist = waitlist ?? (prisma === defaultPrisma ? waitlistService : undefined);
    this.fines = fines ?? (prisma === defaultPrisma ? fineService : undefined);
    this.membership = new MembershipService(prisma);
  }

  async createRequest(userId: string, bookId: string) {
    await this.membership.ensureActiveMembership(userId);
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

    const created = await this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId,
        status: BorrowStatus.PENDING,
      },
      include: {
        book: { select: { id: true, title: true, author: true, imageUrl: true } },
      },
    });

    if (this.gamification) {
      try {
        await this.gamification.recordActivity(userId, 'BORROW_BOOK');
      } catch {
        // Non-blocking XP award
      }
    }

    if (this.waitlist) {
      try {
        await this.waitlist.markFulfilledIfNotified(userId, bookId);
      } catch {
        // Non-blocking waitlist fulfillment
      }
    }

    return created;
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

    const returnTime = new Date();
    const [updatedRequest] = await this.prisma.$transaction([
      this.prisma.borrowRequest.update({
        where: { id: requestId },
        data: {
          status: BorrowStatus.RETURNED,
          returnDate: returnTime,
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

    if (this.gamification && (!request.dueDate || returnTime <= request.dueDate)) {
      try {
        await this.gamification.recordActivity(request.userId, 'RETURN_ON_TIME');
      } catch {
        // Non-blocking XP award
      }
    }

    if (this.waitlist) {
      try {
        await this.waitlist.notifyNextInQueue(request.bookId);
      } catch {
        // Non-blocking waitlist promotion
      }
    }

    if (this.fines && request.dueDate && returnTime > request.dueDate) {
      try {
        await this.fines.recordFineIfOverdue({
          id: request.id,
          userId: request.userId,
          dueDate: request.dueDate,
          returnDate: returnTime,
        });
      } catch {
        // Non-blocking fine generation
      }
    }

    return updatedRequest;
  }

  async renewBorrow(requestId: string, actorUserId: string, actorRole: Role) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new AppError('Borrow request not found', 404);
    }

    if (request.userId !== actorUserId && actorRole !== Role.ADMIN) {
      throw new AppError('Forbidden: You cannot renew another user’s loan', 403);
    }

    if (request.status !== BorrowStatus.APPROVED) {
      throw new AppError('Only active approved loans can be renewed', 400);
    }

    const currentRenewals = request.renewalCount ?? 0;
    if (currentRenewals >= MAX_RENEWALS) {
      throw new AppError(`Maximum renewals (${MAX_RENEWALS}) reached for this loan`, 400);
    }

    const now = new Date();
    if (request.dueDate && request.dueDate < now && actorRole !== Role.ADMIN) {
      throw new AppError(
        'Overdue loans cannot be self-renewed; please return the volume or contact a librarian',
        400
      );
    }

    const baseDate = request.dueDate && request.dueDate > now ? new Date(request.dueDate) : new Date(now);
    baseDate.setDate(baseDate.getDate() + RENEWAL_EXTENSION_DAYS);

    return this.prisma.borrowRequest.update({
      where: { id: requestId },
      data: {
        dueDate: baseDate,
        renewalCount: { increment: 1 },
        lastRenewedAt: now,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        book: true,
      },
    });
  }

  async cancelRequest(requestId: string, actorUserId: string, actorRole: Role) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new AppError('Borrow request not found', 404);
    }

    if (request.userId !== actorUserId && actorRole !== Role.ADMIN) {
      throw new AppError('Forbidden: You cannot cancel another user’s request', 403);
    }

    if (request.status !== BorrowStatus.PENDING) {
      throw new AppError('Only pending borrow requests can be cancelled', 400);
    }

    await this.prisma.borrowRequest.delete({ where: { id: requestId } });
    return { message: 'Borrow request cancelled', id: requestId };
  }

  async getDueNotifications(userId: string) {
    const activeLoans = await this.prisma.borrowRequest.findMany({
      where: {
        userId,
        status: BorrowStatus.APPROVED,
        dueDate: { not: null },
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
          },
        },
      },
      orderBy: { dueDate: 'asc' },
    });

    const now = new Date();
    const alerts: DueAlert[] = [];
    let overdueCount = 0;
    let dueSoonCount = 0;

    for (const loan of activeLoans) {
      if (!loan.dueDate) continue;
      const diffMs = loan.dueDate.getTime() - now.getTime();
      if (diffMs < 0) {
        overdueCount += 1;
        alerts.push({
          id: loan.id,
          bookId: loan.bookId,
          bookTitle: loan.book.title,
          bookAuthor: loan.book.author,
          dueDate: loan.dueDate.toISOString(),
          renewalCount: loan.renewalCount ?? 0,
          maxRenewals: MAX_RENEWALS,
          severity: 'OVERDUE',
          daysDelta: Math.max(1, Math.ceil(Math.abs(diffMs) / MS_PER_DAY)),
        });
      } else {
        const daysRemaining = Math.ceil(diffMs / MS_PER_DAY);
        if (daysRemaining <= DUE_SOON_DAYS) {
          dueSoonCount += 1;
          alerts.push({
            id: loan.id,
            bookId: loan.bookId,
            bookTitle: loan.book.title,
            bookAuthor: loan.book.author,
            dueDate: loan.dueDate.toISOString(),
            renewalCount: loan.renewalCount ?? 0,
            maxRenewals: MAX_RENEWALS,
            severity: 'DUE_SOON',
            daysDelta: daysRemaining,
          });
        }
      }
    }

    let waitlistReady: Array<{
      id: string;
      bookId: string;
      bookTitle: string;
      bookAuthor: string;
      notifiedAt: string | null;
    }> = [];

    try {
      const notifiedEntries = await this.prisma.waitlist.findMany({
        where: { userId, status: WaitlistStatus.NOTIFIED },
        include: { book: { select: { id: true, title: true, author: true } } },
        orderBy: { notifiedAt: 'desc' },
      });
      if (Array.isArray(notifiedEntries)) {
        waitlistReady = notifiedEntries.map((w) => ({
          id: w.id,
          bookId: w.bookId,
          bookTitle: w.book.title,
          bookAuthor: w.book.author,
          notifiedAt: w.notifiedAt ? w.notifiedAt.toISOString() : null,
        }));
      }
    } catch {
      // Safe fallback when waitlist is not mocked
    }

    return {
      overdueCount,
      dueSoonCount,
      waitlistReadyCount: waitlistReady.length,
      totalAlerts: alerts.length + waitlistReady.length,
      alerts,
      waitlistReady,
    };
  }
}

export const borrowService = new BorrowService();