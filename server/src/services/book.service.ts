import { PrismaClient, Prisma } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export interface BookFilters {
  search?: string;
  category?: string;
  era?: string;
  region?: string;
  literaryTradition?: string;
  bilingualOnly?: boolean;
  translator?: string;
  sort?: 'default' | 'callNumber' | 'chronology' | 'author';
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

  private buildWhere(filters: BookFilters = {}): Prisma.BookWhereInput {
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

    if (filters.bilingualOnly) {
      where.bilingualFacingText = true;
    }

    if (filters.translator && filters.translator !== 'All') {
      where.translator = filters.translator;
    }

    if (filters.search && filters.search.trim() !== '') {
      const term = filters.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { originalTitle: { contains: term, mode: 'insensitive' } },
        { author: { contains: term, mode: 'insensitive' } },
        { isbn: { contains: term, mode: 'insensitive' } },
        { callNumber: { contains: term, mode: 'insensitive' } },
        { translator: { contains: term, mode: 'insensitive' } },
      ];
    }

    return where;
  }

  async getAllBooks(filters: BookFilters = {}) {
    const where = this.buildWhere(filters);

    let orderBy: Prisma.BookOrderByWithRelationInput[] = [{ createdAt: 'desc' }];
    if (filters.sort === 'callNumber') {
      orderBy = [{ callNumber: 'asc' }, { isbn: 'asc' }];
    } else if (filters.sort === 'chronology') {
      orderBy = [{ chronologySortKey: 'asc' }, { callNumber: 'asc' }, { createdAt: 'desc' }];
    } else if (filters.sort === 'author') {
      orderBy = [{ author: 'asc' }, { chronologySortKey: 'asc' }];
    }

    const books = await this.prisma.book.findMany({
      where,
      include: {
        reviews: { select: { rating: true } },
      },
      orderBy,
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

  async getRoadmapFilters(filters: BookFilters = {}) {
    const [categories, eras, regions, traditions] = await Promise.all([
      this.prisma.book.groupBy({
        by: ['category'],
        where: this.buildWhere({ ...filters, category: undefined }),
        _count: { _all: true },
        orderBy: { category: 'asc' },
      }),
      this.prisma.book.groupBy({
        by: ['era'],
        where: { ...this.buildWhere({ ...filters, era: undefined }), era: { not: null } },
        _count: { _all: true },
        orderBy: { era: 'asc' },
      }),
      this.prisma.book.groupBy({
        by: ['region'],
        where: { ...this.buildWhere({ ...filters, region: undefined }), region: { not: null } },
        _count: { _all: true },
        orderBy: { region: 'asc' },
      }),
      this.prisma.book.groupBy({
        by: ['literaryTradition'],
        where: {
          ...this.buildWhere({ ...filters, literaryTradition: undefined }),
          literaryTradition: { not: null },
        },
        _count: { _all: true },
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
      facets: {
        categories: categories.map((c) => ({ value: c.category, count: c._count._all })),
        eras: eras
          .filter((e) => e.era)
          .map((e) => ({ value: e.era!, count: e._count._all })),
        regions: regions
          .filter((r) => r.region)
          .map((r) => ({ value: r.region!, count: r._count._all })),
        literaryTraditions: traditions
          .filter((t) => t.literaryTradition)
          .map((t) => ({ value: t.literaryTradition!, count: t._count._all })),
      },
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