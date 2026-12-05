import { Prisma, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';
import { RecommendationService, recommendationService } from './recommendation.service';

export type AssistantIntent = 'STUDY_PATH' | 'PERSONALIZED' | 'SEARCH' | 'FOLIO_COMPANION';

export interface AssistantBookHit {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  era: string | null;
  callNumber?: string | null;
  imageUrl: string | null;
  availableCopies: number;
  totalCopies: number;
  averageRating: number;
  reviewCount: number;
  matchReason: string;
}

export interface StudyPathStep {
  step: number;
  stage: string;
  focus: string;
  recommendedTitles: string[];
}

export interface ScopedMarginaliaHit {
  id: string;
  bookId: string;
  bookTitle: string;
  citation: string;
  note: string;
}

export interface SyllabusWeekItem {
  week: number;
  moduleTitle: string;
  priority: 'REQUIRED' | 'SUPPLEMENTAL';
  seminarNote: string;
  book: AssistantBookHit;
}

export interface GeneratedSyllabus {
  topic: string;
  courseCode: string | null;
  suggestedFolioName: string;
  summary: string;
  weeks: SyllabusWeekItem[];
  totalCatalogMatches: number;
}

export interface SideDoorEditionBridge {
  bridgeType: 'SIDE_DOOR_EDITION';
  frictionType: string;
  lensLabel: string;
  book: {
    id: string;
    title: string;
    author: string;
    category: string;
    callNumber: string | null;
    format: string | null;
    era: string | null;
    region: string | null;
    bilingualFacingText: boolean;
    availableCopies: number;
    totalCopies: number;
  };
  entryTip: string;
  cadenceNote: string;
}

export interface AssistantResponse {
  intent: AssistantIntent;
  reply: string;
  detectedTopics: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced' | null;
  availableOnly: boolean;
  books: AssistantBookHit[];
  studyPlan: StudyPathStep[];
  suggestedFollowUps: string[];
  scopedFolio?: {
    id: string;
    name: string;
    bookCount: number;
  };
  marginaliaMatches?: ScopedMarginaliaHit[];
  sideDoorEdition?: SideDoorEditionBridge | null;
}

/**
 * Pure detector for Bridge #3 (Concept-Friction Signal).
 * Triggers only when a member asks a clarifying, conceptual-distinction,
 * or "stuck/confused/simplify" question in Librarian AI.
 */
export function detectConceptFriction(query: string): {
  triggered: boolean;
  frictionType: string | null;
} {
  const q = query.trim().toLowerCase();
  if (!q) return { triggered: false, frictionType: null };

  if (
    /\b(confus\w*|stuck|struggl\w*|lost|hard to follow|don't understand|dont understand|unclear|dense)\b/.test(
      q
    )
  ) {
    return { triggered: true, frictionType: 'Comprehension Friction' };
  }
  if (
    /\b(explain\w*|clarif\w*|simplif\w*|break down|plain english|what does .* mean|what is|meaning of)\b/.test(
      q
    )
  ) {
    return { triggered: true, frictionType: 'Concept Clarification' };
  }
  if (/\b(difference between|compare|contrast|versus|vs\.?|background on|context for|why does)\b/.test(q)) {
    return { triggered: true, frictionType: 'Contextual Distinction' };
  }
  return { triggered: false, frictionType: null };
}

export interface SideDoorCandidateBook {
  id: string;
  title: string;
  author: string;
  category: string;
  callNumber: string | null;
  format: string | null;
  era: string | null;
  region: string | null;
  translator?: string | null;
  bilingualFacingText: boolean;
  availableCopies: number;
  totalCopies: number;
}

/**
 * Pure selector for Bridge #3 (The Side-Door Edition).
 * Picks 1 contrasting-format or alternative-lens archival anchor so the reader
 * enters the concept from a clearer side door instead of repeating the same page.
 */
export function selectSideDoorEdition(
  candidates: SideDoorCandidateBook[],
  sourceBook: Partial<SideDoorCandidateBook> | null,
  frictionType: string
): SideDoorEditionBridge | null {
  const filtered = candidates.filter((c) => !sourceBook?.id || c.id !== sourceBook.id);
  if (filtered.length === 0) return null;

  const visualOrPrimerRegex =
    /\b(visual|illustrated|atlas|handbook|companion|guide|intro|introduction|primer|oral|chronicle|essays|reader|dialogue|anthology)\b/i;

  const ranked = filtered
    .map((book) => {
      let score = 0;
      let lensLabel = 'Alternative Archival Lens';

      if (book.bilingualFacingText && !sourceBook?.bilingualFacingText) {
        score += 18;
        lensLabel = 'Bilingual Facing-Text Edition';
      } else if (visualOrPrimerRegex.test(`${book.title} ${book.format || ''}`)) {
        score += 16;
        lensLabel = 'Accessible Companion / Visual Anchor';
      } else if (sourceBook?.format && book.format && book.format !== sourceBook.format) {
        score += 12;
        lensLabel = `Contrasting Format (${book.format})`;
      } else if (sourceBook?.era && book.era && book.era !== sourceBook.era) {
        score += 10;
        lensLabel = `Contrasting Era Lens (${book.era})`;
      } else if (sourceBook?.translator && book.translator && book.translator !== sourceBook.translator) {
        score += 10;
        lensLabel = `Alternative Translation (${book.translator})`;
      }

      if (sourceBook?.category && book.category === sourceBook.category) score += 8;
      if (sourceBook?.region && book.region === sourceBook.region) score += 4;
      if (book.availableCopies > 0) score += 4;

      return { book, score, lensLabel };
    })
    .sort((a, b) => b.score - a.score);

  const winner = ranked[0];
  if (!winner) return null;

  const entryTip = sourceBook?.title
    ? `Approach this concept from a side door: pair "${winner.book.title}" (${winner.lensLabel}) alongside "${sourceBook.title}" for a fresher framing.`
    : `Enter this concept through "${winner.book.title}" (${winner.lensLabel}) for a contrasting primary-source perspective.`;

  return {
    bridgeType: 'SIDE_DOOR_EDITION',
    frictionType,
    lensLabel: winner.lensLabel,
    book: {
      id: winner.book.id,
      title: winner.book.title,
      author: winner.book.author,
      category: winner.book.category,
      callNumber: winner.book.callNumber,
      format: winner.book.format,
      era: winner.book.era,
      region: winner.book.region,
      bilingualFacingText: winner.book.bilingualFacingText,
      availableCopies: winner.book.availableCopies,
      totalCopies: winner.book.totalCopies,
    },
    entryTip,
    cadenceNote:
      'Contextual Inline Footnote · Shown only for clarifying questions; vanishes when drawer closes.',
  };
}

const STOP_WORDS = new Set([
  'i',
  'me',
  'my',
  'want',
  'to',
  'find',
  'books',
  'book',
  'on',
  'about',
  'for',
  'a',
  'an',
  'the',
  'in',
  'of',
  'and',
  'or',
  'with',
  'please',
  'show',
  'give',
  'recommend',
  'recommended',
  'suggestions',
  'suggest',
  'become',
  'learn',
  'study',
  'guide',
  'path',
  'good',
  'best',
  'top',
  'reading',
  'read',
  'beginner',
  'intro',
  'introduction',
  'intermediate',
  'advanced',
  'available',
  'now',
  'currently',
  'right',
  'need',
  'help',
  'looking',
  'developer',
  'engineer',
  'how',
  'can',
  'what',
  'are',
  'some',
  'should',
  'next',
  'something',
  'else',
  'tell',
]);

const STUDY_TRACKS: Array<{
  triggers: string[];
  label: string;
  searchKeywords: string[];
  steps: StudyPathStep[];
}> = [
  {
    triggers: ['backend', 'server', 'api', 'distributed', 'microservices', 'database'],
    label: 'Backend & Distributed Systems Engineering',
    searchKeywords: ['pragmatic', 'clean', 'architecture', 'design', 'database', 'node', 'system', 'network'],
    steps: [
      {
        step: 1,
        stage: 'Foundations & Clean Craft',
        focus: 'Modular code structure, testing discipline, and maintainable API boundaries.',
        recommendedTitles: ['Clean Code', 'The Pragmatic Programmer', 'Eloquent JavaScript'],
      },
      {
        step: 2,
        stage: 'Architecture & Data Modeling',
        focus: 'Relational schemas, domain-driven boundaries, and resilient service design.',
        recommendedTitles: ['Clean Architecture', 'Designing Data-Intensive Applications', 'Refactoring'],
      },
      {
        step: 3,
        stage: 'Networking, Concurrency & Scale',
        focus: 'TCP/HTTP protocols, caching, queues, and production observability.',
        recommendedTitles: ['Computer Networking', 'Operating Systems', 'System Design'],
      },
    ],
  },
  {
    triggers: ['frontend', 'react', 'typescript', 'ui', 'web development', 'javascript'],
    label: 'Modern Frontend & JavaScript Craft',
    searchKeywords: ['javascript', 'eloquent', 'react', 'typescript', 'design', 'web', 'clean'],
    steps: [
      {
        step: 1,
        stage: 'Core JavaScript Mechanics',
        focus: 'Closures, asynchronous flows, prototypes, and DOM fundamentals.',
        recommendedTitles: ['Eloquent JavaScript', "You Don't Know JS", 'JavaScript'],
      },
      {
        step: 2,
        stage: 'Refactoring & UI Architecture',
        focus: 'Component composition, state isolation, and readable codebases.',
        recommendedTitles: ['Refactoring', 'Clean Code', 'Design Patterns'],
      },
    ],
  },
  {
    triggers: ['stoic', 'stoicism', 'aurelius', 'seneca', 'epictetus', 'ethics'],
    label: 'Classical Stoic Philosophy Track',
    searchKeywords: ['meditations', 'aurelius', 'seneca', 'epictetus', 'stoic', 'philosophy'],
    steps: [
      {
        step: 1,
        stage: 'Practical Enchiridion & Discipline',
        focus: 'Dichotomy of control, civic duty, and daily self-examination.',
        recommendedTitles: ['Meditations', 'Enchiridion', 'Letters from a Stoic'],
      },
      {
        step: 2,
        stage: 'Socratic & Aristotelian Roots',
        focus: 'Virtue ethics and classical Greek precursors to Roman Stoicism.',
        recommendedTitles: ['Nicomachean Ethics', 'The Republic', 'Apology'],
      },
    ],
  },
  {
    triggers: ['classical', 'greek', 'hellenic', 'plato', 'aristotle', 'homer', 'roman'],
    label: 'Classical Antiquity & Humanities Canon',
    searchKeywords: ['homer', 'iliad', 'odyssey', 'plato', 'republic', 'aristotle', 'virgil', 'thucydides'],
    steps: [
      {
        step: 1,
        stage: 'Archaic Epic Foundations',
        focus: 'Homeric oral tradition and foundational heroic narrative.',
        recommendedTitles: ['The Iliad', 'The Odyssey', 'The Aeneid'],
      },
      {
        step: 2,
        stage: 'Athenian Philosophy & Historiography',
        focus: 'Socratic dialectic, constitutional theory, and empirical history.',
        recommendedTitles: ['The Republic', 'Nicomachean Ethics', 'History of the Peloponnesian War'],
      },
    ],
  },
  {
    triggers: ['african music', 'kora', 'djembe', 'mbira', 'afrobeat', 'griot', 'drumming'],
    label: 'African Music, Instruments & Oral Performance',
    searchKeywords: ['african', 'music', 'drum', 'kora', 'mbira', 'rhythm', 'griot', 'dance', 'instruments'],
    steps: [
      {
        step: 1,
        stage: 'Rhythmic & Cultural Foundations',
        focus: 'Polyrhythm, communal performance, and regional sonic aesthetics across Africa.',
        recommendedTitles: ['African Music', 'West African Rhythms', 'Ethnomusicology'],
      },
      {
        step: 2,
        stage: 'Organology & Traditional Instruments',
        focus: 'String, percussion, and lamellophone traditions including kora, djembe, talking drum, and mbira.',
        recommendedTitles: ['African Musical Instruments', 'Djembe & Percussion', 'Kora Traditions'],
      },
      {
        step: 3,
        stage: 'Oral Epics, Dance & Modern Afrobeat',
        focus: 'Griot storytelling, masquerade choreography, and 20th-century Highlife and Afrobeat.',
        recommendedTitles: ['African Oral Literature', 'African Dance', 'Afrobeat & Highlife'],
      },
    ],
  },
  {
    triggers: ['african art', 'african history', 'ancient africa', 'nubia', 'timbuktu', 'benin bronze', 'african language'],
    label: 'African Art, Ancient Civilizations & Heritage',
    searchKeywords: ['african', 'art', 'history', 'ancient', 'sculpture', 'textiles', 'kingdoms', 'languages'],
    steps: [
      {
        step: 1,
        stage: 'Ancient Civilizations & Archaeology',
        focus: 'Nubia/Kush, Aksum, Great Zimbabwe, Mali, Songhai, and Saharan trade archives.',
        recommendedTitles: ['Ancient Africa', 'History of Africa', 'Timbuktu & Mali'],
      },
      {
        step: 2,
        stage: 'Visual Arts, Architecture & Textiles',
        focus: 'Benin bronzes, Nok terracottas, Kente weaving, beadwork, and vernacular design.',
        recommendedTitles: ['African Art', 'African Textiles', 'African Architecture'],
      },
      {
        step: 3,
        stage: 'Languages, Philosophy & Literature',
        focus: 'Swahili, Yoruba, Zulu, Amharic linguistics, Ubuntu philosophy, and modern African letters.',
        recommendedTitles: ['African Languages', 'African Philosophy', 'African Literature'],
      },
    ],
  },
];

const SYNONYM_EXPANSION: Record<string, string[]> = {
  networking: ['network', 'tcp', 'http', 'protocol', 'distributed', 'internet'],
  backend: ['architecture', 'database', 'sql', 'system', 'pragmatic', 'clean'],
  frontend: ['javascript', 'react', 'css', 'web', 'design'],
  js: ['javascript', 'eloquent'],
  python: ['python', 'data', 'programming'],
  ai: ['intelligence', 'machine', 'learning', 'algorithm'],
  stoic: ['meditations', 'aurelius', 'seneca', 'epictetus', 'philosophy'],
  philosophy: ['plato', 'aristotle', 'ethics', 'republic', 'meditations', 'philosophy'],
  african: ['africa', 'yoruba', 'swahili', 'ethiopia', 'ghana', 'zulu', 'mali', 'benin'],
  music: ['rhythm', 'drum', 'kora', 'mbira', 'afrobeat', 'instruments', 'dance'],
  art: ['sculpture', 'textiles', 'architecture', 'masks', 'crafts', 'design'],
};

export class AssistantService {
  private recommendations?: RecommendationService;

  constructor(
    private prisma: PrismaClient = defaultPrisma,
    recommendations?: RecommendationService
  ) {
    this.recommendations =
      recommendations ?? (prisma === defaultPrisma ? recommendationService : undefined);
  }

  private detectDifficulty(qLower: string): 'beginner' | 'intermediate' | 'advanced' | null {
    if (/\b(beginner|intro|introduction|start|starting|learn|basics|101|first)\b/.test(qLower)) {
      return 'beginner';
    }
    if (/\b(intermediate|practical|applied)\b/.test(qLower)) {
      return 'intermediate';
    }
    if (/\b(advanced|deep|mastery|architecture|internals|theory)\b/.test(qLower)) {
      return 'advanced';
    }
    return null;
  }

  private extractTokens(qLower: string): string[] {
    const raw = qLower
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

    const expanded = new Set<string>(raw);
    for (const token of raw) {
      const syns = SYNONYM_EXPANSION[token];
      if (syns) {
        for (const s of syns) expanded.add(s);
      }
    }
    return Array.from(expanded).slice(0, 8);
  }

  private formatHit(book: any, matchReason: string): AssistantBookHit {
    const reviews = book.reviews || [];
    const reviewCount = reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number((reviews.reduce((s: number, r: { rating: number }) => s + r.rating, 0) / reviewCount).toFixed(1))
        : 0;

    return {
      id: book.id,
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category: book.category,
      era: book.era ?? null,
      callNumber: book.callNumber ?? null,
      imageUrl: book.imageUrl ?? null,
      availableCopies: book.availableCopies,
      totalCopies: book.totalCopies,
      averageRating,
      reviewCount,
      matchReason,
    };
  }

  private async resolveSideDoorEdition(
    query: string,
    bookId?: string,
    fallbackCategory?: string
  ): Promise<SideDoorEditionBridge | null> {
    const friction = detectConceptFriction(query);
    if (!friction.triggered || !friction.frictionType) return null;

    try {
      const sourceBook = bookId
        ? await this.prisma.book.findUnique({
            where: { id: bookId },
            select: {
              id: true,
              title: true,
              author: true,
              category: true,
              callNumber: true,
              format: true,
              era: true,
              region: true,
              translator: true,
              bilingualFacingText: true,
              availableCopies: true,
              totalCopies: true,
            },
          })
        : null;

      const targetCategory = sourceBook?.category || fallbackCategory;
      const tokens = this.extractTokens(query.toLowerCase()).slice(0, 4);

      const candidates = await this.prisma.book.findMany({
        where: {
          ...(sourceBook ? { id: { not: sourceBook.id } } : {}),
          OR: [
            ...(targetCategory ? [{ category: targetCategory }] : []),
            ...(sourceBook?.region ? [{ region: sourceBook.region }] : []),
            ...tokens.map((t) => ({ title: { contains: t, mode: 'insensitive' as const } })),
          ],
        },
        take: 14,
        orderBy: [{ availableCopies: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          title: true,
          author: true,
          category: true,
          callNumber: true,
          format: true,
          era: true,
          region: true,
          translator: true,
          bilingualFacingText: true,
          availableCopies: true,
          totalCopies: true,
        },
      });

      return selectSideDoorEdition(candidates || [], sourceBook, friction.frictionType);
    } catch {
      return null;
    }
  }

  async ask(
    query: string,
    userId?: string,
    options?: { folioId?: string; bookId?: string }
  ): Promise<AssistantResponse> {
    if (options?.folioId) {
      if (!userId) {
        throw new AppError('Please sign in to use Folio Study Companion mode', 401);
      }
      return this.askScopedToFolio(query, userId, options.folioId, options.bookId);
    }

    const cleanQuery = query.trim();
    if (!cleanQuery) {
      throw new AppError('Please enter a question or topic for the Librarian Assistant', 400);
    }

    const qLower = cleanQuery.toLowerCase();
    const difficulty = this.detectDifficulty(qLower);
    const availableOnly = /\b(available|on shelf|right now|in stock)\b/.test(qLower);

    // 1. Check for Study Guidance / Career Track intent
    const matchedTrack = STUDY_TRACKS.find((track) =>
      track.triggers.some((trigger) => qLower.includes(trigger))
    );
    const asksForGuidance =
      /\b(become|study|path|roadmap|career|track|curriculum|order|how do i|start learning)\b/.test(
        qLower
      );

    // 2. Check for Personalized Recommendation intent
    const asksForPersonal =
      /\b(for me|my reading|next book|what should i read|personal|surprise me|trending)\b/.test(
        qLower
      );

    const tokens = this.extractTokens(qLower);

    // Path A: Personalized Discovery
    if (asksForPersonal && userId && this.recommendations && tokens.length === 0) {
      const recs = await this.recommendations.getRecommendationsForUser(userId, 6);
      const hits: AssistantBookHit[] = recs.map((r) => ({
        id: r.book.id,
        title: r.book.title,
        author: r.book.author,
        isbn: r.book.isbn,
        category: r.book.category,
        era: r.book.era,
        imageUrl: r.book.imageUrl,
        availableCopies: r.book.availableCopies,
        totalCopies: r.book.totalCopies,
        averageRating: r.book.averageRating,
        reviewCount: r.book.reviewCount,
        matchReason: `${r.reason} (${Math.round(r.score)}% match)`,
      }));

      return {
        intent: 'PERSONALIZED',
        reply:
          hits.length > 0
            ? `Based on your reading history, saved volumes, and peer reader ratings, here are ${hits.length} tailored selections from the AthenaLib catalog.`
            : 'Your personal history is just getting started—here are top selections across the stacks.',
        detectedTopics: Array.from(new Set(hits.map((h) => h.category))).slice(0, 4),
        difficulty,
        availableOnly,
        books: hits,
        studyPlan: [],
        suggestedFollowUps: [
          'Show beginner JavaScript books',
          'I want to become a backend developer',
          'Which Stoic philosophy book should I read first?',
        ],
      };
    }

    // Path B: Study Guidance Roadmap + Grounded Catalog Search
    const searchKeywords =
      matchedTrack && asksForGuidance
        ? Array.from(new Set([...tokens, ...matchedTrack.searchKeywords])).slice(0, 10)
        : tokens;

    const orClauses: Prisma.BookWhereInput[] = [];
    for (const token of searchKeywords) {
      orClauses.push(
        { title: { contains: token, mode: 'insensitive' } },
        { author: { contains: token, mode: 'insensitive' } },
        { category: { contains: token, mode: 'insensitive' } },
        { description: { contains: token, mode: 'insensitive' } },
        { literaryTradition: { contains: token, mode: 'insensitive' } }
      );
    }

    const where: Prisma.BookWhereInput = {
      ...(availableOnly ? { availableCopies: { gt: 0 } } : {}),
      ...(orClauses.length > 0 ? { OR: orClauses } : {}),
    };

    const rawCandidates = await this.prisma.book.findMany({
      where,
      take: 40,
      include: {
        reviews: { select: { rating: true } },
        _count: { select: { borrowRequests: true } },
      },
      orderBy: [{ availableCopies: 'desc' }, { createdAt: 'desc' }],
    });

    // Rank candidates by keyword overlap, difficulty match, rating, and availability
    const scored = rawCandidates.map((book) => {
      const haystack = `${book.title} ${book.author} ${book.category} ${
        book.description || ''
      }`.toLowerCase();
      let relevance = 0;

      for (const token of tokens) {
        if (book.title.toLowerCase().includes(token)) relevance += 25;
        if (book.category.toLowerCase().includes(token)) relevance += 18;
        if (book.author.toLowerCase().includes(token)) relevance += 15;
        if ((book.description || '').toLowerCase().includes(token)) relevance += 10;
      }

      if (matchedTrack) {
        for (const kw of matchedTrack.searchKeywords) {
          if (haystack.includes(kw)) relevance += 10;
        }
      }

      if (difficulty === 'beginner') {
        if (/(eloquent|pragmatic|intro|guide|essentials|fundamentals|handbook)/.test(haystack)) {
          relevance += 16;
        }
      } else if (difficulty === 'advanced') {
        if (/(architecture|design|intensive|systems|theory|ethics|critique)/.test(haystack)) {
          relevance += 16;
        }
      }

      const reviews = book.reviews || [];
      const avgRating =
        reviews.length > 0
          ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
          : 0;
      relevance += avgRating * 2;
      if (book.availableCopies > 0) relevance += 5;

      const reasonParts: string[] = [];
      if (book.category) reasonParts.push(book.category);
      if (difficulty === 'beginner' && /(eloquent|pragmatic|intro|guide|fundamentals)/.test(haystack)) {
        reasonParts.push('Beginner-friendly');
      }
      if (book.availableCopies > 0) {
        reasonParts.push(`${book.availableCopies} on shelf`);
      } else {
        reasonParts.push('Waitlist eligible');
      }

      return {
        book,
        relevance,
        reason: reasonParts.join(' · '),
      };
    });

    let topHits = scored
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 6)
      .map((s) => this.formatHit(s.book, s.reason));

    // If strict keyword query returned zero matches, gracefully surface popular fallback titles
    if (topHits.length === 0) {
      const fallbackBooks = await this.prisma.book.findMany({
        take: 4,
        include: { reviews: { select: { rating: true } } },
        orderBy: [{ availableCopies: 'desc' }, { createdAt: 'desc' }],
      });
      topHits = fallbackBooks.map((b) =>
        this.formatHit(b, `Archive highlight · ${b.category}`)
      );
    }

    const intent: AssistantIntent =
      matchedTrack && asksForGuidance ? 'STUDY_PATH' : 'SEARCH';

    let reply: string;
    if (intent === 'STUDY_PATH' && matchedTrack) {
      reply = `For **${matchedTrack.label}**, I have structured a ${matchedTrack.steps.length}-stage reading sequence paired with ${topHits.length} cataloged volumes below.`;
    } else if (orClauses.length > 0 && rawCandidates.length > 0) {
      const qualifier = difficulty ? `${difficulty}-level ` : '';
      const shelfNote = availableOnly ? ' currently available on shelf' : '';
      reply = `I searched the AthenaLib catalog and selected ${topHits.length} ${qualifier}volumes matching your request${shelfNote}.`;
    } else {
      reply = `I couldn't find an exact keyword match for "${cleanQuery}", so here are ${topHits.length} well-regarded editions across the archive to get you started.`;
    }

    const sideDoorEdition = await this.resolveSideDoorEdition(
      cleanQuery,
      options?.bookId,
      topHits[0]?.category
    );

    return {
      intent,
      reply,
      detectedTopics: tokens.slice(0, 5),
      difficulty,
      availableOnly,
      books: topHits,
      studyPlan: intent === 'STUDY_PATH' && matchedTrack ? matchedTrack.steps : [],
      ...(sideDoorEdition ? { sideDoorEdition } : {}),
      suggestedFollowUps:
        intent === 'STUDY_PATH'
          ? [
              'Show only available books on this track',
              'Find study groups for this topic',
              'Recommend books based on my reading list',
            ]
          : [
              'I want to become a backend developer',
              'Find me books on networking',
              'Classical philosophy reading path',
            ],
    };
  }

  async listUserFolios(userId: string) {
    const folios = await this.prisma.folio.findMany({
      where: { userId },
      include: {
        _count: { select: { books: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return folios.map((f) => ({
      id: f.id,
      name: f.name,
      description: f.description,
      bookCount: f._count.books,
    }));
  }

  /**
   * Folio-Scoped Study Companion: restricts answers strictly to works inside the
   * user's selected Folio plus their personal Marginalia notes on those volumes.
   */
  async askScopedToFolio(
    query: string,
    userId: string,
    folioId: string,
    bookId?: string
  ): Promise<AssistantResponse> {
    const cleanQuery = query.trim();
    if (!cleanQuery) {
      throw new AppError('Please enter a study question for your folio', 400);
    }

    const folio = await this.prisma.folio.findFirst({
      where: { id: folioId, userId },
      include: {
        books: {
          include: {
            book: {
              include: { reviews: { select: { rating: true } } },
            },
          },
          orderBy: { addedAt: 'asc' },
        },
      },
    });

    if (!folio) {
      throw new AppError('Folio not found or not accessible', 404);
    }

    const folioBooks = folio.books.map((fb) => fb.book);
    const bookIds = folioBooks.map((b) => b.id);

    const marginalia =
      bookIds.length > 0
        ? await this.prisma.marginaliaNote.findMany({
            where: { userId, bookId: { in: bookIds } },
            include: { book: { select: { id: true, title: true } } },
            orderBy: { updatedAt: 'desc' },
            take: 40,
          })
        : [];

    const qLower = cleanQuery.toLowerCase();
    const tokens = this.extractTokens(qLower);

    if (folioBooks.length === 0) {
      return {
        intent: 'FOLIO_COMPANION',
        reply: `Your folio **${folio.name}** currently has 0 volumes. Add works from the Classic Library Session or build a syllabus first, then ask me to synthesize themes and study questions across them.`,
        detectedTopics: tokens.slice(0, 5),
        difficulty: null,
        availableOnly: false,
        books: [],
        studyPlan: [],
        scopedFolio: { id: folio.id, name: folio.name, bookCount: 0 },
        marginaliaMatches: [],
        suggestedFollowUps: ['Generate a syllabus for African Music & History'],
      };
    }

    const scoredBooks = folioBooks.map((book, idx) => {
      const haystack = `${book.title} ${book.author} ${book.category} ${book.era || ''} ${
        book.region || ''
      } ${book.literaryTradition || ''} ${book.callNumber || ''} ${book.description || ''}`.toLowerCase();
      let score = Math.max(1, folioBooks.length - idx); // preserve reading order lightly
      const matchedTerms: string[] = [];
      for (const token of tokens) {
        if (haystack.includes(token)) {
          score += 20;
          matchedTerms.push(token);
        }
      }
      const noteCount = marginalia.filter((m) => m.bookId === book.id).length;
      if (noteCount > 0) score += 6;
      const reasonParts = [
        book.callNumber ? `Call ${book.callNumber}` : book.category,
        matchedTerms.length > 0 ? `Matches: ${matchedTerms.slice(0, 3).join(', ')}` : 'In folio syllabus',
        noteCount > 0 ? `${noteCount} marginalia note(s)` : null,
      ].filter(Boolean);
      return { book, score, reason: reasonParts.join(' · ') };
    });

    const topBooks = scoredBooks
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((item) => this.formatHit(item.book, item.reason));

    const marginaliaMatches: ScopedMarginaliaHit[] = marginalia
      .filter((m) => {
        if (tokens.length === 0) return true;
        const text = `${m.citation} ${m.note} ${m.book.title}`.toLowerCase();
        return tokens.some((t) => text.includes(t));
      })
      .slice(0, 5)
      .map((m) => ({
        id: m.id,
        bookId: m.bookId,
        bookTitle: m.book.title,
        citation: m.citation,
        note: m.note,
      }));

    const wantsReadingOrder = /\b(first|order|start|sequence|plan|overview|summary)\b/.test(qLower);
    const wantsNotes = /\b(note|marginalia|citation|quote|highlight)\b/.test(qLower);

    const lead = topBooks[0];
    const leadRef = lead
      ? `**${lead.title}** by ${lead.author}${lead.callNumber ? ` (${lead.callNumber})` : ''}`
      : 'your primary folio texts';

    let reply: string;
    if (wantsNotes && marginaliaMatches.length > 0) {
      reply = `Scoped strictly to **${folio.name}** (${folioBooks.length} volumes): I found ${marginaliaMatches.length} of your saved marginalia note(s) tied to ${leadRef} and companion works below.`;
    } else if (wantsReadingOrder) {
      reply = `Scoped strictly to **${folio.name}** (${folioBooks.length} volumes): Start with ${leadRef} to establish foundational framing, then compare its themes against the remaining ${Math.max(
        0,
        topBooks.length - 1
      )} companion work(s) listed below.`;
    } else {
      reply = `Scoped strictly to **${folio.name}** (${folioBooks.length} volumes): Based on your syllabus holdings, ${leadRef} is the strongest primary match for "${cleanQuery}"${
        marginaliaMatches.length > 0
          ? `, alongside ${marginaliaMatches.length} matching marginalia footnote(s)`
          : ''
      }.`;
    }

    const sideDoorEdition = await this.resolveSideDoorEdition(
      cleanQuery,
      bookId || topBooks[0]?.id,
      topBooks[0]?.category
    );

    return {
      intent: 'FOLIO_COMPANION',
      reply,
      detectedTopics: tokens.slice(0, 5),
      difficulty: this.detectDifficulty(qLower),
      availableOnly: false,
      books: topBooks,
      studyPlan: topBooks.slice(0, 3).map((b, i) => ({
        step: i + 1,
        stage: i === 0 ? 'Primary Anchor Text' : i === 1 ? 'Comparative Perspective' : 'Synthesis & Seminar Prep',
        focus: `${b.title} (${b.author}) — ${b.category}`,
        recommendedTitles: [b.title],
      })),
      scopedFolio: {
        id: folio.id,
        name: folio.name,
        bookCount: folioBooks.length,
      },
      marginaliaMatches,
      ...(sideDoorEdition ? { sideDoorEdition } : {}),
      suggestedFollowUps: [
        'Which volume in this folio should I read first?',
        'Review my marginalia notes in this folio',
        'Compare key themes across these folio works',
      ],
    };
  }

  /**
   * Syllabus Builder Assistant: generates a balanced multi-week course syllabus
   * pulled directly from the 4,650+ indexed AthenaLib works.
   */
  async buildSyllabus(input: {
    topic: string;
    courseCode?: string;
    weeks?: number;
    availableOnly?: boolean;
  }): Promise<GeneratedSyllabus> {
    const cleanTopic = input.topic.trim();
    if (cleanTopic.length < 2) {
      throw new AppError('Please provide a course topic to build a syllabus', 400);
    }

    const weeksCount = Math.min(Math.max(input.weeks || 6, 3), 12);
    const courseCode = input.courseCode?.trim().toUpperCase() || null;
    const tokens = this.extractTokens(cleanTopic.toLowerCase());

    const orClauses: Prisma.BookWhereInput[] = [];
    for (const token of tokens) {
      orClauses.push(
        { title: { contains: token, mode: 'insensitive' } },
        { author: { contains: token, mode: 'insensitive' } },
        { category: { contains: token, mode: 'insensitive' } },
        { region: { contains: token, mode: 'insensitive' } },
        { literaryTradition: { contains: token, mode: 'insensitive' } },
        { description: { contains: token, mode: 'insensitive' } }
      );
    }

    const where: Prisma.BookWhereInput = {
      ...(input.availableOnly ? { availableCopies: { gt: 0 } } : {}),
      ...(orClauses.length > 0 ? { OR: orClauses } : {}),
    };

    const candidates = await this.prisma.book.findMany({
      where,
      take: 60,
      include: { reviews: { select: { rating: true } } },
      orderBy: [{ availableCopies: 'desc' }, { createdAt: 'desc' }],
    });

    const scored = candidates.map((book) => {
      const haystack = `${book.title} ${book.author} ${book.category} ${book.era || ''} ${
        book.region || ''
      } ${book.literaryTradition || ''} ${book.description || ''}`.toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (book.title.toLowerCase().includes(token)) score += 30;
        if (book.category.toLowerCase().includes(token)) score += 24;
        if (haystack.includes(token)) score += 10;
      }
      if (book.availableCopies > 0) score += 8;
      if (book.imageUrl) score += 4;
      return { book, score };
    });

    // Diversify by author so a single author doesn't dominate every week
    const picked: any[] = [];
    const usedAuthors = new Set<string>();
    const sorted = scored.sort((a, b) => b.score - a.score);

    for (const entry of sorted) {
      if (picked.length >= weeksCount) break;
      const normAuthor = entry.book.author.trim().toLowerCase();
      if (usedAuthors.has(normAuthor) && sorted.length > weeksCount * 2) continue;
      usedAuthors.add(normAuthor);
      picked.push(entry.book);
    }

    // Backfill if strict diversity left fewer than weeksCount
    for (const entry of sorted) {
      if (picked.length >= weeksCount) break;
      if (!picked.some((p) => p.id === entry.book.id)) {
        picked.push(entry.book);
      }
    }

    const STAGE_TEMPLATES = [
      { title: 'Foundations & Historical Framing', note: 'Establish core terminology, chronology, and regional context.' },
      { title: 'Primary Sources & Early Traditions', note: 'Close reading of foundational works and archival marginalia.' },
      { title: 'Form, Craft & Cultural Expression', note: 'Analyze artistic techniques, lineage, and material heritage.' },
      { title: 'Regional Dialogues & Cross-Currents', note: 'Compare traditions across regions and historical eras.' },
      { title: 'Critical Theory & Modern Interpretations', note: 'Examine contemporary scholarship and debates.' },
      { title: 'Seminar Synthesis & Independent Inquiry', note: 'Prepare seminar discussion notes anchored to catalog call numbers.' },
    ];

    const weeks: SyllabusWeekItem[] = picked.map((book, index) => {
      const tpl = STAGE_TEMPLATES[index % STAGE_TEMPLATES.length];
      const priority: 'REQUIRED' | 'SUPPLEMENTAL' = index % 3 === 2 ? 'SUPPLEMENTAL' : 'REQUIRED';
      return {
        week: index + 1,
        moduleTitle: `Week ${index + 1}: ${tpl.title}`,
        priority,
        seminarNote: `${tpl.note} Focus work: ${book.category}${book.era ? ` (${book.era})` : ''}.`,
        book: this.formatHit(
          book,
          `Week ${index + 1} · ${priority} · ${book.category}`
        ),
      };
    });

    const suggestedFolioName = courseCode
      ? `${courseCode}: ${cleanTopic}`.slice(0, 75)
      : `Syllabus: ${cleanTopic}`.slice(0, 75);

    return {
      topic: cleanTopic,
      courseCode,
      suggestedFolioName,
      summary: `Generated a ${weeks.length}-week curriculum for "${cleanTopic}" drawn from ${candidates.length} matching volumes in the AthenaLib archive.`,
      weeks,
      totalCatalogMatches: candidates.length,
    };
  }

  async saveSyllabusAsFolio(
    userId: string,
    input: { name: string; description?: string; bookIds: string[] }
  ) {
    const baseName = input.name.trim().slice(0, 80);
    if (baseName.length < 2) {
      throw new AppError('Folio name must be at least 2 characters', 400);
    }
    const uniqueBookIds = Array.from(new Set(input.bookIds.filter(Boolean)));
    if (uniqueBookIds.length === 0) {
      throw new AppError('Select at least one book to save into the syllabus folio', 400);
    }

    const existing = await this.prisma.folio.findUnique({
      where: { userId_name: { userId, name: baseName } },
      select: { id: true },
    });

    const finalName = existing
      ? `${baseName.slice(0, 68)} (${new Date().toISOString().slice(5, 10)})`
      : baseName;

    const folio = await this.prisma.folio.create({
      data: {
        userId,
        name: finalName,
        description: input.description?.trim() || 'Generated via Librarian AI Syllabus Builder',
        books: {
          create: uniqueBookIds.map((bookId) => ({ bookId })),
        },
      },
      include: {
        books: { select: { bookId: true } },
      },
    });

    return {
      id: folio.id,
      name: folio.name,
      description: folio.description,
      bookCount: folio.books.length,
    };
  }
}

export const assistantService = new AssistantService();
