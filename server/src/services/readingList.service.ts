import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export class ReadingListService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  async getUserReadingList(userId: string) {
    return this.prisma.readingList.findMany({
      where: { userId },
      include: {
        book: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addToReadingList(userId: string, bookId: string) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    const existing = await this.prisma.readingList.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });

    if (existing) {
      throw new AppError('Book is already in your reading list', 409);
    }

    return this.prisma.readingList.create({
      data: { userId, bookId },
      include: { book: true },
    });
  }

  async removeFromReadingList(userId: string, bookId: string) {
    const existing = await this.prisma.readingList.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });

    if (!existing) {
      throw new AppError('Book not found in your reading list', 404);
    }

    await this.prisma.readingList.delete({
      where: { userId_bookId: { userId, bookId } },
    });

    return { message: 'Removed from reading list' };
  }
}

export const readingListService = new ReadingListService();