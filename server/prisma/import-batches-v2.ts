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

function loadV2Batches(batchesDir: string): CsvRow[] {
  const rows: CsvRow[] = [];
  const files = fs
    .readdirSync(batchesDir)
    .filter((f) => f.endsWith('.csv'))
    .sort();
  for (const file of files) {
    const content = fs.readFileSync(path.join(batchesDir, file), 'utf8').trim();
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

function mapEra(row: CsvRow): string {
  if (row.publicationYear !== null) {
    if (row.publicationYear < 500) return 'Ancient World';
    if (row.publicationYear < 1500) return 'Medieval';
    if (row.publicationYear < 1900) return '19th Century';
  }
  return '20th Century';
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchOpenLibraryCover(title: string, author: string): Promise<string | null> {
  const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(
    title
  )}&author=${encodeURIComponent(author)}&limit=1&fields=cover_i`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const data: any = await res.json();
    const coverId = data?.docs?.[0]?.cover_i;
    return coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : null;
  } catch {
    return null;
  }
}

async function fetchItunesCover(title: string, author: string): Promise<string | null> {
  const term = `${title} ${author}`.slice(0, 120);
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    term
  )}&media=ebook&limit=1`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data: any = await res.json();
    const art = data?.results?.[0]?.artworkUrl100;
    return art ? String(art).replace('100x100bb', '600x600bb') : null;
  } catch {
    return null;
  }
}

async function findCover(title: string, author: string): Promise<string | null> {
  const ol = await fetchOpenLibraryCover(title, author);
  if (ol) return ol;
  return fetchItunesCover(title, author);
}

async function main() {
  const batchesDir = path.resolve(__dirname, 'catalog_batches_v2');
  const rows = loadV2Batches(batchesDir);
  console.log(`Loaded ${rows.length} books from 12 v2 CSV batches.`);

  const existingBooks = await prisma.book.findMany({
    select: { id: true, isbn: true, title: true },
  });
  const usedIsbns = new Set(existingBooks.map((b) => b.isbn));
  const existingTitles = new Set(
    existingBooks.map((b) => b.title.toLowerCase().replace(/[^a-z0-9]/g, ''))
  );

  const toInsert = [];
  const insertedIsbns: string[] = [];

  for (const row of rows) {
    const normTitle = row.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (existingTitles.has(normTitle)) continue;
    existingTitles.add(normTitle);

    let isbn = `ATH2-${row.id.padStart(4, '0')}`;
    while (usedIsbns.has(isbn)) isbn = `${isbn}-X`;
    usedIsbns.add(isbn);
    insertedIsbns.push(isbn);

    toInsert.push({
      title: row.title,
      author: row.author,
      isbn,
      category: row.category,
      era: mapEra(row),
      region: row.region,
      literaryTradition: row.subGenre,
      publicationYear: row.publicationYear,
      format: row.formatType,
      description: `${row.category} — ${row.subGenre}.`,
      imageUrl: null,
      totalCopies: 3,
      availableCopies: 3,
    });
  }

  if (toInsert.length > 0) {
    const res = await prisma.book.createMany({ data: toInsert, skipDuplicates: true });
    console.log(`Phase 1 complete: bulk-inserted ${res.count} new books.`);
  } else {
    console.log('Phase 1 complete: all v2 books already present in DB.');
  }

  const needsThumb = await prisma.book.findMany({
    where: { isbn: { startsWith: 'ATH2-' }, imageUrl: null },
    select: { id: true, title: true, author: true },
  });
  console.log(`Phase 2: ${needsThumb.length} v2 books need cover thumbnails...`);

  let updatedThumbs = 0;
  const CONCURRENCY = 4;
  for (let i = 0; i < needsThumb.length; i += CONCURRENCY) {
    const chunk = needsThumb.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      chunk.map(async (b) => ({
        id: b.id,
        imageUrl: await findCover(b.title, b.author),
      }))
    );

    const updates = results.filter((r) => r.imageUrl);
    if (updates.length > 0) {
      await Promise.all(
        updates.map((u) =>
          prisma.book.update({
            where: { id: u.id },
            data: { imageUrl: u.imageUrl },
          })
        )
      );
      updatedThumbs += updates.length;
    }

    const processed = Math.min(i + CONCURRENCY, needsThumb.length);
    if (processed % 60 === 0 || processed === needsThumb.length) {
      console.log(`[${processed}/${needsThumb.length}] enriched thumbnails=${updatedThumbs}`);
    }
    await sleep(250);
  }

  console.log(`Done! Total v2 thumbnails added: ${updatedThumbs}`);
}

main()
  .catch((err) => {
    console.error('Import failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
