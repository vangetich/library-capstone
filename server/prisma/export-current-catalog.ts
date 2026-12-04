import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

function csvEscape(val: string | number | null | undefined): string {
  const s = val == null ? '' : String(val);
  return `"${s.replace(/"/g, '""')}"`;
}

async function main() {
  const books = await prisma.book.findMany({
    select: {
      id: true,
      isbn: true,
      title: true,
      author: true,
      category: true,
      era: true,
      region: true,
      literaryTradition: true,
      publicationYear: true,
      imageUrl: true,
    },
    orderBy: [{ category: 'asc' }, { title: 'asc' }],
  });

  const outDir = path.resolve(__dirname, 'data');
  fs.mkdirSync(outDir, { recursive: true });

  const csvPath = path.join(outDir, 'current-catalog-inventory.csv');
  const header = [
    'id',
    'isbn',
    'title',
    'author',
    'category',
    'era',
    'region',
    'literaryTradition',
    'publicationYear',
    'hasThumbnail',
  ].join(',');

  const lines = [
    header,
    ...books.map((b) =>
      [
        csvEscape(b.id),
        csvEscape(b.isbn),
        csvEscape(b.title),
        csvEscape(b.author),
        csvEscape(b.category),
        csvEscape(b.era),
        csvEscape(b.region),
        csvEscape(b.literaryTradition),
        csvEscape(b.publicationYear),
        csvEscape(Boolean(b.imageUrl && b.imageUrl.trim()) ? 'YES' : 'NO'),
      ].join(',')
    ),
  ];

  fs.writeFileSync(csvPath, lines.join('\n'), 'utf8');

  const byCategory: Record<string, number> = {};
  const byRegion: Record<string, number> = {};
  let withThumbnails = 0;

  for (const b of books) {
    byCategory[b.category] = (byCategory[b.category] || 0) + 1;
    const reg = b.region || 'Unspecified';
    byRegion[reg] = (byRegion[reg] || 0) + 1;
    if (b.imageUrl && b.imageUrl.trim()) withThumbnails += 1;
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    totalBooks: books.length,
    withThumbnails,
    missingThumbnails: books.length - withThumbnails,
    byCategory,
    byRegion,
  };

  const summaryPath = path.join(outDir, 'current-catalog-summary.json');
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2), 'utf8');

  console.log(`Exported ${books.length} current catalog books to ${csvPath}`);
  console.log(`With thumbnails: ${withThumbnails} / Missing: ${books.length - withThumbnails}`);
  console.log('Top categories:', Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 12));
  console.log('Regions:', Object.entries(byRegion).sort((a, b) => b[1] - a[1]).slice(0, 12));
}

main()
  .catch((err) => {
    console.error('Export failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
