import { BorrowStatus, PrismaClient, WaitlistStatus } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';
import { GamificationService, gamificationService } from './gamification.service';

export class WaitlistService {
  private gamification?: GamificationService;

  constructor(private prisma: PrismaClient = defaultPrisma, gamification?: GamificationService) {
    this.gamification = gamification ?? (prisma === defaultPrisma ? gamificationService : undefined);
  }

  async joinWaitlist(userId: string, bookId: string) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    if (book.availableCopies > 0) {
      throw new AppError(
        'Copies are currently available on shelf — you can request to borrow directly',
        400
      );
    }

    const activeBorrow = await this.prisma.borrowRequest.findFirst({
      where: {
        userId,
        bookId,
        status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
      },
    });
    if (activeBorrow) {
      throw new AppError('You already have an active or pending borrow request for this volume', 409);
    }

    const existingEntry = await this.prisma.waitlist.findFirst({
      where: {
        userId,
        bookId,
        status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] },
      },
    });
    if (existingEntry) {
      throw new AppError(
        `You are already on the waitlist for this volume (Position #${existingEntry.position})`,
        409
      );
    }

    const currentActive = await this.prisma.waitlist.findMany({
      where: { bookId, status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] } },
      orderBy: { position: 'desc' },
      take: 1,
    });
    const nextPosition = (currentActive[0]?.position ?? 0) + 1;

    const entry = await this.prisma.waitlist.create({
      data: {
        userId,
        bookId,
        position: nextPosition,
        status: WaitlistStatus.WAITING,
      },
      include: {
        book: { select: { id: true, title: true, author: true, imageUrl: true } },
      },
    });

    if (this.gamification) {
      try {
        await this.gamification.recordActivity(userId, 'JOIN_WAITLIST');
      } catch {
        // Non-blocking XP award
      }
    }

    return {
      entry,
      position: entry.position,
      queueLength: nextPosition,
    };
  }

  async leaveWaitlist(userId: string, bookId: string) {
    const existing = await this.prisma.waitlist.findFirst({
      where: {
        userId,
        bookId,
        status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] },
      },
    });

    if (!existing) {
      throw new AppError('You are not on the waitlist for this volume', 404);
    }

    await this.prisma.waitlist.update({
      where: { id: existing.id },
      data: { status: WaitlistStatus.CANCELLED },
    });

    // Re-pack remaining WAITING positions cleanly (1, 2, 3...)
    const remaining = await this.prisma.waitlist.findMany({
      where: { bookId, status: WaitlistStatus.WAITING },
      orderBy: { position: 'asc' },
    });

    for (let i = 0; i < remaining.length; i += 1) {
      const expectedPos = i + 1;
      if (remaining[i].position !== expectedPos) {
        await this.prisma.waitlist.update({
          where: { id: remaining[i].id },
          data: { position: expectedPos },
        });
      }
    }

    return { message: 'Removed from waitlist', bookId };
  }

  async getUserWaitlist(userId: string) {
    const entries = await this.prisma.waitlist.findMany({
      where: {
        userId,
        status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] },
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            category: true,
            imageUrl: true,
            availableCopies: true,
          },
        },
      },
      orderBy: [{ status: 'desc' }, { createdAt: 'asc' }],
    });

    const bookIds = Array.from(new Set(entries.map((e) => e.bookId)));
    const queueCounts = new Map<string, number>();

    if (bookIds.length > 0) {
      const grouped = await this.prisma.waitlist.groupBy({
        by: ['bookId'],
        where: {
          bookId: { in: bookIds },
          status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] },
        },
        _count: { id: true },
      });
      for (const row of grouped) {
        queueCounts.set(row.bookId, row._count.id);
      }
    }

    return entries.map((e) => ({
      id: e.id,
      bookId: e.bookId,
      position: e.position,
      status: e.status,
      notifiedAt: e.notifiedAt ? e.notifiedAt.toISOString() : null,
      createdAt: e.createdAt.toISOString(),
      queueLength: queueCounts.get(e.bookId) ?? e.position,
      book: e.book,
    }));
  }

  async getBookWaitlistStatus(bookId: string, userId?: string) {
    const [queueLength, userEntry] = await Promise.all([
      this.prisma.waitlist.count({
        where: {
          bookId,
          status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] },
        },
      }),
      userId
        ? this.prisma.waitlist.findFirst({
            where: {
              userId,
              bookId,
              status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] },
            },
          })
        : Promise.resolve(null),
    ]);

    return {
      queueLength,
      userEntry: userEntry
        ? {
            id: userEntry.id,
            position: userEntry.position,
            status: userEntry.status,
            notifiedAt: userEntry.notifiedAt ? userEntry.notifiedAt.toISOString() : null,
          }
        : null,
    };
  }

  async notifyNextInQueue(bookId: string) {
    const nextInLine = await this.prisma.waitlist.findFirst({
      where: { bookId, status: WaitlistStatus.WAITING },
      orderBy: { position: 'asc' },
    });

    if (!nextInLine) return null;

    const notified = await this.prisma.waitlist.update({
      where: { id: nextInLine.id },
      data: {
        status: WaitlistStatus.NOTIFIED,
        notifiedAt: new Date(),
      },
    });

    // Award Patience Badge + XP for waiting patiently for a popular volume
    if (this.gamification) {
      try {
        await this.gamification.recordActivity(nextInLine.userId, 'WAITLIST_FULFILLED');
      } catch {
        // Non-blocking badge award
      }
    }

    return notified;
  }

  async markFulfilledIfNotified(userId: string, bookId: string) {
    await this.prisma.waitlist.updateMany({
      where: {
        userId,
        bookId,
        status: { in: [WaitlistStatus.NOTIFIED, WaitlistStatus.WAITING] },
      },
      data: { status: WaitlistStatus.FULFILLED },
    });
  }
}

export const waitlistService = new WaitlistService();
