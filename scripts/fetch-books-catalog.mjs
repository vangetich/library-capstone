import fs from 'node:fs';
import path from 'node:path';

const SUBJECTS = [
  { subject: 'ancient_greece', era: 'Ancient World', region: 'Mediterranean & Greece', literaryTradition: 'Classical Greek Tradition', category: 'Classical Antiquity' },
  { subject: 'ancient_rome', era: 'Ancient World', region: 'Mediterranean & Rome', literaryTradition: 'Roman Historiography & Letters', category: 'Classical Antiquity' },
  { subject: 'ancient_egypt', era: 'Ancient World', region: 'North Africa & Near East', literaryTradition: 'Ancient Near Eastern', category: 'Ancient History' },
  { subject: 'ancient_china', era: 'Ancient World', region: 'East Asia', literaryTradition: 'Classical Chinese Tradition', category: 'Ancient History' },
  { subject: 'ancient_india', era: 'Ancient World', region: 'South Asia', literaryTradition: 'Sanskrit & Classical Indian', category: 'Ancient History' },
  { subject: 'medieval_history', era: 'Medieval', region: 'Europe', literaryTradition: 'Medieval Chronicles & Romance', category: 'Medieval History' },
  { subject: 'islamic_history', era: 'Medieval', region: 'Middle East & North Africa', literaryTradition: 'Islamic Golden Age', category: 'World History' },
  { subject: 'byzantine_empire', era: 'Medieval', region: 'Eastern Mediterranean', literaryTradition: 'Byzantine & Orthodox', category: 'Medieval History' },
  { subject: 'renaissance', era: 'Renaissance & Early Modern', region: 'Western Europe', literaryTradition: 'Renaissance Humanism', category: 'Early Modern History' },
  { subject: 'shakespeare', era: 'Renaissance & Early Modern', region: 'Britain', literaryTradition: 'Elizabethan Drama', category: 'Classics' },
  { subject: 'enlightenment', era: 'Renaissance & Early Modern', region: 'Europe', literaryTradition: 'Enlightenment Philosophy', category: 'Philosophy & Ideas' },
  { subject: 'victorian_literature', era: '19th Century', region: 'Britain', literaryTradition: 'Victorian Realism', category: 'Classics' },
  { subject: 'russian_literature', era: '19th Century', region: 'Russia & Eastern Europe', literaryTradition: 'Russian Realism', category: 'Classics' },
  { subject: 'french_literature', era: '19th Century', region: 'France & Western Europe', literaryTradition: 'French Romanticism & Realism', category: 'Classics' },
  { subject: 'american_literature', era: '19th Century', region: 'North America', literaryTradition: 'American Renaissance', category: 'Classics' },
  { subject: 'american_history', era: '18th & 19th Century', region: 'North America', literaryTradition: 'American Historiography', category: 'History' },
  { subject: 'african_history', era: 'Modern & Postcolonial', region: 'Africa', literaryTradition: 'African Historiography', category: 'World History' },
  { subject: 'latin_american_literature', era: '20th Century', region: 'Latin America', literaryTradition: 'Latin American Literary Tradition', category: 'World Classics' },
  { subject: 'japanese_literature', era: 'Classical & Modern', region: 'East Asia', literaryTradition: 'Japanese Literary Tradition', category: 'World Classics' },
  { subject: 'world_war_ii', era: '20th Century', region: 'Global', literaryTradition: 'Modern World History', category: 'Modern History' },
  { subject: 'world_history', era: 'Global Cross-Era', region: 'Global', literaryTradition: 'Comparative World History', category: 'World History' },
  { subject: 'classics', era: 'Classical & Modern', region: 'Global', literaryTradition: 'World Classics', category: 'Classics' },
  { subject: 'philosophy', era: 'Classical & Modern', region: 'Global', literaryTradition: 'Philosophical Canon', category: 'Philosophy & Ideas' },
  { subject: 'european_history', era: 'Early Modern & Modern', region: 'Europe', literaryTradition: 'European Historiography', category: 'History' },
  { subject: 'british_history', era: 'Early Modern & Modern', region: 'Britain', literaryTradition: 'British Historiography', category: 'History' },
];

const TARGET_COUNT = 450;

function makeIsbn13(index) {
  // Deterministic valid-format synthetic ISBN-13 (978-9-XXXX-XXXX-X) for deduplicated roadmap works
  const body = String(978900000000 + index).slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  const full = `${body}${check}`;
  return `${full.slice(0, 3)}-${full.slice(3)}`;
}

async function fetchSubject(entry) {
  const url = `https://openlibrary.org/subjects/${entry.subject}.json?limit=45`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AthenaLib-Capstone/1.0 (educational library project)' },
  });
  if (!res.ok) {
    console.warn(`⚠️ Skipped ${entry.subject}: HTTP ${res.status}`);
    return [];
  }
  const data = await res.json();
  return Array.isArray(data.works) ? data.works : [];
}

async function main() {
  const seenTitles = new Set([
    'eloquent javascript (4th edition)',
    'javascript: the definitive guide',
    'designing data-intensive applications',
    'clean code: a handbook of agile software craftsmanship',
    'atomic habits',
    'the pragmatic programmer',
    'dune',
    'thinking, fast and slow',
  ]);
  const seenKeys = new Set();
  const collected = [];

  for (const entry of SUBJECTS) {
    if (collected.length >= TARGET_COUNT) break;
    let works = [];
    try {
      works = await fetchSubject(entry);
    } catch (err) {
      console.warn(`⚠️ Error fetching ${entry.subject}:`, err.message);
      continue;
    }

    let addedForSubject = 0;
    const perSubjectCap = 24;

    for (const w of works) {
      if (collected.length >= TARGET_COUNT || addedForSubject >= perSubjectCap) break;
      const title = typeof w.title === 'string' ? w.title.trim() : '';
      const author = w.authors?.[0]?.name?.trim();
      const coverId = w.cover_id;
      const key = w.key;

      if (!title || !author || !coverId || !key) continue;
      if (title.length > 140) continue;

      const normTitle = title.toLowerCase();
      if (seenTitles.has(normTitle) || seenKeys.has(key)) continue;

      seenTitles.add(normTitle);
      seenKeys.add(key);

      const idx = collected.length + 1;
      const totalCopies = 2 + (idx % 5);
      const availableCopies = idx % 18 === 0 ? 0 : Math.max(1, totalCopies - (idx % 2));
      const yearNote = w.first_publish_year ? ` (first published ${w.first_publish_year})` : '';

      collected.push({
        title,
        author,
        isbn: makeIsbn13(idx),
        category: entry.category,
        era: entry.era,
        region: entry.region,
        literaryTradition: entry.literaryTradition,
        description: `${title} by ${author}${yearNote}. Part of the ${entry.era} (${entry.region}) reading roadmap in the ${entry.literaryTradition}.`,
        imageUrl: `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`,
        totalCopies,
        availableCopies,
      });
      addedForSubject++;
    }
    console.log(`✓ ${entry.subject}: +${addedForSubject} (total ${collected.length})`);
  }

  const outPath = path.resolve('server/prisma/data/books-catalog.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(collected, null, 2), 'utf8');
  console.log(`\n✅ Saved ${collected.length} books with real cover thumbnails to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
