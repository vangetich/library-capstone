import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

interface CsvRow {
  id: string;
  category: string;
  subGenre: string;
  title: string;
  author: string;
  publicationYear: number | null;
  region: string;
  formatType: string;
}

function parseCsvLine(line: string): string[] {
  const matches = line.match(/"([^"]*)"/g);
  return matches ? matches.map((m) => m.slice(1, -1)) : [];
}

function loadAllBatches(batchesDir: string): CsvRow[] {
  const rows: CsvRow[] = [];
  for (let i = 1; i <= 13; i++) {
    const file = path.join(batchesDir, `batch_${String(i).padStart(2, '0')}.csv`);
    const content = fs.readFileSync(file, 'utf8').trim();
    const lines = content.split(/\r?\n/);
    for (let j = 1; j < lines.length; j++) {
      const cols = parseCsvLine(lines[j]);
      if (cols.length !== 8) continue;
      const yr = Number.parseInt(cols[5], 10);
      rows.push({
        id: cols[0],
        category: cols[1],
        subGenre: cols[2],
        title: cols[3],
        author: cols[4],
        publicationYear: Number.isNaN(yr) ? null : yr,
        region: cols[6],
        formatType: cols[7],
      });
    }
  }
  return rows;
}

function mapAppCategory(row: CsvRow): string {
  if (row.subGenre.startsWith('8C') || row.subGenre.startsWith('8D')) return 'Philosophy';
  if (row.subGenre.startsWith('7A') || row.subGenre.startsWith('7B') || row.subGenre.startsWith('7C')) {
    return 'Science';
  }
  if (row.subGenre.startsWith('13A')) return 'Science Fiction';
  if (row.subGenre.startsWith('13B')) return 'Mystery & Thriller';
  const batchNum = Number.parseInt(row.subGenre.split(':')[0], 10);
  if (batchNum >= 1 && batchNum <= 7) return 'History';
  return 'Classics';
}

function mapEra(row: CsvRow): string {
  if (row.subGenre.startsWith('1') || row.subGenre.startsWith('8')) return 'Ancient World';
  if (row.subGenre.startsWith('2') || row.subGenre.startsWith('9')) return 'Medieval';
  if (row.publicationYear !== null) {
    if (row.publicationYear < 500) return 'Ancient World';
    if (row.publicationYear < 1500) return 'Medieval';
    if (row.publicationYear < 1900) return '19th Century';
  }
  return '20th Century';
}

interface GoogleMeta {
  imageUrl: string | null;
  isbn: string | null;
  description: string | null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchOpenLibraryMeta(title: string, author: string): Promise<GoogleMeta> {
  const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(
    title
  )}&author=${encodeURIComponent(author)}&limit=1&fields=cover_i,isbn`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return { imageUrl: null, isbn: null, description: null };
    const data: any = await res.json();
    const doc = data?.docs?.[0];
    if (!doc) return { imageUrl: null, isbn: null, description: null };
    const imageUrl = doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
      : null;
    const isbns: string[] = Array.isArray(doc.isbn) ? doc.isbn : [];
    const isbn13 = isbns.find((x) => x.length === 13);
    const isbn10 = isbns.find((x) => x.length === 10);
    return { imageUrl, isbn: isbn13 || isbn10 || null, description: null };
  } catch {
    return { imageUrl: null, isbn: null, description: null };
  }
}

async function fetchItunesMeta(title: string, author: string): Promise<GoogleMeta> {
  const term = `${title} ${author}`.slice(0, 120);
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    term
  )}&media=ebook&limit=1`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return { imageUrl: null, isbn: null, description: null };
    const data: any = await res.json();
    const item = data?.results?.[0];
    if (!item?.artworkUrl100) return { imageUrl: null, isbn: null, description: null };
    const imageUrl = String(item.artworkUrl100).replace('100x100bb', '600x600bb');
    return { imageUrl, isbn: null, description: null };
  } catch {
    return { imageUrl: null, isbn: null, description: null };
  }
}

async function fetchBookMeta(title: string, author: string): Promise<GoogleMeta> {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
  if (apiKey) {
    const q = `intitle:${title} inauthor:${author}`;
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
      q
    )}&maxResults=1&key=${encodeURIComponent(apiKey)}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const data: any = await res.json();
        const info = data?.items?.[0]?.volumeInfo;
        if (info) {
          let rawThumb: string | null =
            info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
          if (rawThumb && rawThumb.startsWith('http://')) {
            rawThumb = rawThumb.replace('http://', 'https://');
          }
          const ids: Array<{ type: string; identifier: string }> = info.industryIdentifiers || [];
          const isbn13 = ids.find((x) => x.type === 'ISBN_13')?.identifier;
          const isbn10 = ids.find((x) => x.type === 'ISBN_10')?.identifier;
          if (rawThumb) {
            return {
              imageUrl: rawThumb,
              isbn: isbn13 || isbn10 || null,
              description:
                typeof info.description === 'string' ? info.description.slice(0, 1200) : null,
            };
          }
        }
      }
    } catch {
      // Fall through
    }
  }
  const ol = await fetchOpenLibraryMeta(title, author);
  if (ol.imageUrl) return ol;
  return fetchItunesMeta(title, author);
}

async function main() {
  const batchesDir = path.resolve(__dirname, 'catalog_batches');
  const rows = loadAllBatches(batchesDir);
  console.log(`Loaded ${rows.length} books from 13 CSV batches.`);

  const existingBooks = await prisma.book.findMany({
    select: { id: true, isbn: true, title: true, imageUrl: true },
  });
  const usedIsbns = new Set(existingBooks.map((b) => b.isbn));
  const existingByTitle = new Map(
    existingBooks.map((b) => [b.title.toLowerCase().replace(/[^a-z0-9]/g, ''), b])
  );

  // Phase 1: Fast bulk insert of any missing CSV rows so all 1,300 books are immediately in DB
  const toInsert = [];
  for (const row of rows) {
    const normTitle = row.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (existingByTitle.has(normTitle)) continue;
    let isbn = `ATH-${row.id.padStart(4, '0')}`;
    while (usedIsbns.has(isbn)) isbn = `${isbn}-X`;
    usedIsbns.add(isbn);
    toInsert.push({
      title: row.title,
      author: row.author,
      isbn,
      category: mapAppCategory(row),
      era: mapEra(row),
      region: row.region,
      literaryTradition: row.subGenre.replace(/^[0-9]+[A-D]:\s*/, ''),
      publicationYear: row.publicationYear,
      format: row.formatType,
      description: `${row.category} (${row.subGenre.replace(/^[0-9]+[A-D]:\s*/, '')}).`,
      imageUrl: null,
      totalCopies: 3,
      availableCopies: 3,
    });
  }

  if (toInsert.length > 0) {
    const res = await prisma.book.createMany({ data: toInsert, skipDuplicates: true });
    console.log(`Phase 1 complete: bulk-inserted ${res.count} new books.`);
  } else {
    console.log('Phase 1 complete: all 1,300 books already present in DB.');
  }

  // Phase 2: Enrich missing thumbnails via Open Library (or Google Books if key is set)
  const needsThumb = await prisma.book.findMany({
    where: { imageUrl: null },
    select: { id: true, title: true, author: true },
  });
  console.log(`Phase 2: ${needsThumb.length} books need cover thumbnails...`);

  let updatedThumbs = 0;
  const CONCURRENCY = 4;
  for (let i = 0; i < needsThumb.length; i += CONCURRENCY) {
    const chunk = needsThumb.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      chunk.map(async (b) => ({
        id: b.id,
        meta: await fetchBookMeta(b.title, b.author),
      }))
    );

    const updates = results.filter((r) => r.meta.imageUrl);
    if (updates.length > 0) {
      await Promise.all(
        updates.map((u) =>
          prisma.book.update({
            where: { id: u.id },
            data: { imageUrl: u.meta.imageUrl },
          })
        )
      );
      updatedThumbs += updates.length;
    }

    const processed = Math.min(i + CONCURRENCY, needsThumb.length);
    if (processed % 40 === 0 || processed === needsThumb.length) {
      console.log(`[${processed}/${needsThumb.length}] enriched thumbnails=${updatedThumbs}`);
    }
    await sleep(250);
  }

  console.log(`Done! Total thumbnails added in this run: ${updatedThumbs}`);
}

main()
  .catch((err) => {
    console.error('Import failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
