import { PrismaClient, Prisma } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export interface BookFilters {
  search?: string;
  category?: string;
  era?: string;
  region?: string;
  literaryTradition?: string;
}

export class BookService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  private formatBookWithRating(book: any) {
    const reviews = book.reviews || [];
    const reviewCount = reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number(
            (
              reviews.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) /
              reviewCount
            ).toFixed(1)
          )
        : 0;

    const { reviews: _omit, ...rest } = book;
    return {
      ...rest,
      averageRating,
      reviewCount,
    };
  }

  async getAllBooks(filters: BookFilters = {}) {
    const where: Prisma.BookWhereInput = {};

    if (filters.category && filters.category !== 'All') {
      where.category = filters.category;
    }

    if (filters.era && filters.era !== 'All') {
      where.era = filters.era;
    }

    if (filters.region && filters.region !== 'All') {
      where.region = filters.region;
    }

    if (filters.literaryTradition && filters.literaryTradition !== 'All') {
      where.literaryTradition = filters.literaryTradition;
    }

    if (filters.search && filters.search.trim() !== '') {
      const term = filters.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { author: { contains: term, mode: 'insensitive' } },
        { isbn: { contains: term, mode: 'insensitive' } },
      ];
    }

    const books = await this.prisma.book.findMany({
      where,
      include: {
        reviews: { select: { rating: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return books.map((book) => this.formatBookWithRating(book));
  }

  async getCategories(): Promise<string[]> {
    const results = await this.prisma.book.findMany({
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });
    return results.map((r) => r.category);
  }

  async getRoadmapFilters() {
    const [categories, eras, regions, traditions] = await Promise.all([
      this.prisma.book.findMany({
        select: { category: true },
        distinct: ['category'],
        orderBy: { category: 'asc' },
      }),
      this.prisma.book.findMany({
        where: { era: { not: null } },
        select: { era: true },
        distinct: ['era'],
        orderBy: { era: 'asc' },
      }),
      this.prisma.book.findMany({
        where: { region: { not: null } },
        select: { region: true },
        distinct: ['region'],
        orderBy: { region: 'asc' },
      }),
      this.prisma.book.findMany({
        where: { literaryTradition: { not: null } },
        select: { literaryTradition: true },
        distinct: ['literaryTradition'],
        orderBy: { literaryTradition: 'asc' },
      }),
    ]);

    return {
      categories: categories.map((c) => c.category),
      eras: eras.map((e) => e.era).filter(Boolean) as string[],
      regions: regions.map((r) => r.region).filter(Boolean) as string[],
      literaryTraditions: traditions
        .map((t) => t.literaryTradition)
        .filter(Boolean) as string[],
    };
  }

  async getBookById(bookId: string) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      include: {
        reviews: {
          include: {
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!book) {
      throw new AppError('Book not found', 404);
    }

    const reviewCount = book.reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number(
            (book.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1)
          )
        : 0;

    return {
      ...book,
      averageRating,
      reviewCount,
    };
  }
}

export const bookService = new BookService();