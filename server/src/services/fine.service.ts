import { BorrowStatus, FineStatus, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export const DAILY_FINE_RATE_KES = 50;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function calculateOverdueFine(
  dueDate: Date | null | undefined,
  referenceDate: Date = new Date()
): { daysLate: number; amountKes: number } {
  if (!dueDate) return { daysLate: 0, amountKes: 0 };
  const diffMs = referenceDate.getTime() - dueDate.getTime();
  if (diffMs <= 0) return { daysLate: 0, amountKes: 0 };
  const daysLate = Math.max(1, Math.ceil(diffMs / MS_PER_DAY));
  return {
    daysLate,
    amountKes: daysLate * DAILY_FINE_RATE_KES,
  };
}

export class FineService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  async recordFineIfOverdue(borrow: {
    id: string;
    userId: string;
    dueDate: Date | null;
    returnDate?: Date | null;
  }) {
    const refDate = borrow.returnDate ?? new Date();
    const { daysLate, amountKes } = calculateOverdueFine(borrow.dueDate, refDate);
    if (daysLate <= 0) return null;

    const existing = await this.prisma.fine.findUnique({
      where: { borrowRequestId: borrow.id },
    });

    if (existing) {
      if (existing.status !== FineStatus.UNPAID) return existing;
      return this.prisma.fine.update({
        where: { id: existing.id },
        data: { daysLate, amountKes, dailyRateKes: DAILY_FINE_RATE_KES },
      });
    }

    return this.prisma.fine.create({
      data: {
        userId: borrow.userId,
        borrowRequestId: borrow.id,
        daysLate,
        dailyRateKes: DAILY_FINE_RATE_KES,
        amountKes,
        status: FineStatus.UNPAID,
      },
    });
  }

  async syncOverdueFines(userId?: string) {
    const now = new Date();
    const overdueBorrows = await this.prisma.borrowRequest.findMany({
      where: {
        ...(userId ? { userId } : {}),
        dueDate: { not: null, lt: now },
        status: { in: [BorrowStatus.APPROVED, BorrowStatus.RETURNED] },
      },
      select: {
        id: true,
        userId: true,
        status: true,
        dueDate: true,
        returnDate: true,
      },
    });

    let syncedCount = 0;
    for (const b of overdueBorrows) {
      const refDate = b.status === BorrowStatus.RETURNED && b.returnDate ? b.returnDate : now;
      const { daysLate } = calculateOverdueFine(b.dueDate, refDate);
      if (daysLate > 0) {
        await this.recordFineIfOverdue({
          id: b.id,
          userId: b.userId,
          dueDate: b.dueDate,
          returnDate: refDate,
        });
        syncedCount += 1;
      }
    }
    return { syncedCount };
  }

  async getUserFines(userId: string) {
    await this.syncOverdueFines(userId);
    const fines = await this.prisma.fine.findMany({
      where: { userId },
      include: {
        borrowRequest: {
          select: {
            id: true,
            status: true,
            dueDate: true,
            returnDate: true,
            book: { select: { id: true, title: true, author: true } },
          },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });

    const totalUnpaidKes = fines
      .filter((f) => f.status === FineStatus.UNPAID)
      .reduce((sum, f) => sum + f.amountKes, 0);
    const totalPaidKes = fines
      .filter((f) => f.status === FineStatus.PAID)
      .reduce((sum, f) => sum + f.amountKes, 0);

    return {
      dailyRateKes: DAILY_FINE_RATE_KES,
      totalUnpaidKes,
      totalPaidKes,
      unpaidCount: fines.filter((f) => f.status === FineStatus.UNPAID).length,
      fines,
    };
  }

  async getAllFines() {
    await this.syncOverdueFines();
    const fines = await this.prisma.fine.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        borrowRequest: {
          select: {
            id: true,
            status: true,
            dueDate: true,
            returnDate: true,
            book: { select: { id: true, title: true, author: true } },
          },
        },
      },
      orderBy: [{ status: 'asc' }, { amountKes: 'desc' }],
    });

    const totalOutstandingKes = fines
      .filter((f) => f.status === FineStatus.UNPAID)
      .reduce((sum, f) => sum + f.amountKes, 0);
    const totalCollectedKes = fines
      .filter((f) => f.status === FineStatus.PAID)
      .reduce((sum, f) => sum + f.amountKes, 0);

    return {
      dailyRateKes: DAILY_FINE_RATE_KES,
      totalOutstandingKes,
      totalCollectedKes,
      unpaidCount: fines.filter((f) => f.status === FineStatus.UNPAID).length,
      fines,
    };
  }

  async settleFine(fineId: string, status: 'PAID' | 'WAIVED', note?: string) {
    const existing = await this.prisma.fine.findUnique({ where: { id: fineId } });
    if (!existing) {
      throw new AppError('Fine record not found', 404);
    }
    if (existing.status !== FineStatus.UNPAID) {
      throw new AppError(`Fine is already marked as ${existing.status}`, 400);
    }

    return this.prisma.fine.update({
      where: { id: fineId },
      data: {
        status: status === 'PAID' ? FineStatus.PAID : FineStatus.WAIVED,
        settledAt: new Date(),
        note: note?.trim() || null,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        borrowRequest: {
          select: {
            id: true,
            dueDate: true,
            book: { select: { id: true, title: true } },
          },
        },
      },
    });
  }
}

export const fineService = new FineService();
