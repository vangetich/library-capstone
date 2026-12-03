import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function cleanTitle(raw: string): string {
  return raw
    .split(/[:;(]/)[0]
    .replace(/\s+/g, ' ')
    .trim();
}

function primaryAuthor(raw: string): string {
  const cleaned = raw
    .replace(/,?\s+and\s+Others/i, '')
    .split(/,|\band\b/i)[0]
    .trim();
  if (/^(anonymous|various|editors|taschen|phaidon)/i.test(cleaned)) return '';
  return cleaned;
}

function titleMatches(candidate: string | undefined, expected: string): boolean {
  if (!candidate) return false;
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2);
  const expWords = norm(expected);
  if (expWords.length === 0) return true;
  const candSet = new Set(norm(candidate));
  const overlap = expWords.filter((w) => candSet.has(w)).length;
  return overlap >= Math.max(1, Math.ceil(expWords.length * 0.5));
}

async function searchOpenLibrary(params: URLSearchParams): Promise<string | null> {
  params.set('limit', '3');
  params.set('fields', 'title,cover_i');
  try {
    const res = await fetch(`https://openlibrary.org/search.json?${params.toString()}`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const data: any = await res.json();
    const docs: any[] = Array.isArray(data?.docs) ? data.docs : [];
    const hit = docs.find((d) => d?.cover_i);
    return hit ? `https://covers.openlibrary.org/b/id/${hit.cover_i}-L.jpg` : null;
  } catch {
    return null;
  }
}

async function searchItunes(term: string, expectedTitle: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(
        term.slice(0, 120)
      )}&media=ebook&limit=3`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const data: any = await res.json();
    const results: any[] = Array.isArray(data?.results) ? data.results : [];
    const hit = results.find(
      (r) => r?.artworkUrl100 && titleMatches(r.trackName, expectedTitle)
    );
    return hit ? String(hit.artworkUrl100).replace('100x100bb', '600x600bb') : null;
  } catch {
    return null;
  }
}

async function findRelaxedCover(rawTitle: string, rawAuthor: string): Promise<string | null> {
  const t = cleanTitle(rawTitle);
  const a = primaryAuthor(rawAuthor);

  // 1. Open Library structured (cleanTitle + primaryAuthor)
  const p1 = new URLSearchParams({ title: t });
  if (a) p1.set('author', a);
  const ol1 = await searchOpenLibrary(p1);
  if (ol1) return ol1;

  // 2. Open Library free-text q=
  const ol2 = await searchOpenLibrary(new URLSearchParams({ q: a ? `${t} ${a}` : t }));
  if (ol2) return ol2;

  // 3. iTunes (cleanTitle + primaryAuthor)
  const it1 = await searchItunes(a ? `${t} ${a}` : t, t);
  if (it1) return it1;

  // 4. iTunes title-only (verified by word overlap)
  if (a) {
    const it2 = await searchItunes(t, t);
    if (it2) return it2;
  }

  return null;
}

async function main() {
  const missing = await prisma.book.findMany({
    where: { OR: [{ imageUrl: null }, { imageUrl: '' }] },
    select: { id: true, title: true, author: true },
  });
  console.log(`Found ${missing.length} books missing cover thumbnails.`);

  let recovered = 0;
  const CONCURRENCY = 4;
  for (let i = 0; i < missing.length; i += CONCURRENCY) {
    const chunk = missing.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      chunk.map(async (b) => ({
        id: b.id,
        imageUrl: await findRelaxedCover(b.title, b.author),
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
      recovered += updates.length;
    }

    const processed = Math.min(i + CONCURRENCY, missing.length);
    if (processed % 40 === 0 || processed === missing.length) {
      console.log(`[${processed}/${missing.length}] recovered=${recovered}`);
    }
    await sleep(250);
  }

  console.log(`Done! Recovered ${recovered} cover thumbnails.`);
}

main()
  .catch((err) => {
    console.error('Backfill failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
