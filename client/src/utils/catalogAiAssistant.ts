export interface BookEntryDraft {
  title: string;
  author: string;
  isbn: string;
  originalTitle: string;
  category: string;
  era: string;
  century: string;
  region: string;
  literaryTradition: string;
  callNumber: string;
  translator: string;
  publisher: string;
  publicationYear: string;
  format: string;
  bilingualFacingText: boolean;
  provenanceNote: string;
  foliosInput: string;
  imageUrl: string;
  description: string;
  totalCopies: number;
  justification: string;
}

export const GENRE_OPTIONS = [
  'Design',
  'Modern History',
  'Classics',
  'Philosophy',
  'Literature',
  'History',
  'Architecture',
  'Art & Aesthetics',
  'Science',
  'Technology',
  'Psychology',
  'Economics',
  'Poetry',
  'Politics',
  'Biography',
] as const;

export const ERA_OPTIONS = [
  'Ancient World',
  'Classical Antiquity',
  'Medieval',
  'Renaissance',
  'Early Modern',
  '19th Century',
  'Modern Era',
  'Contemporary',
] as const;

export const REGION_OPTIONS = [
  'Mediterranean & Greece',
  'Europe',
  'East Asia',
  'Middle East',
  'North America',
  'Latin America',
  'South Asia',
  'Africa',
] as const;

export const TRADITION_OPTIONS = [
  'Greek & Roman',
  'Modernist & Bauhaus',
  'Modern Historiography',
  'Continental Philosophy',
  'English & Commonwealth',
  'French & Romance',
  'Germanic',
  'East Asian Classics',
  'Scientific Inquiry',
] as const;

export const FORMAT_OPTIONS = [
  'Hardcover',
  'Paperback',
  'Monograph',
  'Folio',
  'Manuscript Facsimile',
  'Digital Edition',
] as const;

export function createEmptyBookEntryDraft(): BookEntryDraft {
  return {
    title: '',
    author: '',
    isbn: '',
    originalTitle: '',
    category: 'Design',
    era: 'Modern Era',
    century: '',
    region: 'Europe',
    literaryTradition: 'Modernist & Bauhaus',
    callNumber: '',
    translator: '',
    publisher: '',
    publicationYear: '',
    format: 'Hardcover',
    bilingualFacingText: false,
    provenanceNote: '',
    foliosInput: '',
    imageUrl: '',
    description: '',
    totalCopies: 1,
    justification: '',
  };
}

interface InferenceInput {
  prompt?: string;
  title?: string;
  author?: string;
  description?: string;
  publicationYear?: number | string | null;
  categories?: string[];
}

const GENRE_RULES: Array<{
  keywords: RegExp;
  category: string;
  era: string;
  tradition: string;
  callPrefix: string;
  folios: string[];
}> = [
  {
    keywords: /\b(design|typography|swiss|bauhaus|grid|ux|ui|graphic|industrial|product)\b/i,
    category: 'Design',
    era: 'Modern Era',
    tradition: 'Modernist & Bauhaus',
    callPrefix: 'NK',
    folios: ['Design Theory', 'Typography & Grid'],
  },
  {
    keywords: /\b(modern history|20th century|cold war|world war|postwar|contemporary history|revolution|19th century)\b/i,
    category: 'Modern History',
    era: 'Modern Era',
    tradition: 'Modern Historiography',
    callPrefix: 'D',
    folios: ['Modern History', 'Archival Chronicles'],
  },
  {
    keywords: /\b(architecture|urban|pavilion|building|brutalism|vitruvius)\b/i,
    category: 'Architecture',
    era: 'Modern Era',
    tradition: 'Modernist & Bauhaus',
    callPrefix: 'NA',
    folios: ['Spatial Studies', 'Architecture'],
  },
  {
    keywords: /\b(philosophy|ethics|metaphysics|epistemology|plato|aristotle|kant|stoic|dialectic)\b/i,
    category: 'Philosophy',
    era: 'Classical Antiquity',
    tradition: 'Greek & Roman',
    callPrefix: 'B',
    folios: ['Moral Philosophy', 'Primary Texts'],
  },
  {
    keywords: /\b(homer|iliad|odyssey|virgil|cicero|greek|roman|classical|antiquity|latin)\b/i,
    category: 'Classics',
    era: 'Ancient World',
    tradition: 'Greek & Roman',
    callPrefix: 'PA',
    folios: ['Classical Canon', 'Antiquity'],
  },
  {
    keywords: /\b(history|empire|civilization|medieval|renaissance|chronicle)\b/i,
    category: 'History',
    era: 'Early Modern',
    tradition: 'Modern Historiography',
    callPrefix: 'CB',
    folios: ['Historical Archive'],
  },
  {
    keywords: /\b(physics|mathematics|biology|astronomy|science|quantum|darwin|newton)\b/i,
    category: 'Science',
    era: 'Modern Era',
    tradition: 'Scientific Inquiry',
    callPrefix: 'Q',
    folios: ['Natural Philosophy', 'Scientific Inquiry'],
  },
  {
    keywords: /\b(computing|software|algorithm|systems|technology|ai|machine)\b/i,
    category: 'Technology',
    era: 'Contemporary',
    tradition: 'Scientific Inquiry',
    callPrefix: 'QA',
    folios: ['Computing & Systems'],
  },
  {
    keywords: /\b(poem|poetry|verse|blake|sonnet|lyric|elegy)\b/i,
    category: 'Poetry',
    era: '19th Century',
    tradition: 'English & Commonwealth',
    callPrefix: 'PR',
    folios: ['Poetics & Verse'],
  },
];

export function parseAssistantPrompt(prompt: string): {
  title?: string;
  author?: string;
  isbn?: string;
} {
  const clean = prompt.trim();
  if (!clean) return {};

  const isbnMatch = clean.replace(/[-\s]/g, '').match(/\b(97[89]\d{10}|\d{9}[\dX])\b/i);
  if (isbnMatch && clean.replace(/[-\s]/g, '').length <= 14) {
    return { isbn: isbnMatch[0] };
  }

  const byMatch = clean.match(/^(.+?)\s+by\s+(.+)$/i);
  if (byMatch) {
    return {
      title: byMatch[1].trim(),
      author: byMatch[2].trim(),
    };
  }

  return { title: clean };
}

export function inferCatalogFields(input: InferenceInput): Partial<BookEntryDraft> {
  const haystack = [
    input.prompt,
    input.title,
    input.author,
    input.description,
    ...(input.categories || []),
  ]
    .filter(Boolean)
    .join(' ');

  const matched = GENRE_RULES.find((rule) => rule.keywords.test(haystack));

  const yearNum =
    typeof input.publicationYear === 'number'
      ? input.publicationYear
      : typeof input.publicationYear === 'string' && input.publicationYear.trim()
        ? Number(input.publicationYear)
        : null;

  let inferredEra = matched?.era ?? 'Modern Era';
  let inferredCentury = '';
  if (yearNum && !Number.isNaN(yearNum)) {
    if (yearNum >= 2000) {
      inferredEra = 'Contemporary';
      inferredCentury = '21st c.';
    } else if (yearNum >= 1900) {
      inferredEra = 'Modern Era';
      inferredCentury = '20th c.';
    } else if (yearNum >= 1800) {
      inferredEra = '19th Century';
      inferredCentury = '19th c.';
    } else if (yearNum >= 1500) {
      inferredEra = 'Early Modern';
      inferredCentury = `${Math.floor(yearNum / 100) + 1}th c.`;
    }
  }

  const category = matched?.category ?? input.categories?.[0] ?? 'Classics';
  const callPrefix = matched?.callPrefix ?? 'Z';
  const authorCode = (input.author || 'ATH')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase() || 'ATH';
  const yearSuffix = yearNum && !Number.isNaN(yearNum) ? ` ${yearNum}` : '';

  return {
    category,
    era: inferredEra,
    century: inferredCentury || undefined,
    literaryTradition: matched?.tradition ?? 'Modernist & Bauhaus',
    callNumber: `${callPrefix}100.${authorCode}${yearSuffix}`,
    foliosInput: matched ? matched.folios.join(', ') : category,
  };
}
