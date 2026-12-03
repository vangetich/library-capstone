import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient } from '@prisma/client';
import { EnrichmentService } from '../../src/services/enrichment.service';

function makeJsonResponse(data: any, ok = true): Response {
  return {
    ok,
    json: async () => data,
  } as Response;
}

describe('EnrichmentService (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let fetchMock: ReturnType<typeof vi.fn>;
  let enrichmentService: EnrichmentService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    fetchMock = vi.fn();
    enrichmentService = new EnrichmentService(prismaMock, fetchMock as unknown as typeof fetch);
  });

  it('extracts cover, publisher, year, and description from Open Library ISBN lookup', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('openlibrary.org/api/books')) {
        return makeJsonResponse({
          'ISBN:9780140449334': {
            title: 'Meditations',
            authors: [{ name: 'Marcus Aurelius' }],
            publishers: [{ name: 'Penguin Classics' }],
            publish_date: '2006',
            cover: { large: 'http://covers.openlibrary.org/b/id/12345-L.jpg' },
            notes: 'A series of personal writings on Stoic philosophy.',
            subjects: [{ name: 'Stoics' }, { name: 'Ethics' }],
          },
        });
      }
      return makeJsonResponse({});
    });

    const result = await enrichmentService.lookupMetadata({ isbn: '978-0-14-044933-4' });

    expect(result.source).toBe('openlibrary');
    expect(result.title).toBe('Meditations');
    expect(result.author).toBe('Marcus Aurelius');
    expect(result.publisher).toBe('Penguin Classics');
    expect(result.publicationYear).toBe(2006);
    expect(result.imageUrl).toBe('https://covers.openlibrary.org/b/id/12345-L.jpg');
    expect(result.description).toContain('Stoic philosophy');
    expect(result.subjects).toEqual(['Stoics', 'Ethics']);
  });

  it('merges Open Library search and Google Books fallback when ISBN lookup misses', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('openlibrary.org/search.json')) {
        return makeJsonResponse({
          docs: [
            {
              title: 'The Republic',
              author_name: ['Plato'],
              first_publish_year: 1992,
              cover_i: 998877,
              publisher: ['Hackett Publishing'],
            },
          ],
        });
      }
      if (url.includes('googleapis.com/books/v1/volumes')) {
        return makeJsonResponse({
          items: [
            {
              volumeInfo: {
                description: 'Socratic dialogue concerning justice and the ideal city-state.',
              },
            },
          ],
        });
      }
      return makeJsonResponse({});
    });

    const result = await enrichmentService.lookupMetadata({
      title: 'The Republic',
      author: 'Plato',
    });

    expect(result.source).toBe('combined');
    expect(result.imageUrl).toBe('https://covers.openlibrary.org/b/id/998877-L.jpg');
    expect(result.publisher).toBe('Hackett Publishing');
    expect(result.publicationYear).toBe(1992);
    expect(result.description).toContain('Socratic dialogue');
  });

  it('enriches only missing fields on a book unless overwrite is true', async () => {
    prismaMock.book.findUnique.mockResolvedValue({
      id: 'b1',
      title: 'Meditations',
      author: 'Marcus Aurelius',
      isbn: '9780140449334',
      imageUrl: null,
      description: 'Existing thorough archival synopsis recorded by curator.',
      publisher: null,
      publicationYear: null,
    } as any);

    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('openlibrary.org/api/books')) {
        return makeJsonResponse({
          'ISBN:9780140449334': {
            publishers: [{ name: 'Penguin Classics' }],
            publish_date: '2006',
            cover: { large: 'https://covers.openlibrary.org/b/id/12345-L.jpg' },
            notes: 'Replacement description',
          },
        });
      }
      return makeJsonResponse({});
    });

    prismaMock.book.update.mockResolvedValue({
      id: 'b1',
      imageUrl: 'https://covers.openlibrary.org/b/id/12345-L.jpg',
      publisher: 'Penguin Classics',
      publicationYear: 2006,
    } as any);

    const outcome = await enrichmentService.enrichBookById('b1', false);

    expect(outcome.enrichedFields).toEqual(['imageUrl', 'publisher', 'publicationYear']);
    expect(prismaMock.book.update).toHaveBeenCalledWith({
      where: { id: 'b1' },
      data: {
        imageUrl: 'https://covers.openlibrary.org/b/id/12345-L.jpg',
        publisher: 'Penguin Classics',
        publicationYear: 2006,
      },
    });
  });

  it('throws 404 when enriching a non-existent book', async () => {
    prismaMock.book.findUnique.mockResolvedValue(null);
    await expect(enrichmentService.enrichBookById('missing-id')).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('computes catalog metadata coverage counts accurately', async () => {
    prismaMock.book.count
      .mockResolvedValueOnce(100)
      .mockResolvedValueOnce(92)
      .mockResolvedValueOnce(88)
      .mockResolvedValueOnce(75)
      .mockResolvedValueOnce(70)
      .mockResolvedValueOnce(64);

    const coverage = await enrichmentService.getMetadataCoverage();
    expect(coverage).toEqual({
      totalBooks: 100,
      withCover: 92,
      missingCover: 8,
      withDescription: 88,
      withPublisher: 75,
      withPublicationYear: 70,
      withCallNumber: 64,
    });
  });
});
