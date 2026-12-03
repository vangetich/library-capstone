import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';
import { GamificationService, gamificationService } from './gamification.service';

export const VALID_READING_STATUSES = ['On Desk', 'Shelved', 'Completed', 'Reference'] as const;
export type ValidReadingStatus = (typeof VALID_READING_STATUSES)[number];

export interface UpsertScholarlyStateInput {
  status?: string;
  readingProgress?: string;
}

export interface UpdateReadingProgressInput {
  currentPage?: number;
  totalPages?: number;
  percentComplete?: number;
  readingProgress?: string;
}

export class StudyService {
  private gamification?: GamificationService;

  constructor(private prisma: PrismaClient = defaultPrisma, gamification?: GamificationService) {
    this.gamification = gamification ?? (prisma === defaultPrisma ? gamificationService : undefined);
  }

  async getUserStudySnapshot(userId: string) {
    const [notes, states, folios] = await Promise.all([
      this.prisma.marginaliaNote.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.scholarlyState.findMany({
        where: { userId },
      }),
      this.prisma.folio.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        include: {
          books: {
            select: { bookId: true, addedAt: true },
            orderBy: { addedAt: 'desc' },
          },
        },
      }),
    ]);

    const marginaliaByBook: Record<
      string,
      Array<{ id: string; citation: string; note: string; createdAt: string }>
    > = {};
    for (const item of notes) {
      if (!marginaliaByBook[item.bookId]) {
        marginaliaByBook[item.bookId] = [];
      }
      marginaliaByBook[item.bookId].push({
        id: item.id,
        citation: item.citation,
        note: item.note,
        createdAt: item.createdAt.toISOString().split('T')[0],
      });
    }

    const statusByBook: Record<string, string> = {};
    const progressByBook: Record<string, string> = {};
    for (const st of states) {
      if (st.status) statusByBook[st.bookId] = st.status;
      if (st.readingProgress) progressByBook[st.bookId] = st.readingProgress;
    }

    const formattedFolios = folios.map((f) => ({
      id: f.id,
      name: f.name,
      description: f.description,
      bookIds: f.books.map((b) => b.bookId),
      createdAt: f.createdAt.toISOString(),
    }));

    return {
      marginaliaByBook,
      statusByBook,
      progressByBook,
      folios: formattedFolios,
    };
  }

  async addMarginalia(userId: string, bookId: string, citation: string, note: string) {
    const cleanCitation = citation.trim();
    const cleanNote = note.trim();
    if (!cleanCitation || !cleanNote) {
      throw new AppError('Citation and note are required', 400);
    }

    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    const created = await this.prisma.marginaliaNote.create({
      data: {
        userId,
        bookId,
        citation: cleanCitation,
        note: cleanNote,
      },
    });

    return {
      id: created.id,
      bookId: created.bookId,
      citation: created.citation,
      note: created.note,
      createdAt: created.createdAt.toISOString().split('T')[0],
    };
  }

  async deleteMarginalia(userId: string, noteId: string) {
    const existing = await this.prisma.marginaliaNote.findUnique({
      where: { id: noteId },
    });

    if (!existing) {
      throw new AppError('Marginalia note not found', 404);
    }
    if (existing.userId !== userId) {
      throw new AppError('Forbidden: You can only delete your own marginalia', 403);
    }

    await this.prisma.marginaliaNote.delete({ where: { id: noteId } });
    return { message: 'Marginalia note removed', id: noteId };
  }

  async upsertScholarlyState(
    userId: string,
    bookId: string,
    input: UpsertScholarlyStateInput
  ) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    if (
      input.status !== undefined &&
      !(VALID_READING_STATUSES as readonly string[]).includes(input.status)
    ) {
      throw new AppError(
        `Invalid reading status. Allowed: ${VALID_READING_STATUSES.join(', ')}`,
        400
      );
    }

    const updateData: { status?: string; readingProgress?: string } = {};
    if (input.status !== undefined) updateData.status = input.status;
    if (input.readingProgress !== undefined) {
      updateData.readingProgress = input.readingProgress.trim();
    }

    return this.prisma.scholarlyState.upsert({
      where: { userId_bookId: { userId, bookId } },
      update: updateData,
      create: {
        userId,
        bookId,
        status: input.status ?? 'Shelved',
        readingProgress: input.readingProgress?.trim() ?? '',
      },
    });
  }

  async updateReadingProgress(
    userId: string,
    bookId: string,
    input: UpdateReadingProgressInput
  ) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    const existing = await this.prisma.scholarlyState.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });

    const prevPage = existing?.currentPage ?? 0;
    const nextTotalPages = input.totalPages ?? existing?.totalPages ?? 0;
    let nextCurrentPage = input.currentPage ?? prevPage;
    if (nextTotalPages > 0 && nextCurrentPage > nextTotalPages) {
      nextCurrentPage = nextTotalPages;
    }

    let nextPercent =
      input.percentComplete !== undefined
        ? Math.min(100, Math.max(0, input.percentComplete))
        : nextTotalPages > 0
        ? Math.min(100, Math.round((nextCurrentPage / nextTotalPages) * 100))
        : existing?.percentComplete ?? 0;

    if (input.percentComplete === 100 && nextTotalPages > 0 && input.currentPage === undefined) {
      nextCurrentPage = nextTotalPages;
    }

    const wasAlreadyCompleted = Boolean(existing?.completedAt || existing?.percentComplete === 100);
    const newlyCompleted = nextPercent === 100 && !wasAlreadyCompleted;
    const now = new Date();
    const nextStatus =
      nextPercent === 100
        ? 'Completed'
        : nextPercent > 0
        ? 'On Desk'
        : existing?.status || 'Shelved';

    const progressLabel =
      input.readingProgress !== undefined
        ? input.readingProgress.trim()
        : nextTotalPages > 0
        ? `Page ${nextCurrentPage} of ${nextTotalPages} (${nextPercent}%)`
        : `${nextPercent}% complete`;

    const saved = await this.prisma.scholarlyState.upsert({
      where: { userId_bookId: { userId, bookId } },
      update: {
        currentPage: nextCurrentPage,
        totalPages: nextTotalPages,
        percentComplete: nextPercent,
        status: nextStatus,
        readingProgress: progressLabel,
        ...(newlyCompleted ? { completedAt: now } : {}),
      },
      create: {
        userId,
        bookId,
        currentPage: nextCurrentPage,
        totalPages: nextTotalPages,
        percentComplete: nextPercent,
        status: nextStatus,
        readingProgress: progressLabel,
        ...(newlyCompleted ? { completedAt: now } : {}),
      },
    });

    const pagesDelta = Math.max(0, nextCurrentPage - prevPage);
    let xpAwarded = 0;
    let newlyUnlockedBadges: Array<{ code: string; name: string; description: string }> = [];

    if (this.gamification) {
      try {
        if (newlyCompleted) {
          const reward = await this.gamification.recordActivity(userId, 'COMPLETE_BOOK', {
            pagesDelta,
          });
          xpAwarded = reward.xpAwarded;
          newlyUnlockedBadges = reward.newlyUnlockedBadges;
        } else if (pagesDelta > 0) {
          await this.gamification.addPagesRead(userId, pagesDelta);
        }
      } catch {
        // Non-blocking gamification update
      }
    }

    return {
      state: saved,
      xpAwarded,
      newlyUnlockedBadges,
    };
  }

  async createFolio(userId: string, name: string, description?: string) {
    const cleanName = name.trim();
    if (!cleanName) {
      throw new AppError('Folio name is required', 400);
    }
    if (cleanName.length > 80) {
      throw new AppError('Folio name must be 80 characters or fewer', 400);
    }

    const existing = await this.prisma.folio.findUnique({
      where: { userId_name: { userId, name: cleanName } },
    });
    if (existing) {
      throw new AppError('A folio with this name already exists', 409);
    }

    const created = await this.prisma.folio.create({
      data: {
        userId,
        name: cleanName,
        description: description?.trim() || null,
      },
    });

    return {
      id: created.id,
      name: created.name,
      description: created.description,
      bookIds: [] as string[],
      createdAt: created.createdAt.toISOString(),
    };
  }

  async deleteFolio(userId: string, folioId: string) {
    const existing = await this.prisma.folio.findUnique({ where: { id: folioId } });
    if (!existing) {
      throw new AppError('Folio not found', 404);
    }
    if (existing.userId !== userId) {
      throw new AppError('Forbidden: You can only delete your own folio', 403);
    }

    await this.prisma.folio.delete({ where: { id: folioId } });
    return { message: 'Folio deleted', id: folioId };
  }

  async addBookToFolio(userId: string, folioId: string, bookId: string) {
    const folio = await this.prisma.folio.findUnique({ where: { id: folioId } });
    if (!folio) {
      throw new AppError('Folio not found', 404);
    }
    if (folio.userId !== userId) {
      throw new AppError('Forbidden: You can only modify your own folio', 403);
    }

    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    const existing = await this.prisma.folioBook.findUnique({
      where: { folioId_bookId: { folioId, bookId } },
    });
    if (existing) {
      return { folioId, bookId, alreadyPresent: true };
    }

    await this.prisma.folioBook.create({
      data: { folioId, bookId },
    });

    return { folioId, bookId, alreadyPresent: false };
  }

  async removeBookFromFolio(userId: string, folioId: string, bookId: string) {
    const folio = await this.prisma.folio.findUnique({ where: { id: folioId } });
    if (!folio) {
      throw new AppError('Folio not found', 404);
    }
    if (folio.userId !== userId) {
      throw new AppError('Forbidden: You can only modify your own folio', 403);
    }

    await this.prisma.folioBook.deleteMany({
      where: { folioId, bookId },
    });

    return { message: 'Volume removed from folio', folioId, bookId };
  }
}

export const studyService = new StudyService();
