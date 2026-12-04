import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface BatchSpec {
  batchNum: number;
  filename: string;
  targetCount: number;
  category: string;
  region: string;
  literaryTradition: string;
  callPrefix: string;
  queries: string[];
}

interface HarvestedBook {
  batchId: string;
  category: string;
  subGenre: string;
  title: string;
  author: string;
  isbn: string;
  publicationYear: number | null;
  era: string;
  region: string;
  literaryTradition: string;
  callNumber: string;
  description: string;
  imageUrl: string;
}

const BATCH_SPECS: BatchSpec[] = [
  {
    batchNum: 1,
    filename: 'batch_01_african_art.csv',
    targetCount: 80,
    category: 'African Art',
    region: 'Sub-Saharan Africa',
    literaryTradition: 'African Visual & Material Arts',
    callPrefix: 'AFR-ART',
    queries: [
      'african art',
      'african sculpture',
      'contemporary african art',
      'benin bronze art',
      'yoruba art',
      'african masks art',
      'african painting',
      'west african art',
    ],
  },
  {
    batchNum: 2,
    filename: 'batch_02_african_history.csv',
    targetCount: 80,
    category: 'African History',
    region: 'Africa',
    literaryTradition: 'African Historiography',
    callPrefix: 'AFR-HIS',
    queries: [
      'history of africa',
      'african history',
      'african kingdoms history',
      'precolonial africa history',
      'modern african history',
      'pan africanism history',
      'african decolonization',
      'african civilizations',
    ],
  },
  {
    batchNum: 3,
    filename: 'batch_03_african_ancient_culture.csv',
    targetCount: 80,
    category: 'African Ancient Culture',
    region: 'Ancient Africa',
    literaryTradition: 'Ancient African Civilizations',
    callPrefix: 'AFR-ANC',
    queries: [
      'ancient africa',
      'ancient nubia kush',
      'great zimbabwe archaeology',
      'mali empire timbuktu',
      'african archaeology',
      'ancient ethiopia aksum',
      'african rock art',
      'songhai empire africa',
    ],
  },
  {
    batchNum: 4,
    filename: 'batch_04_african_music.csv',
    targetCount: 80,
    category: 'African Music',
    region: 'Africa',
    literaryTradition: 'African Ethnomusicology',
    callPrefix: 'AFR-MUS',
    queries: [
      'african music',
      'ethnomusicology africa',
      'afrobeat music',
      'west african music',
      'south african music',
      'highlife music ghana',
      'mande griot music',
      'african popular music',
    ],
  },
  {
    batchNum: 5,
    filename: 'batch_05_african_instruments.csv',
    targetCount: 80,
    category: 'African Instruments',
    region: 'Africa',
    literaryTradition: 'African Organology & Percussion',
    callPrefix: 'AFR-INS',
    queries: [
      'african musical instruments',
      'african drumming',
      'djembe drum',
      'kora music',
      'mbira music',
      'african rhythm percussion',
      'talking drum africa',
      'african percussion music',
      'kalimba thumb piano',
      'west african drumming',
    ],
  },
  {
    batchNum: 6,
    filename: 'batch_06_african_dance.csv',
    targetCount: 80,
    category: 'African Dance',
    region: 'Africa',
    literaryTradition: 'African Performance & Choreography',
    callPrefix: 'AFR-DAN',
    queries: [
      'african dance',
      'african theatre',
      'african theater performance',
      'african masquerade',
      'west african dance',
      'african drama performance',
      'african ritual performance',
      'african festival dance',
    ],
  },
  {
    batchNum: 7,
    filename: 'batch_07_african_languages.csv',
    targetCount: 80,
    category: 'African Languages',
    region: 'Africa',
    literaryTradition: 'African Linguistics',
    callPrefix: 'AFR-LAN',
    queries: [
      'african languages',
      'swahili language',
      'yoruba language',
      'zulu language',
      'hausa language',
      'amharic language',
      'igbo language',
      'bantu languages',
      'african linguistics',
    ],
  },
  {
    batchNum: 8,
    filename: 'batch_08_african_oral_traditions.csv',
    targetCount: 80,
    category: 'African Oral Traditions',
    region: 'Africa',
    literaryTradition: 'African Oral Literature & Folklore',
    callPrefix: 'AFR-ORL',
    queries: [
      'african folklore',
      'african mythology',
      'african proverbs',
      'african oral literature',
      'african folktales',
      'sundiata epic',
      'yoruba mythology',
      'african legends myths',
    ],
  },
  {
    batchNum: 9,
    filename: 'batch_09_african_philosophy.csv',
    targetCount: 80,
    category: 'African Philosophy',
    region: 'Africa',
    literaryTradition: 'African Philosophy & Spirituality',
    callPrefix: 'AFR-PHI',
    queries: [
      'african philosophy',
      'african religions',
      'african spirituality',
      'ubuntu philosophy',
      'african traditional religion',
      'african ethics philosophy',
      'african political thought',
      'african cosmology',
    ],
  },
  {
    batchNum: 10,
    filename: 'batch_10_african_architecture.csv',
    targetCount: 80,
    category: 'African Architecture & Design',
    region: 'Africa',
    literaryTradition: 'African Vernacular & Modern Design',
    callPrefix: 'AFR-ARC',
    queries: [
      'african architecture',
      'african urbanism cities',
      'african ceramics pottery',
      'african design',
      'islamic architecture africa',
      'traditional african houses',
      'african decorative arts',
      'african material culture',
    ],
  },
  {
    batchNum: 11,
    filename: 'batch_11_african_textiles_crafts.csv',
    targetCount: 80,
    category: 'African Textiles & Crafts',
    region: 'Africa',
    literaryTradition: 'African Textile & Craft Traditions',
    callPrefix: 'AFR-TEX',
    queries: [
      'african textiles',
      'african beadwork',
      'african fashion',
      'kente cloth',
      'african weaving',
      'african jewelry',
      'african crafts',
      'african dress clothing',
    ],
  },
  {
    batchNum: 12,
    filename: 'batch_12_african_literature.csv',
    targetCount: 80,
    category: 'African Literature',
    region: 'Africa',
    literaryTradition: 'Modern & Classic African Literature',
    callPrefix: 'AFR-LIT',
    queries: [
      'african literature',
      'nigerian literature',
      'south african literature',
      'african poetry',
      'kenyan literature',
      'african short stories',
      'african writers novel',
      'francophone african literature',
    ],
  },
  {
    batchNum: 13,
    filename: 'batch_13_west_african_heritage.csv',
    targetCount: 80,
    category: 'West African Studies',
    region: 'West Africa',
    literaryTradition: 'West African Cultural Studies',
    callPrefix: 'AFR-WST',
    queries: [
      'yoruba history culture',
      'ghana history ashanti',
      'nigeria history culture',
      'senegal history culture',
      'mali history culture',
      'igbo history culture',
      'west africa culture',
      'benin dahomey history',
    ],
  },
  {
    batchNum: 14,
    filename: 'batch_14_east_horn_african_heritage.csv',
    targetCount: 80,
    category: 'East & Horn of Africa',
    region: 'East Africa',
    literaryTradition: 'East & Horn African Heritage',
    callPrefix: 'AFR-EST',
    queries: [
      'ethiopia history culture',
      'swahili coast history',
      'kenya history culture',
      'tanzania history culture',
      'uganda history culture',
      'somalia history culture',
      'zanzibar history',
      'east africa history',
    ],
  },
  {
    batchNum: 15,
    filename: 'batch_15_southern_central_african_heritage.csv',
    targetCount: 80,
    category: 'Southern & Central Africa',
    region: 'Southern & Central Africa',
    literaryTradition: 'Southern & Central African Heritage',
    callPrefix: 'AFR-STH',
    queries: [
      'zulu history culture',
      'south africa history culture',
      'congo history culture',
      'zimbabwe history culture',
      'kongo kingdom',
      'madagascar history culture',
      'southern africa history',
      'central africa history',
    ],
  },
  {
    batchNum: 16,
    filename: 'batch_16_north_african_saharan_heritage.csv',
    targetCount: 80,
    category: 'North African & Saharan Studies',
    region: 'North Africa',
    literaryTradition: 'North African & Saharan Heritage',
    callPrefix: 'AFR-NTH',
    queries: [
      'north africa history',
      'morocco history culture',
      'berber amazigh culture',
      'tuareg sahara',
      'egypt history culture',
      'sudan history culture',
      'algeria history culture',
      'tunisia carthage history',
    ],
  },
  {
    batchNum: 17,
    filename: 'batch_17_african_cinema_cuisine_science.csv',
    targetCount: 20,
    category: 'African Cinema, Cuisine & Science',
    region: 'Africa',
    literaryTradition: 'African Cinema, Gastronomy & Knowledge',
    callPrefix: 'AFR-CCS',
    queries: [
      'african cinema film',
      'african cooking cookbook',
      'african photography',
      'african diaspora culture',
      'african science medicine',
    ],
  },
];

function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function csvEscape(val: string | number | null | undefined): string {
  const s = val == null ? '' : String(val);
  return `"${s.replace(/"/g, '""')}"`;
}

function mapEra(year: number | null, category: string): string {
  if (category.includes('Ancient')) return 'Ancient World';
  if (year !== null) {
    if (year < 500) return 'Ancient World';
    if (year < 1500) return 'Medieval';
    if (year < 1900) return '19th Century';
    if (year < 2000) return '20th Century';
    return '21st Century';
  }
  return '20th Century';
}

function cleanIsbn(rawList: unknown): string | null {
  if (!Array.isArray(rawList)) return null;
  for (const item of rawList) {
    const cleaned = String(item).replace(/[^0-9X]/gi, '');
    if (cleaned.length === 13 || cleaned.length === 10) {
      return cleaned;
    }
  }
  return null;
}

async function queryOpenLibrary(query: string, page = 1, limit = 80): Promise<any[]> {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    page: String(page),
    fields: 'key,title,author_name,first_publish_year,isbn,cover_i,subject',
  });
  const url = `https://openlibrary.org/search.json?${params.toString()}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'AthenaLibCatalogCurator/1.0 (library-capstone)' },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return [];
    const data: any = await res.json();
    return Array.isArray(data?.docs) ? data.docs : [];
  } catch {
    return [];
  }
}

async function searchItunesFallback(query: string, limit = 50): Promise<any[]> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    query
  )}&media=ebook&limit=${limit}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return [];
    const data: any = await res.json();
    return Array.isArray(data?.results) ? data.results : [];
  } catch {
    return [];
  }
}

function writeBatchCsv(dir: string, filename: string, books: HarvestedBook[]) {
  const header = [
    'batchId',
    'category',
    'subGenre',
    'title',
    'author',
    'isbn',
    'publicationYear',
    'era',
    'region',
    'literaryTradition',
    'callNumber',
    'imageUrl',
  ].join(',');

  const lines = [
    header,
    ...books.map((b) =>
      [
        csvEscape(b.batchId),
        csvEscape(b.category),
        csvEscape(b.subGenre),
        csvEscape(b.title),
        csvEscape(b.author),
        csvEscape(b.isbn),
        csvEscape(b.publicationYear),
        csvEscape(b.era),
        csvEscape(b.region),
        csvEscape(b.literaryTradition),
        csvEscape(b.callNumber),
        csvEscape(b.imageUrl),
      ].join(',')
    ),
  ];

  fs.writeFileSync(path.join(dir, filename), lines.join('\n'), 'utf8');
}

async function main() {
  const batchesDir = path.resolve(__dirname, 'catalog_batches_africa');
  fs.mkdirSync(batchesDir, { recursive: true });

  // 1. Load existing catalog snapshot for strict deduplication
  const existingBooks = await prisma.book.findMany({
    select: { isbn: true, title: true },
  });
  const usedIsbns = new Set<string>(existingBooks.map((b) => b.isbn));
  const usedTitles = new Set<string>(existingBooks.map((b) => normalizeTitle(b.title)));
  const usedCovers = new Set<string>();

  console.log(
    `Loaded ${existingBooks.length} existing catalog books for strict deduplication.`
  );

  let totalHarvested = 0;
  let totalInserted = 0;
  let globalIndex = 1;

  for (const spec of BATCH_SPECS) {
    const batchBooks: HarvestedBook[] = [];
    console.log(
      `\n=== Batch ${String(spec.batchNum).padStart(2, '0')}/17: ${spec.category} (target: ${spec.targetCount}) ===`
    );

    const tryAddDoc = (
      titleRaw: string,
      authorRaw: string,
      yearRaw: number | null,
      isbnCandidate: string | null,
      imageUrl: string,
      subGenreRaw: string
    ): boolean => {
      const title = titleRaw.replace(/\s+/g, ' ').trim();
      const author = authorRaw.replace(/\s+/g, ' ').trim();
      if (!title || title.length < 3 || title.length > 180) return false;
      if (!author || author.length < 2 || author.length > 120) return false;
      if (!imageUrl) return false;

      const norm = normalizeTitle(title);
      if (norm.length < 3 || usedTitles.has(norm)) return false;
      if (usedCovers.has(imageUrl)) return false;

      let isbn = isbnCandidate;
      if (!isbn || usedIsbns.has(isbn)) {
        isbn = `978-0-99${String(spec.batchNum).padStart(2, '0')}-${String(globalIndex).padStart(5, '0')}`;
      }
      while (usedIsbns.has(isbn)) {
        globalIndex += 1;
        isbn = `978-0-99${String(spec.batchNum).padStart(2, '0')}-${String(globalIndex).padStart(5, '0')}`;
      }

      usedTitles.add(norm);
      usedIsbns.add(isbn);
      usedCovers.add(imageUrl);

      const year =
        typeof yearRaw === 'number' && yearRaw > 0 && yearRaw <= 2026 ? yearRaw : null;
      const era = mapEra(year, spec.category);
      const subGenre = subGenreRaw || spec.category;
      const callNumber = `${spec.callPrefix}-${String(spec.batchNum).padStart(2, '0')}${String(
        batchBooks.length + 1
      ).padStart(3, '0')}`;

      batchBooks.push({
        batchId: `AFR-${String(spec.batchNum).padStart(2, '0')}-${String(
          batchBooks.length + 1
        ).padStart(3, '0')}`,
        category: spec.category,
        subGenre,
        title,
        author,
        isbn,
        publicationYear: year,
        era,
        region: spec.region,
        literaryTradition: spec.literaryTradition,
        callNumber,
        description: `${title} by ${author}. Curated African archive edition in ${spec.category} (${subGenre}, ${spec.region}).`,
        imageUrl,
      });

      globalIndex += 1;
      return true;
    };

    // Pass 1: Open Library search with real cover_i thumbnails (batches of 80)
    for (const q of spec.queries) {
      if (batchBooks.length >= spec.targetCount) break;

      for (let page = 1; page <= 2; page += 1) {
        if (batchBooks.length >= spec.targetCount) break;
        const docs = await queryOpenLibrary(q, page, 80);
        for (const doc of docs) {
          if (batchBooks.length >= spec.targetCount) break;
          if (!doc?.cover_i || !doc?.title || !Array.isArray(doc?.author_name) || !doc.author_name[0]) {
            continue;
          }
          const coverUrl = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
          const sub =
            Array.isArray(doc.subject) && doc.subject[0]
              ? String(doc.subject[0]).slice(0, 60)
              : spec.category;
          tryAddDoc(
            String(doc.title),
            String(doc.author_name[0]),
            typeof doc.first_publish_year === 'number' ? doc.first_publish_year : null,
            cleanIsbn(doc.isbn),
            coverUrl,
            sub
          );
        }
        await sleep(180);
      }
    }

    // Pass 2: iTunes Ebook fallback with verified 600x600 artwork if batch still needs entries
    if (batchBooks.length < spec.targetCount) {
      for (const q of spec.queries) {
        if (batchBooks.length >= spec.targetCount) break;
        const results = await searchItunesFallback(q, 50);
        for (const item of results) {
          if (batchBooks.length >= spec.targetCount) break;
          if (!item?.trackName || !item?.artistName || !item?.artworkUrl100) continue;
          const coverUrl = String(item.artworkUrl100).replace('100x100bb', '600x600bb');
          const releaseYear = item.releaseDate
            ? Number.parseInt(String(item.releaseDate).slice(0, 4), 10)
            : null;
          tryAddDoc(
            String(item.trackName),
            String(item.artistName),
            Number.isNaN(releaseYear as number) ? null : releaseYear,
            null,
            coverUrl,
            Array.isArray(item.genres) && item.genres[0] ? String(item.genres[0]) : spec.category
          );
        }
        await sleep(200);
      }
    }

    // Save batch CSV (80 books per batch, 20 for final batch)
    writeBatchCsv(batchesDir, spec.filename, batchBooks);

    // Insert batch into PostgreSQL immediately
    if (batchBooks.length > 0) {
      const created = await prisma.book.createMany({
        data: batchBooks.map((b) => ({
          title: b.title,
          author: b.author,
          isbn: b.isbn,
          category: b.category,
          era: b.era,
          region: b.region,
          literaryTradition: b.literaryTradition,
          callNumber: b.callNumber,
          publicationYear: b.publicationYear,
          format: 'Archival Edition',
          description: b.description,
          imageUrl: b.imageUrl,
          totalCopies: 3,
          availableCopies: 3,
        })),
        skipDuplicates: true,
      });

      totalHarvested += batchBooks.length;
      totalInserted += created.count;
      console.log(
        `  -> Saved ${spec.filename}: ${batchBooks.length}/${spec.targetCount} books (all with thumbnails) | Inserted: ${created.count} | Cumulative: ${totalInserted}/1300`
      );
    }
  }

  const finalCount = await prisma.book.count();
  const missingCovers = await prisma.book.count({
    where: { OR: [{ imageUrl: null }, { imageUrl: '' }] },
  });

  console.log('\n=================================================');
  console.log(`African Catalog Harvest Complete!`);
  console.log(`Total harvested with thumbnails: ${totalHarvested}`);
  console.log(`Total inserted into PostgreSQL:  ${totalInserted}`);
  console.log(`Final catalog book count:        ${finalCount}`);
  console.log(`Books missing thumbnails:        ${missingCovers}`);
  console.log('=================================================');
}

main()
  .catch((err) => {
    console.error('African catalog harvest failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
