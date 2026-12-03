import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';

export interface ScoredRecommendation {
  bookId: string;
  score: number; // 0..100
  reason: string;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
    category: string;
    era: string | null;
    imageUrl: string | null;
    availableCopies: number;
    totalCopies: number;
    averageRating: number;
    reviewCount: number;
  };
}

export class RecommendationService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  /**
   * Weighted hybrid recommendation score:
   * - 40% Same Category (user's Reading List, Borrows, Reviews)
   * - 30% Similar Users (collaborative overlap on saved/borrowed/reviewed books)
   * - 20% Popularity (borrows + reading list saves)
   * - 10% Average Rating (0..5 normalized)
   */
  async getRecommendationsForUser(userId: string, limit = 8): Promise<ScoredRecommendation[]> {
    const [userReadingList, userBorrows, userReviews] = await Promise.all([
      this.prisma.readingList.findMany({
        where: { userId },
        include: { book: { select: { id: true, title: true, category: true, era: true } } },
      }),
      this.prisma.borrowRequest.findMany({
        where: { userId },
        include: { book: { select: { id: true, title: true, category: true, era: true } } },
      }),
      this.prisma.review.findMany({
        where: { userId },
        include: { book: { select: { id: true, title: true, category: true, era: true } } },
      }),
    ]);

    const seenBookIds = new Set<string>();
    const categoryAffinity = new Map<string, number>();
    const anchorTitleByCategory = new Map<string, string>();

    const recordInterest = (
      book: { id: string; title: string; category: string },
      weight: number
    ) => {
      seenBookIds.add(book.id);
      categoryAffinity.set(book.category, (categoryAffinity.get(book.category) || 0) + weight);
      if (!anchorTitleByCategory.has(book.category)) {
        anchorTitleByCategory.set(book.category, book.title);
      }
    };

    for (const item of userReadingList) recordInterest(item.book, 1.2);
    for (const item of userBorrows) recordInterest(item.book, 1.5);
    for (const item of userReviews) {
      recordInterest(item.book, item.rating >= 4 ? 2.0 : 0.5);
    }

    const topCategories = Array.from(categoryAffinity.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat]) => cat);

    // Collaborative filtering: find similar users who interacted with the same volumes
    const peerBookScores = new Map<string, number>();
    const seedIds = Array.from(seenBookIds);
    if (seedIds.length > 0) {
      const [peerReads, peerReviews] = await Promise.all([
        this.prisma.readingList.findMany({
          where: { bookId: { in: seedIds }, userId: { not: userId } },
          select: { userId: true },
          take: 40,
        }),
        this.prisma.review.findMany({
          where: { bookId: { in: seedIds }, userId: { not: userId }, rating: { gte: 4 } },
          select: { userId: true },
          take: 40,
        }),
      ]);

      const peerUserIds = Array.from(
        new Set([...peerReads.map((p) => p.userId), ...peerReviews.map((p) => p.userId)])
      ).slice(0, 25);

      if (peerUserIds.length > 0) {
        const [peerOtherSaves, peerOtherBorrows, peerOtherReviews] = await Promise.all([
          this.prisma.readingList.findMany({
            where: { userId: { in: peerUserIds }, bookId: { notIn: seedIds } },
            select: { bookId: true },
            take: 100,
          }),
          this.prisma.borrowRequest.findMany({
            where: { userId: { in: peerUserIds }, bookId: { notIn: seedIds } },
            select: { bookId: true },
            take: 100,
          }),
          this.prisma.review.findMany({
            where: { userId: { in: peerUserIds }, bookId: { notIn: seedIds }, rating: { gte: 4 } },
            select: { bookId: true },
            take: 100,
          }),
        ]);

        for (const r of peerOtherSaves) {
          peerBookScores.set(r.bookId, (peerBookScores.get(r.bookId) || 0) + 1);
        }
        for (const b of peerOtherBorrows) {
          peerBookScores.set(b.bookId, (peerBookScores.get(b.bookId) || 0) + 1.5);
        }
        for (const rv of peerOtherReviews) {
          peerBookScores.set(rv.bookId, (peerBookScores.get(rv.bookId) || 0) + 2);
        }
      }
    }

    const peerCandidateIds = Array.from(peerBookScores.keys()).slice(0, 40);

    // Fetch a focused pool of candidates (peer picks + same-category + popular/recent fallback)
    const candidateWhere =
      topCategories.length > 0 || peerCandidateIds.length > 0
        ? {
            id: { notIn: seedIds },
            OR: [
              ...(topCategories.length > 0 ? [{ category: { in: topCategories } }] : []),
              ...(peerCandidateIds.length > 0 ? [{ id: { in: peerCandidateIds } }] : []),
            ],
          }
        : { id: { notIn: seedIds } };

    let candidates = await this.prisma.book.findMany({
      where: candidateWhere,
      take: 80,
      orderBy: [{ availableCopies: 'desc' }, { createdAt: 'desc' }],
      include: {
        reviews: { select: { rating: true } },
        _count: { select: { borrowRequests: true, readingLists: true } },
      },
    });

    if (candidates.length < limit) {
      const existingIds = new Set([...seedIds, ...candidates.map((c) => c.id)]);
      const extra = await this.prisma.book.findMany({
        where: { id: { notIn: Array.from(existingIds) } },
        take: Math.max(20, limit * 3),
        orderBy: { createdAt: 'desc' },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { borrowRequests: true, readingLists: true } },
        },
      });
      candidates = [...candidates, ...extra];
    }

    const deduped = new Map<string, (typeof candidates)[number]>();
    for (const c of candidates) {
      if (!deduped.has(c.id)) deduped.set(c.id, c);
    }
    candidates = Array.from(deduped.values());

    const maxCategoryWeight = Math.max(1, ...Array.from(categoryAffinity.values()));
    const maxPeerScore = Math.max(1, ...Array.from(peerBookScores.values()));
    const maxPopularity = Math.max(
      1,
      ...candidates.map((c) => (c._count?.borrowRequests || 0) + (c._count?.readingLists || 0))
    );

    const scored: ScoredRecommendation[] = candidates.map((book) => {
      const catWeight = categoryAffinity.get(book.category) || 0;
      const categoryComponent = catWeight > 0 ? (catWeight / maxCategoryWeight) * 40 : 0;

      const rawPeer = peerBookScores.get(book.id) || 0;
      const peerComponent = rawPeer > 0 ? (rawPeer / maxPeerScore) * 30 : 0;

      const popularity = (book._count?.borrowRequests || 0) + (book._count?.readingLists || 0);
      const popularityComponent = popularity > 0 ? (popularity / maxPopularity) * 20 : 4;

      const reviewCount = book.reviews.length;
      const averageRating =
        reviewCount > 0
          ? Number(
              (book.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1)
            )
          : 0;
      const ratingComponent = reviewCount > 0 ? (averageRating / 5) * 10 : 5;

      const score = Number(
        Math.min(100, categoryComponent + peerComponent + popularityComponent + ratingComponent).toFixed(1)
      );

      let reason = `Highlighted in ${book.category}`;
      if (peerComponent >= 12) {
        reason = 'Readers with similar taste loved this volume';
      } else if (categoryComponent >= 15 && anchorTitleByCategory.has(book.category)) {
        reason = `Because you engaged with "${anchorTitleByCategory.get(book.category)}"`;
      } else if (reviewCount > 0 && averageRating >= 4) {
        reason = `Highly rated (${averageRating}★) in ${book.category}`;
      } else if (popularity > 0) {
        reason = `Frequently requested in ${book.category}`;
      }

      return {
        bookId: book.id,
        score,
        reason,
        book: {
          id: book.id,
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          category: book.category,
          era: book.era,
          imageUrl: book.imageUrl,
          availableCopies: book.availableCopies,
          totalCopies: book.totalCopies,
          averageRating,
          reviewCount,
        },
      };
    });

    const top = scored.sort((a, b) => b.score - a.score).slice(0, limit);

    // Best-effort persistence into Recommendation table for analytics/history
    if (top.length > 0 && this.prisma.recommendation?.upsert) {
      await Promise.all(
        top.map((rec) =>
          this.prisma.recommendation
            .upsert({
              where: { userId_bookId: { userId, bookId: rec.bookId } },
              update: { score: rec.score, reason: rec.reason },
              create: { userId, bookId: rec.bookId, score: rec.score, reason: rec.reason },
            })
            .catch(() => null)
        )
      );
    }

    return top;
  }

  async getRelatedBooks(bookId: string, limit = 4): Promise<ScoredRecommendation[]> {
    const source = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!source) return [];

    const related = await this.prisma.book.findMany({
      where: {
        id: { not: bookId },
        OR: [
          { category: source.category },
          ...(source.era ? [{ era: source.era }] : []),
          { author: source.author },
        ],
      },
      take: limit * 3,
      include: {
        reviews: { select: { rating: true } },
        _count: { select: { borrowRequests: true, readingLists: true } },
      },
    });

    return related
      .map((book) => {
        const sameAuthor = book.author === source.author ? 35 : 0;
        const sameCategory = book.category === source.category ? 40 : 0;
        const sameEra = source.era && book.era === source.era ? 15 : 0;
        const reviewCount = book.reviews.length;
        const averageRating =
          reviewCount > 0
            ? Number(
                (book.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1)
              )
            : 0;
        const score = Number(Math.min(100, sameAuthor + sameCategory + sameEra + (averageRating / 5) * 10).toFixed(1));
        const reason =
          sameAuthor > 0
            ? `Also by ${book.author}`
            : sameCategory > 0
            ? `Same shelf · ${book.category}`
            : `Companion ${book.era || 'archival'} edition`;

        return {
          bookId: book.id,
          score,
          reason,
          book: {
            id: book.id,
            title: book.title,
            author: book.author,
            isbn: book.isbn,
            category: book.category,
            era: book.era,
            imageUrl: book.imageUrl,
            availableCopies: book.availableCopies,
            totalCopies: book.totalCopies,
            averageRating,
            reviewCount,
          },
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}

export const recommendationService = new RecommendationService();
