import { Prisma, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';
import { RecommendationService, recommendationService } from './recommendation.service';

export type AssistantIntent = 'STUDY_PATH' | 'PERSONALIZED' | 'SEARCH';

export interface AssistantBookHit {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  era: string | null;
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

export interface AssistantResponse {
  intent: AssistantIntent;
  reply: string;
  detectedTopics: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced' | null;
  availableOnly: boolean;
  books: AssistantBookHit[];
  studyPlan: StudyPathStep[];
  suggestedFollowUps: string[];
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
      imageUrl: book.imageUrl ?? null,
      availableCopies: book.availableCopies,
      totalCopies: book.totalCopies,
      averageRating,
      reviewCount,
      matchReason,
    };
  }

  async ask(query: string, userId?: string): Promise<AssistantResponse> {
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

    return {
      intent,
      reply,
      detectedTopics: tokens.slice(0, 5),
      difficulty,
      availableOnly,
      books: topHits,
      studyPlan: intent === 'STUDY_PATH' && matchedTrack ? matchedTrack.steps : [],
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
}

export const assistantService = new AssistantService();
