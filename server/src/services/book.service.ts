import { PrismaClient, Prisma } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export type BookSortOption =
  | 'default'
  | 'title_asc'
  | 'title_desc'
  | 'author'
  | 'year_asc'
  | 'year_desc'
  | 'callNumber'
  | 'chronology';

export interface BookFilters {
  search?: string;
  category?: string;
  era?: string;
  region?: string;
  literaryTradition?: string;
  bilingualOnly?: boolean;
  availableOnly?: boolean;
  translator?: string;
  sort?: BookSortOption;
}

export interface PaginatedBookFilters extends BookFilters {
  page?: number;
  limit?: number;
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

    if (filters.availableOnly) {
      where.availableCopies = { gt: 0 };
    }

    if (filters.translator && filters.translator !== 'All') {
      where.translator = filters.translator;
    }

    if (filters.search && filters.search.trim() !== '') {
      const term = filters.search.trim();
      const tokens = term.split(/\s+/).filter(Boolean);
      const tokenFilter = (t: string): Prisma.BookWhereInput => ({
        OR: [
          { title: { contains: t, mode: 'insensitive' } },
          { originalTitle: { contains: t, mode: 'insensitive' } },
          { author: { contains: t, mode: 'insensitive' } },
          { isbn: { contains: t, mode: 'insensitive' } },
          { callNumber: { contains: t, mode: 'insensitive' } },
          { translator: { contains: t, mode: 'insensitive' } },
          { category: { contains: t, mode: 'insensitive' } },
        ],
      });

      if (tokens.length === 1) {
        where.OR = tokenFilter(tokens[0]).OR;
      } else {
        where.AND = tokens.map(tokenFilter);
      }
    }

    return where;
  }

  private buildOrderBy(sort?: BookSortOption): Prisma.BookOrderByWithRelationInput[] {
    if (sort === 'title_asc') return [{ title: 'asc' }];
    if (sort === 'title_desc') return [{ title: 'desc' }];
    if (sort === 'year_asc') return [{ publicationYear: 'asc' }, { title: 'asc' }];
    if (sort === 'year_desc') return [{ publicationYear: 'desc' }, { title: 'asc' }];
    if (sort === 'callNumber') return [{ callNumber: 'asc' }, { isbn: 'asc' }];
    if (sort === 'chronology') {
      return [{ chronologySortKey: 'asc' }, { callNumber: 'asc' }, { createdAt: 'desc' }];
    }
    if (sort === 'author') return [{ author: 'asc' }, { title: 'asc' }];
    return [{ createdAt: 'desc' }];
  }

  async getAllBooks(filters: BookFilters = {}) {
    const where = this.buildWhere(filters);
    const orderBy = this.buildOrderBy(filters.sort);

    const books = await this.prisma.book.findMany({
      where,
      include: {
        reviews: { select: { rating: true } },
      },
      orderBy,
    });

    return books.map((book) => this.formatBookWithRating(book));
  }

  async getBooksPaginated(filters: PaginatedBookFilters = {}) {
    const page = Math.max(1, Math.floor(filters.page || 1));
    const limit = Math.min(100, Math.max(1, Math.floor(filters.limit || 24)));
    const skip = (page - 1) * limit;
    const where = this.buildWhere(filters);
    const orderBy = this.buildOrderBy(filters.sort);

    const [books, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        include: {
          reviews: { select: { rating: true } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.book.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      books: books.map((book) => this.formatBookWithRating(book)),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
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