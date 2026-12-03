import { describe, it, expect, beforeEach } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient } from '@prisma/client';
import { StudyService } from '../../src/services/study.service';

describe('StudyService (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let studyService: StudyService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    studyService = new StudyService(prismaMock);
  });

  it('aggregates user study snapshot across marginalia, scholarly states, and folios', async () => {
    prismaMock.marginaliaNote.findMany.mockResolvedValue([
      {
        id: 'm1',
        userId: 'u1',
        bookId: 'b1',
        citation: 'Stephanus 514a',
        note: 'Allegory of the Cave opening.',
        createdAt: new Date('2026-12-03T10:00:00.000Z'),
        updatedAt: new Date('2026-12-03T10:00:00.000Z'),
      },
    ]);
    prismaMock.scholarlyState.findMany.mockResolvedValue([
      {
        id: 's1',
        userId: 'u1',
        bookId: 'b1',
        status: 'On Desk',
        readingProgress: 'Book VII, 514a–520a',
        updatedAt: new Date('2026-12-03T10:00:00.000Z'),
      },
    ]);
    prismaMock.folio.findMany.mockResolvedValue([
      {
        id: 'f1',
        userId: 'u1',
        name: 'Stoic Ethics Seminar',
        description: 'Primary imperial sources',
        createdAt: new Date('2026-12-01T10:00:00.000Z'),
        updatedAt: new Date('2026-12-01T10:00:00.000Z'),
        books: [{ bookId: 'b1', addedAt: new Date('2026-12-02T10:00:00.000Z') }],
      } as any,
    ]);

    const snapshot = await studyService.getUserStudySnapshot('u1');

    expect(snapshot.marginaliaByBook.b1).toEqual([
      {
        id: 'm1',
        citation: 'Stephanus 514a',
        note: 'Allegory of the Cave opening.',
        createdAt: '2026-12-03',
      },
    ]);
    expect(snapshot.statusByBook.b1).toBe('On Desk');
    expect(snapshot.progressByBook.b1).toBe('Book VII, 514a–520a');
    expect(snapshot.folios).toEqual([
      {
        id: 'f1',
        name: 'Stoic Ethics Seminar',
        description: 'Primary imperial sources',
        bookIds: ['b1'],
        createdAt: '2026-12-01T10:00:00.000Z',
      },
    ]);
  });

  it('adds marginalia for an existing book and rejects unknown books with 404', async () => {
    prismaMock.book.findUnique.mockResolvedValueOnce({ id: 'b1' } as any);
    prismaMock.marginaliaNote.create.mockResolvedValueOnce({
      id: 'm2',
      userId: 'u1',
      bookId: 'b1',
      citation: 'Bk. II.14',
      note: 'On civic virtue.',
      createdAt: new Date('2026-12-03T12:00:00.000Z'),
      updatedAt: new Date('2026-12-03T12:00:00.000Z'),
    });

    const created = await studyService.addMarginalia(
      'u1',
      'b1',
      '  Bk. II.14  ',
      '  On civic virtue.  '
    );
    expect(created).toEqual({
      id: 'm2',
      bookId: 'b1',
      citation: 'Bk. II.14',
      note: 'On civic virtue.',
      createdAt: '2026-12-03',
    });

    prismaMock.book.findUnique.mockResolvedValueOnce(null);
    await expect(
      studyService.addMarginalia('u1', 'missing', 'Bk. I', 'Note')
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('enforces ownership when deleting marginalia', async () => {
    prismaMock.marginaliaNote.findUnique.mockResolvedValueOnce({
      id: 'm1',
      userId: 'other-user',
    } as any);

    await expect(studyService.deleteMarginalia('u1', 'm1')).rejects.toMatchObject({
      statusCode: 403,
    });

    prismaMock.marginaliaNote.findUnique.mockResolvedValueOnce({
      id: 'm1',
      userId: 'u1',
    } as any);
    prismaMock.marginaliaNote.delete.mockResolvedValueOnce({ id: 'm1' } as any);

    const res = await studyService.deleteMarginalia('u1', 'm1');
    expect(res).toEqual({ message: 'Marginalia note removed', id: 'm1' });
  });

  it('upserts scholarly reading status and progress and validates status enum', async () => {
    prismaMock.book.findUnique.mockResolvedValueOnce({ id: 'b1' } as any);
    await expect(
      studyService.upsertScholarlyState('u1', 'b1', { status: 'InvalidState' })
    ).rejects.toMatchObject({ statusCode: 400 });

    prismaMock.book.findUnique.mockResolvedValueOnce({ id: 'b1' } as any);
    prismaMock.scholarlyState.upsert.mockResolvedValueOnce({
      id: 's1',
      userId: 'u1',
      bookId: 'b1',
      status: 'Completed',
      readingProgress: 'End of Book XII',
      updatedAt: new Date(),
    });

    const state = await studyService.upsertScholarlyState('u1', 'b1', {
      status: 'Completed',
      readingProgress: 'End of Book XII',
    });
    expect(state.status).toBe('Completed');
    expect(state.readingProgress).toBe('End of Book XII');
  });

  it('creates folios, blocks duplicate names with 409, and manages folio book membership', async () => {
    prismaMock.folio.findUnique.mockResolvedValueOnce({ id: 'f1' } as any);
    await expect(studyService.createFolio('u1', 'Stoicism')).rejects.toMatchObject({
      statusCode: 409,
    });

    prismaMock.folio.findUnique.mockResolvedValueOnce(null);
    prismaMock.folio.create.mockResolvedValueOnce({
      id: 'f2',
      userId: 'u1',
      name: 'Greek Tragedy',
      description: 'Sophocles & Euripides',
      createdAt: new Date('2026-12-03T12:00:00.000Z'),
      updatedAt: new Date('2026-12-03T12:00:00.000Z'),
    });

    const created = await studyService.createFolio(
      'u1',
      'Greek Tragedy',
      'Sophocles & Euripides'
    );
    expect(created.name).toBe('Greek Tragedy');
    expect(created.bookIds).toEqual([]);

    // Idempotent book add
    prismaMock.folio.findUnique.mockResolvedValueOnce({ id: 'f2', userId: 'u1' } as any);
    prismaMock.book.findUnique.mockResolvedValueOnce({ id: 'b1' } as any);
    prismaMock.folioBook.findUnique.mockResolvedValueOnce({ id: 'fb1' } as any);
    const already = await studyService.addBookToFolio('u1', 'f2', 'b1');
    expect(already.alreadyPresent).toBe(true);

    // Ownership check on remove
    prismaMock.folio.findUnique.mockResolvedValueOnce({ id: 'f2', userId: 'other' } as any);
    await expect(studyService.removeBookFromFolio('u1', 'f2', 'b1')).rejects.toMatchObject({
      statusCode: 403,
    });

    // Clean remove
    prismaMock.folio.findUnique.mockResolvedValueOnce({ id: 'f2', userId: 'u1' } as any);
    prismaMock.folioBook.deleteMany.mockResolvedValueOnce({ count: 1 });
    const removed = await studyService.removeBookFromFolio('u1', 'f2', 'b1');
    expect(removed).toEqual({
      message: 'Volume removed from folio',
      folioId: 'f2',
      bookId: 'b1',
    });
  });
});
