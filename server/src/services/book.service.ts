import { PrismaClient, Prisma, BorrowStatus, WaitlistStatus } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export interface AvailabilityPrediction {
  bookId: string;
  availableNow: boolean;
  availableCopies: number;
  totalCopies: number;
  activeLoansCount: number;
  waitlistCount: number;
  userPosition: number | null;
  avgLoanDays: number;
  estimatedWaitDays: number;
  estimatedAvailableDate: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  basis: string;
}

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

  async predictAvailability(
    bookId: string,
    userId?: string,
    now: Date = new Date()
  ): Promise<AvailabilityPrediction> {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true, availableCopies: true, totalCopies: true },
    });

    if (!book) {
      throw new AppError('Book not found', 404);
    }

    const [activeLoans, waitlistCount, userWaitlistEntry, returnedHistory] = await Promise.all([
      this.prisma.borrowRequest.findMany({
        where: { bookId, status: BorrowStatus.APPROVED },
        select: { dueDate: true, requestDate: true },
        orderBy: { dueDate: 'asc' },
      }),
      this.prisma.waitlist.count({
        where: { bookId, status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] } },
      }),
      userId
        ? this.prisma.waitlist.findFirst({
            where: {
              bookId,
              userId,
              status: { in: [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED] },
            },
            select: { position: true, status: true },
          })
        : Promise.resolve(null),
      this.prisma.borrowRequest.findMany({
        where: {
          bookId,
          status: BorrowStatus.RETURNED,
          returnDate: { not: null },
        },
        select: { requestDate: true, returnDate: true },
        orderBy: { returnDate: 'desc' },
        take: 10,
      }),
    ]);

    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    let avgLoanDays = 14;
    if (returnedHistory.length > 0) {
      const durations = returnedHistory
        .filter((h) => h.returnDate)
        .map((h) =>
          Math.max(1, Math.min(28, Math.round((h.returnDate!.getTime() - h.requestDate.getTime()) / MS_PER_DAY)))
        );
      if (durations.length > 0) {
        avgLoanDays = Math.round(durations.reduce((s, d) => s + d, 0) / durations.length);
      }
    }

    if (book.availableCopies > 0) {
      return {
        bookId: book.id,
        availableNow: true,
        availableCopies: book.availableCopies,
        totalCopies: book.totalCopies,
        activeLoansCount: activeLoans.length,
        waitlistCount,
        userPosition: userWaitlistEntry?.position ?? null,
        avgLoanDays,
        estimatedWaitDays: 0,
        estimatedAvailableDate: now.toISOString(),
        confidence: 'HIGH',
        basis: `${book.availableCopies} of ${book.totalCopies} copies ready on shelf right now.`,
      };
    }

    // Estimate next return windows from active loans
    const sortedReturnDates = activeLoans
      .map((l) => {
        if (!l.dueDate) {
          const fallback = new Date(l.requestDate);
          fallback.setDate(fallback.getDate() + avgLoanDays);
          return fallback;
        }
        if (l.dueDate <= now) {
          // Already overdue: expect return within ~2 days
          const overdueExpected = new Date(now);
          overdueExpected.setDate(overdueExpected.getDate() + 2);
          return overdueExpected;
        }
        return l.dueDate;
      })
      .sort((a, b) => a.getTime() - b.getTime());

    const queueSpot = userWaitlistEntry ? userWaitlistEntry.position : waitlistCount + 1;
    let estimatedDate: Date;
    let confidence: 'HIGH' | 'MEDIUM' | 'LOW';
    let basis: string;

    if (sortedReturnDates.length > 0) {
      const cycleIndex = Math.floor((queueSpot - 1) / sortedReturnDates.length);
      const loanIndex = (queueSpot - 1) % sortedReturnDates.length;
      estimatedDate = new Date(sortedReturnDates[loanIndex]);
      if (cycleIndex > 0) {
        estimatedDate.setDate(estimatedDate.getDate() + cycleIndex * avgLoanDays);
      }
      confidence = queueSpot <= sortedReturnDates.length && returnedHistory.length >= 2 ? 'HIGH' : 'MEDIUM';
      const dueStr = sortedReturnDates[0].toISOString().split('T')[0];
      basis =
        queueSpot > 1
          ? `Next copy due ${dueStr}; adjusted for position #${queueSpot} in waitlist (${avgLoanDays}d avg loan).`
          : `Based on earliest active loan due ${dueStr} (${avgLoanDays}d avg turnover).`;
    } else {
      estimatedDate = new Date(now);
      estimatedDate.setDate(estimatedDate.getDate() + avgLoanDays * queueSpot);
      confidence = 'LOW';
      basis = `No active due dates recorded; estimated from ${avgLoanDays}-day standard loan window.`;
    }

    const estimatedWaitDays = Math.max(
      1,
      Math.ceil((estimatedDate.getTime() - now.getTime()) / MS_PER_DAY)
    );

    return {
      bookId: book.id,
      availableNow: false,
      availableCopies: book.availableCopies,
      totalCopies: book.totalCopies,
      activeLoansCount: activeLoans.length,
      waitlistCount,
      userPosition: userWaitlistEntry?.position ?? null,
      avgLoanDays,
      estimatedWaitDays,
      estimatedAvailableDate: estimatedDate.toISOString(),
      confidence,
      basis,
    };
  }
}

export const bookService = new BookService();