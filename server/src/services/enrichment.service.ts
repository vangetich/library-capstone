import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export interface MetadataLookupQuery {
  isbn?: string;
  title?: string;
  author?: string;
}

export interface EnrichedMetadata {
  source: 'openlibrary' | 'google-books' | 'combined' | 'none';
  title?: string;
  author?: string;
  isbn?: string;
  publisher?: string;
  publicationYear?: number;
  description?: string;
  imageUrl?: string;
  subjects?: string[];
}

type FetchLike = typeof fetch;

function cleanIsbnString(isbn?: string): string {
  return (isbn || '').replace(/[^0-9Xx]/g, '').toUpperCase();
}

function parseYear(raw?: string | number | null): number | undefined {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0 && raw <= 2100) {
    return raw;
  }
  if (typeof raw === 'string') {
    const match = raw.match(/\b(1[4-9]\d{2}|20\d{2})\b/);
    if (match) return Number(match[1]);
  }
  return undefined;
}

function upgradeHttps(url?: string | null): string | undefined {
  if (!url) return undefined;
  return url.replace(/^http:\/\//i, 'https://');
}

export class EnrichmentService {
  constructor(
    private prisma: PrismaClient = defaultPrisma,
    private fetchFn: FetchLike = fetch
  ) {}

  private async fetchJson(url: string): Promise<any | null> {
    try {
      const response = await this.fetchFn(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  }

  async lookupMetadata(query: MetadataLookupQuery): Promise<EnrichedMetadata> {
    const cleanIsbn = cleanIsbnString(query.isbn);
    const title = query.title?.trim() || '';
    const author = query.author?.trim() || '';

    if (!cleanIsbn && !title) {
      throw new AppError('Provide an ISBN or book title to look up metadata', 400);
    }

    const result: EnrichedMetadata = { source: 'none' };
    let usedOpenLibrary = false;
    let usedGoogleBooks = false;

    // 1. Open Library ISBN direct lookup
    if (cleanIsbn.length === 10 || cleanIsbn.length === 13) {
      const bibkey = `ISBN:${cleanIsbn}`;
      const olBookData = await this.fetchJson(
        `https://openlibrary.org/api/books?bibkeys=${encodeURIComponent(bibkey)}&format=json&jscmd=data`
      );
      const entry = olBookData?.[bibkey];
      if (entry) {
        usedOpenLibrary = true;
        result.title = entry.title || undefined;
        result.author = entry.authors?.[0]?.name || undefined;
        result.isbn = cleanIsbn;
        result.publisher = entry.publishers?.[0]?.name || undefined;
        result.publicationYear = parseYear(entry.publish_date);
        result.imageUrl = upgradeHttps(entry.cover?.large || entry.cover?.medium);
        if (typeof entry.notes === 'string') {
          result.description = entry.notes;
        } else if (typeof entry.excerpts?.[0]?.text === 'string') {
          result.description = entry.excerpts[0].text;
        }
        if (Array.isArray(entry.subjects)) {
          result.subjects = entry.subjects
            .slice(0, 6)
            .map((s: any) => (typeof s === 'string' ? s : s?.name))
            .filter(Boolean);
        }
      }
    }

    // 2. Open Library Search fallback (fills missing cover, year, publisher, ISBN)
    if (!result.imageUrl || !result.publisher || !result.publicationYear) {
      const params = new URLSearchParams({ limit: '3' });
      if (cleanIsbn.length === 10 || cleanIsbn.length === 13) {
        params.set('isbn', cleanIsbn);
      } else {
        if (title) params.set('title', title);
        if (author) params.set('author', author);
      }
      const searchData = await this.fetchJson(
        `https://openlibrary.org/search.json?${params.toString()}`
      );
      const doc = searchData?.docs?.[0];
      if (doc) {
        usedOpenLibrary = true;
        if (!result.title && doc.title) result.title = doc.title;
        if (!result.author && Array.isArray(doc.author_name) && doc.author_name[0]) {
          result.author = doc.author_name[0];
        }
        if (!result.isbn && Array.isArray(doc.isbn) && doc.isbn[0]) {
          result.isbn = doc.isbn[0];
        }
        if (!result.publisher && Array.isArray(doc.publisher) && doc.publisher[0]) {
          result.publisher = doc.publisher[0];
        }
        if (!result.publicationYear) {
          result.publicationYear = parseYear(doc.first_publish_year);
        }
        if (!result.imageUrl && doc.cover_i) {
          result.imageUrl = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
        }
        if (!result.subjects && Array.isArray(doc.subject)) {
          result.subjects = doc.subject.slice(0, 6);
        }
      }
    }

    // 3. Google Books fallback (especially strong for rich synopses & covers)
    if (!result.description || !result.imageUrl || !result.publisher) {
      const qParts: string[] = [];
      if (cleanIsbn.length === 10 || cleanIsbn.length === 13) {
        qParts.push(`isbn:${cleanIsbn}`);
      } else {
        if (title) qParts.push(`intitle:${title}`);
        if (author) qParts.push(`inauthor:${author}`);
      }
      if (qParts.length > 0) {
        const gbData = await this.fetchJson(
          `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
            qParts.join('+')
          )}&maxResults=1`
        );
        const info = gbData?.items?.[0]?.volumeInfo;
        if (info) {
          usedGoogleBooks = true;
          if (!result.title && info.title) result.title = info.title;
          if (!result.author && Array.isArray(info.authors) && info.authors[0]) {
            result.author = info.authors[0];
          }
          if (!result.publisher && info.publisher) result.publisher = info.publisher;
          if (!result.publicationYear) {
            result.publicationYear = parseYear(info.publishedDate);
          }
          if (!result.description && typeof info.description === 'string') {
            result.description = info.description.trim();
          }
          if (!result.imageUrl) {
            result.imageUrl = upgradeHttps(
              info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail
            );
          }
          if (!result.subjects && Array.isArray(info.categories)) {
            result.subjects = info.categories.slice(0, 5);
          }
        }
      }
    }

    if (usedOpenLibrary && usedGoogleBooks) {
      result.source = 'combined';
    } else if (usedOpenLibrary) {
      result.source = 'openlibrary';
    } else if (usedGoogleBooks) {
      result.source = 'google-books';
    }

    return result;
  }

  async enrichBookById(bookId: string, overwrite = false) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    const meta = await this.lookupMetadata({
      isbn: book.isbn,
      title: book.title,
      author: book.author,
    });

    const patch: Record<string, any> = {};
    const enrichedFields: string[] = [];

    if (meta.imageUrl && (overwrite || !book.imageUrl)) {
      patch.imageUrl = meta.imageUrl;
      enrichedFields.push('imageUrl');
    }
    if (meta.description && (overwrite || !book.description || book.description.trim().length < 20)) {
      patch.description = meta.description;
      enrichedFields.push('description');
    }
    if (meta.publisher && (overwrite || !book.publisher)) {
      patch.publisher = meta.publisher;
      enrichedFields.push('publisher');
    }
    if (meta.publicationYear && (overwrite || !book.publicationYear)) {
      patch.publicationYear = meta.publicationYear;
      enrichedFields.push('publicationYear');
    }

    if (enrichedFields.length === 0) {
      return { book, enrichedFields, source: meta.source };
    }

    const updated = await this.prisma.book.update({
      where: { id: bookId },
      data: patch,
    });

    return { book: updated, enrichedFields, source: meta.source };
  }

  async enrichMissingBatch(requestedLimit = 5) {
    const limit = Math.min(Math.max(1, requestedLimit), 10);
    const candidates = await this.prisma.book.findMany({
      where: {
        OR: [
          { imageUrl: null },
          { imageUrl: '' },
          { description: null },
          { description: '' },
          { publisher: null },
          { publicationYear: null },
        ],
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });

    const results: Array<{
      id: string;
      title: string;
      enrichedFields: string[];
      source: string;
    }> = [];
    let updated = 0;

    for (const candidate of candidates) {
      const outcome = await this.enrichBookById(candidate.id, false);
      if (outcome.enrichedFields.length > 0) updated += 1;
      results.push({
        id: candidate.id,
        title: candidate.title,
        enrichedFields: outcome.enrichedFields,
        source: outcome.source,
      });
    }

    return {
      processed: candidates.length,
      updated,
      results,
    };
  }

  async getMetadataCoverage() {
    const [totalBooks, withCover, withDescription, withPublisher, withPublicationYear, withCallNumber] =
      await Promise.all([
        this.prisma.book.count(),
        this.prisma.book.count({
          where: { AND: [{ imageUrl: { not: null } }, { NOT: { imageUrl: '' } }] },
        }),
        this.prisma.book.count({
          where: { AND: [{ description: { not: null } }, { NOT: { description: '' } }] },
        }),
        this.prisma.book.count({
          where: { AND: [{ publisher: { not: null } }, { NOT: { publisher: '' } }] },
        }),
        this.prisma.book.count({
          where: { publicationYear: { not: null } },
        }),
        this.prisma.book.count({
          where: { AND: [{ callNumber: { not: null } }, { NOT: { callNumber: '' } }] },
        }),
      ]);

    return {
      totalBooks,
      withCover,
      missingCover: Math.max(0, totalBooks - withCover),
      withDescription,
      withPublisher,
      withPublicationYear,
      withCallNumber,
    };
  }
}

export const enrichmentService = new EnrichmentService();
