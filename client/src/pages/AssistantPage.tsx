import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  BookmarkPlus,
  BookMarked,
  CheckCircle2,
  Compass,
  FolderOpen,
  GraduationCap,
  Send,
  Sparkles,
  Star,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { BookCover } from '../components/ui/BookCover';

type AssistantMode = 'REFERENCE' | 'SYLLABUS' | 'COMPANION';

interface AssistantBookHit {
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

interface StudyPathStep {
  step: number;
  stage: string;
  focus: string;
  recommendedTitles: string[];
}

interface ScopedMarginaliaHit {
  id: string;
  bookId: string;
  bookTitle: string;
  citation: string;
  note: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  intent?: 'STUDY_PATH' | 'PERSONALIZED' | 'SEARCH' | 'FOLIO_COMPANION';
  books?: AssistantBookHit[];
  studyPlan?: StudyPathStep[];
  suggestedFollowUps?: string[];
  scopedFolio?: { id: string; name: string; bookCount: number };
  marginaliaMatches?: ScopedMarginaliaHit[];
}

interface UserFolioSummary {
  id: string;
  name: string;
  description: string | null;
  bookCount: number;
}

interface SyllabusWeekItem {
  week: number;
  moduleTitle: string;
  priority: 'REQUIRED' | 'SUPPLEMENTAL';
  seminarNote: string;
  book: AssistantBookHit;
}

interface GeneratedSyllabus {
  topic: string;
  courseCode: string | null;
  suggestedFolioName: string;
  summary: string;
  weeks: SyllabusWeekItem[];
  totalCatalogMatches: number;
}

const STARTER_PROMPTS = [
  'Show me books on African art, sculpture, and textiles',
  'Recommend books on African music, kora, and drumming',
  'Find books on Ancient African civilizations and history',
  'Which Stoic philosophy book should I read first?',
  'I want to become a backend developer',
  'What should I read next for me?',
];

const SYLLABUS_PRESETS = [
  { code: 'MUS-204', topic: 'African Music, Instruments & Oral Traditions', weeks: 6 },
  { code: 'HIST-210', topic: 'Ancient African Civilizations & Archaeology', weeks: 6 },
  { code: 'ART-180', topic: 'African Art, Sculpture, Architecture & Textiles', weeks: 6 },
  { code: 'PHIL-105', topic: 'Classical Philosophy & Political Thought', weeks: 4 },
];

const COMPANION_PROMPTS = [
  'Which volume in this folio should I read first?',
  'Review my marginalia notes in this folio',
  'Compare key themes across these folio works',
];

export const AssistantPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AssistantMode>('REFERENCE');

  // Chat state (shared between Reference Desk & Folio Study Companion)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: user
        ? `Welcome to the Reference Desk, ${user.name}. Search across 4,650+ volumes, generate a structured multi-week Course Syllabus, or switch to Folio Study Companion to ask questions scoped strictly to your saved Folio.`
        : 'Welcome to the AthenaLib Reference Desk. Search across 4,650+ volumes, map out a study curriculum, or use Syllabus Builder to assemble balanced multi-week reading lists.',
      suggestedFollowUps: STARTER_PROMPTS.slice(0, 4),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // User Folios for Folio Study Companion
  const [folios, setFolios] = useState<UserFolioSummary[]>([]);
  const [selectedFolioId, setSelectedFolioId] = useState<string>('');
  const [loadingFolios, setLoadingFolios] = useState(false);

  // Syllabus Builder state
  const [syllabusTopic, setSyllabusTopic] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [weeksCount, setWeeksCount] = useState(6);
  const [syllabusAvailableOnly, setSyllabusAvailableOnly] = useState(false);
  const [buildingSyllabus, setBuildingSyllabus] = useState(false);
  const [generatedSyllabus, setGeneratedSyllabus] = useState<GeneratedSyllabus | null>(null);
  const [savingFolio, setSavingFolio] = useState(false);
  const [savedFolioInfo, setSavedFolioInfo] = useState<{ id: string; name: string } | null>(null);

  const loadUserFolios = useCallback(async () => {
    if (!user) {
      setFolios([]);
      setSelectedFolioId('');
      return;
    }
    setLoadingFolios(true);
    try {
      const res = await api.get('/assistant/folios');
      const list: UserFolioSummary[] = res.data.folios || [];
      setFolios(list);
      setSelectedFolioId((prev) => (prev && list.some((f) => f.id === prev) ? prev : list[0]?.id || ''));
    } catch {
      // Non-blocking
    } finally {
      setLoadingFolios(false);
    }
  }, [user]);

  useEffect(() => {
    loadUserFolios();
  }, [loadUserFolios]);

  const sendQuery = async (rawQuery: string) => {
    const query = rawQuery.trim();
    if (!query || sending) return;

    if (mode === 'COMPANION' && !selectedFolioId) {
      toast.error('Select a Folio first (or build one in Syllabus Builder).');
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const payload: { query: string; folioId?: string } = { query };
      if (mode === 'COMPANION' && selectedFolioId) {
        payload.folioId = selectedFolioId;
      }

      const res = await api.post('/assistant/chat', payload);
      const data = res.data;
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        intent: data.intent,
        books: data.books || [],
        studyPlan: data.studyPlan || [],
        suggestedFollowUps: data.suggestedFollowUps || [],
        scopedFolio: data.scopedFolio,
        marginaliaMatches: data.marginaliaMatches || [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
      window.setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 60);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Librarian assistant unavailable');
    } finally {
      setSending(false);
    }
  };

  const handleBuildSyllabus = async (e?: React.FormEvent, override?: { topic: string; code: string; weeks: number }) => {
    if (e) e.preventDefault();
    const topicVal = (override ? override.topic : syllabusTopic).trim();
    const codeVal = (override ? override.code : courseCode).trim();
    const weeksVal = override ? override.weeks : weeksCount;

    if (topicVal.length < 2) {
      toast.error('Enter a course topic to generate a syllabus.');
      return;
    }

    setBuildingSyllabus(true);
    setSavedFolioInfo(null);
    try {
      const res = await api.post('/assistant/syllabus', {
        topic: topicVal,
        ...(codeVal ? { courseCode: codeVal } : {}),
        weeks: weeksVal,
        availableOnly: syllabusAvailableOnly,
      });
      setGeneratedSyllabus(res.data.syllabus);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to generate syllabus');
    } finally {
      setBuildingSyllabus(false);
    }
  };

  const handleSaveSyllabusAsFolio = async () => {
    if (!generatedSyllabus) return;
    if (!user) {
      toast.error('Please sign in to save this syllabus to your Folios.');
      navigate('/login');
      return;
    }

    setSavingFolio(true);
    try {
      const res = await api.post('/assistant/syllabus/save', {
        name: generatedSyllabus.suggestedFolioName,
        description: generatedSyllabus.summary,
        bookIds: generatedSyllabus.weeks.map((w) => w.book.id),
      });
      const created = res.data.folio;
      setSavedFolioInfo({ id: created.id, name: created.name });
      toast.success(`Saved "${created.name}" (${created.bookCount} works) to your Folios!`);
      await loadUserFolios();
      setSelectedFolioId(created.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save syllabus folio');
    } finally {
      setSavingFolio(false);
    }
  };

  const activeFolio = folios.find((f) => f.id === selectedFolioId) || null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--hairline-rule)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
            CURRICULUM-AWARE LIBRARIAN AI · 4,650+ INDEXED VOLUMES
          </p>
          <h1 className="mt-1.5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
            Ask the Archivist
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Reference Desk discovery, automated multi-week Syllabus Builder, and Folio-Scoped Study
            Companion grounded strictly in AthenaLib holdings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/app" className="swiss-btn-ghost min-h-[40px] gap-1.5 px-3 text-xs">
            <span>Classic Library Session</span>
            <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
          </Link>
          <Link to="/catalog" className="swiss-btn-ghost min-h-[40px] gap-1.5 px-3 text-xs">
            <span>Full Catalog</span>
            <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Librarian AI modes"
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {(
          [
            {
              key: 'REFERENCE',
              label: '01 · Reference Desk',
              sub: 'Search all 4,650+ archive volumes',
              icon: Sparkles,
            },
            {
              key: 'SYLLABUS',
              label: '02 · Syllabus Builder',
              sub: 'Auto-build a multi-week Course Folio',
              icon: GraduationCap,
            },
            {
              key: 'COMPANION',
              label: '03 · Folio Study Companion',
              sub: 'Ask Q&A scoped strictly to your Folio',
              icon: BookMarked,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(tab.key)}
              className={`flex min-h-[58px] flex-col items-start justify-center border px-4 py-3 text-left transition-colors ${
                active
                  ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                  : 'border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-primary)] hover:border-[var(--ink-primary)]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em]">
                <Icon strokeWidth={1.5} className="h-3.5 w-3.5" />
                {tab.label}
              </span>
              <span
                className={`mt-0.5 text-xs ${
                  active ? 'text-[var(--canvas-primary)]/80' : 'text-[var(--ink-secondary)]'
                }`}
              >
                {tab.sub}
              </span>
            </button>
          );
        })}
      </div>

      {/* MODE 2: SYLLABUS BUILDER */}
      {mode === 'SYLLABUS' ? (
        <div className="space-y-6">
          <form onSubmit={handleBuildSyllabus} className="athena-card space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline-rule)] pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-olive)]">
                  CURRICULUM GENERATOR
                </p>
                <h2 className="mt-0.5 font-serif text-2xl font-normal text-[var(--ink-primary)]">
                  Build a Multi-Week Course Folio
                </h2>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                PULLED LIVE FROM 4,650 VOLUMES
              </span>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                PRESETS:
              </span>
              {SYLLABUS_PRESETS.map((preset) => (
                <button
                  key={preset.code}
                  type="button"
                  onClick={() => {
                    setCourseCode(preset.code);
                    setSyllabusTopic(preset.topic);
                    setWeeksCount(preset.weeks);
                    void handleBuildSyllabus(undefined, preset);
                  }}
                  className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-primary)] hover:border-[var(--accent-olive)] hover:text-[var(--accent-olive)]"
                >
                  {preset.code} · {preset.topic}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-6">
                <label
                  htmlFor="syllabus-topic"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
                >
                  Course / Reading Topic
                </label>
                <input
                  id="syllabus-topic"
                  type="text"
                  required
                  value={syllabusTopic}
                  onChange={(e) => setSyllabusTopic(e.target.value)}
                  placeholder="e.g. African Music, Instruments & Oral Traditions"
                  className="athena-input h-11"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="syllabus-code"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
                >
                  Course Code (Optional)
                </label>
                <input
                  id="syllabus-code"
                  type="text"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
                  placeholder="e.g. HIST-204"
                  className="athena-input h-11 font-mono uppercase"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="syllabus-weeks"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
                >
                  Duration
                </label>
                <select
                  id="syllabus-weeks"
                  value={weeksCount}
                  onChange={(e) => setWeeksCount(Number(e.target.value))}
                  className="athena-input h-11 font-mono text-xs"
                >
                  <option value={4}>4 Weeks</option>
                  <option value={6}>6 Weeks</option>
                  <option value={8}>8 Weeks</option>
                  <option value={12}>12 Weeks</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-[11px] text-[var(--ink-secondary)]">
                <input
                  type="checkbox"
                  checked={syllabusAvailableOnly}
                  onChange={(e) => setSyllabusAvailableOnly(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-olive)]"
                />
                Only include volumes currently available on shelf
              </label>

              <button
                type="submit"
                disabled={buildingSyllabus}
                className="athena-btn-primary min-h-[44px] gap-2 px-6"
              >
                <GraduationCap strokeWidth={1.5} className="h-4 w-4" />
                {buildingSyllabus ? 'Curating Syllabus...' : 'Generate Course Syllabus'}
              </button>
            </div>
          </form>

          {/* Generated Syllabus Output */}
          {generatedSyllabus && (
            <div className="athena-card space-y-5 p-6">
              <div className="flex flex-col justify-between gap-4 border-b border-[var(--hairline-rule)] pb-4 md:flex-row md:items-center">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-olive)]">
                    GENERATED SYLLABUS · {generatedSyllabus.weeks.length} WEEKS ·{' '}
                    {generatedSyllabus.totalCatalogMatches} ARCHIVE MATCHES
                  </p>
                  <h3 className="mt-1 font-serif text-3xl font-normal text-[var(--ink-primary)]">
                    {generatedSyllabus.suggestedFolioName}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {generatedSyllabus.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {savedFolioInfo ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-olive)]">
                        <CheckCircle2 strokeWidth={1.5} className="h-3.5 w-3.5" />
                        Saved to Folios
                      </span>
                      <button
                        type="button"
                        onClick={() => setMode('COMPANION')}
                        className="athena-btn-primary min-h-[40px] px-4 text-[10px]"
                      >
                        Study in Companion →
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={savingFolio}
                      onClick={handleSaveSyllabusAsFolio}
                      className="athena-btn-primary min-h-[44px] gap-2 px-5 text-[10px]"
                    >
                      <BookmarkPlus strokeWidth={1.5} className="h-4 w-4" />
                      {savingFolio ? 'Saving Folio...' : 'Save Syllabus as Folio'}
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)]">
                {generatedSyllabus.weeks.map((item) => (
                  <div
                    key={item.week}
                    className="grid grid-cols-1 gap-4 p-4 md:grid-cols-12 md:items-center"
                  >
                    <div className="md:col-span-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                          {item.moduleTitle}
                        </span>
                      </div>
                      <span
                        className={`mt-1.5 inline-block border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${
                          item.priority === 'REQUIRED'
                            ? 'border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 text-[var(--accent-olive)]'
                            : 'border-[var(--accent-ochre)]/60 text-[var(--accent-ochre)]'
                        }`}
                      >
                        {item.priority}
                      </span>
                      <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                        {item.seminarNote}
                      </p>
                    </div>

                    <Link
                      to={`/books/${item.book.id}`}
                      className="group flex items-center gap-3.5 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-3 transition-colors hover:border-[var(--ink-primary)] md:col-span-8"
                    >
                      <div className="h-16 w-12 shrink-0 overflow-hidden border border-[var(--hairline-rule)]">
                        <BookCover
                          src={item.book.imageUrl}
                          alt={item.book.title}
                          category={item.book.category}
                          iconSize="sm"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                          <span>{item.book.category}</span>
                          {item.book.callNumber && (
                            <span className="text-[var(--accent-ochre)]">
                              · {item.book.callNumber}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate font-serif text-lg text-[var(--ink-primary)] group-hover:underline">
                          {item.book.title}
                        </p>
                        <p className="truncate text-xs text-[var(--ink-secondary)]">
                          {item.book.author} · {item.book.availableCopies}/{item.book.totalCopies}{' '}
                          on shelf
                        </p>
                      </div>
                      <ArrowUpRight
                        strokeWidth={1.25}
                        className="h-4 w-4 shrink-0 text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]"
                      />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* MODE 1 (REFERENCE DESK) & MODE 3 (FOLIO STUDY COMPANION) */
        <>
          {/* Folio Selector Banner for Study Companion Mode */}
          {mode === 'COMPANION' && (
            <div className="athena-card flex flex-col justify-between gap-4 border-l-2 border-l-[var(--accent-olive)] p-5 md:flex-row md:items-center">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
                  <FolderOpen strokeWidth={1.5} className="h-3.5 w-3.5" />
                  FOLIO-SCOPED STUDY COMPANION
                </p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Answers are strictly grounded in the books and your personal Marginalia notes
                  inside the selected Folio.
                </p>
              </div>

              {!user ? (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="athena-btn-primary min-h-[40px] shrink-0 px-4 text-[10px]"
                >
                  Sign In to Select Folio
                </button>
              ) : loadingFolios ? (
                <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                  Loading your folios...
                </span>
              ) : folios.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setMode('SYLLABUS')}
                  className="athena-btn-primary min-h-[40px] shrink-0 px-4 text-[10px]"
                >
                  Build First Syllabus Folio →
                </button>
              ) : (
                <div className="w-full md:w-80">
                  <label htmlFor="companion-folio-select" className="sr-only">
                    Select Folio for Study Companion
                  </label>
                  <select
                    id="companion-folio-select"
                    value={selectedFolioId}
                    onChange={(e) => setSelectedFolioId(e.target.value)}
                    className="athena-input h-11 font-mono text-xs"
                  >
                    {folios.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.bookCount} vol{f.bookCount === 1 ? '' : 's'})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Starter Prompt Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              {mode === 'COMPANION' ? 'ASK ABOUT THIS FOLIO:' : 'TRY ASKING:'}
            </span>
            {(mode === 'COMPANION' ? COMPANION_PROMPTS : STARTER_PROMPTS).map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending || (mode === 'COMPANION' && !selectedFolioId)}
                onClick={() => sendQuery(prompt)}
                className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 py-1.5 font-mono text-[11px] text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-olive)] hover:text-[var(--accent-olive)] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Conversation Ledger */}
          <div className="athena-card divide-y divide-[var(--hairline-rule)]">
            <div className="max-h-[62vh] space-y-6 overflow-y-auto p-6">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`space-y-4 ${
                    msg.role === 'user'
                      ? 'ml-auto max-w-2xl border-l-2 border-l-[var(--ink-primary)] bg-surface/45 p-4'
                      : 'border-l-2 border-l-[var(--accent-olive)] bg-[var(--canvas-primary)] pl-4'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      {msg.role === 'assistant' && (
                        <Sparkles strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--accent-olive)]" />
                      )}
                      {msg.role === 'user' ? 'SCHOLAR INQUIRY' : 'ATHENALIB LIBRARIAN'}
                    </span>
                    <div className="flex items-center gap-2">
                      {msg.scopedFolio && (
                        <span className="border border-[var(--accent-olive)]/50 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--accent-olive)]">
                          FOLIO: {msg.scopedFolio.name}
                        </span>
                      )}
                      {msg.intent && (
                        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                          {msg.intent.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
                    {msg.text.replace(/\*\*/g, '')}
                  </p>

                  {/* Scoped Marginalia Matches */}
                  {msg.marginaliaMatches && msg.marginaliaMatches.length > 0 && (
                    <div className="space-y-2 border border-[var(--hairline-rule)] bg-surface/30 p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-ochre)]">
                        MATCHING MARGINALIA NOTES IN THIS FOLIO
                      </p>
                      <div className="space-y-2">
                        {msg.marginaliaMatches.map((note) => (
                          <div
                            key={note.id}
                            className="border-l-2 border-l-[var(--accent-ochre)] bg-[var(--canvas-primary)] px-3 py-2 text-xs"
                          >
                            <p className="font-mono text-[10px] text-[var(--ink-secondary)]">
                              {note.bookTitle} · {note.citation}
                            </p>
                            <p className="mt-1 text-[var(--ink-primary)]">{note.note}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Study Path Roadmap */}
                  {msg.studyPlan && msg.studyPlan.length > 0 && (
                    <div className="space-y-2 border border-[var(--hairline-rule)] bg-surface/30 p-4">
                      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                        <Compass strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--accent-olive)]" />
                        STRUCTURED STUDY SEQUENCE
                      </div>
                      <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-3">
                        {msg.studyPlan.map((step) => (
                          <div
                            key={step.step}
                            className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-3.5"
                          >
                            <p className="tabular-mono font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                              STAGE 0{step.step}
                            </p>
                            <p className="mt-1 font-serif text-lg leading-snug text-[var(--ink-primary)]">
                              {step.stage}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                              {step.focus}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matched Catalog Volumes */}
                  {msg.books && msg.books.length > 0 && (
                    <div className="grid grid-cols-1 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] sm:grid-cols-2 lg:grid-cols-3">
                      {msg.books.map((book) => (
                        <Link
                          key={book.id}
                          to={`/books/${book.id}`}
                          className="group flex flex-col justify-between border-b border-r border-[var(--hairline-rule)] p-4 transition-colors hover:bg-surface/40"
                        >
                          <div className="flex items-start gap-3">
                            <div className="h-16 w-12 shrink-0 overflow-hidden border border-[var(--hairline-rule)] bg-surface/40">
                              <BookCover
                                src={book.imageUrl}
                                alt={book.title}
                                category={book.category}
                                iconSize="sm"
                              />
                            </div>
                            <div className="min-w-0">
                              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                                {book.callNumber || book.category}
                              </span>
                              <h3 className="mt-0.5 line-clamp-2 font-serif text-lg leading-snug text-[var(--ink-primary)] group-hover:underline">
                                {book.title}
                              </h3>
                              <p className="truncate text-xs text-[var(--ink-secondary)]">
                                {book.author}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between border-t border-[var(--hairline-rule)] pt-2 font-mono text-[10px]">
                            <span
                              className={
                                book.availableCopies > 0
                                  ? 'text-[var(--accent-olive)]'
                                  : 'text-[var(--accent-ochre)]'
                              }
                            >
                              {book.availableCopies > 0
                                ? `${book.availableCopies}/${book.totalCopies} ON SHELF`
                                : 'WAITLIST ELIGIBLE'}
                            </span>
                            {book.reviewCount > 0 && (
                              <span className="tabular-mono inline-flex items-center gap-1 text-[var(--ink-secondary)]">
                                <Star strokeWidth={1.25} className="h-3 w-3 fill-current" />
                                {book.averageRating.toFixed(1)}
                              </span>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Follow-up chips */}
                  {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {msg.suggestedFollowUps.map((fup) => (
                        <button
                          key={fup}
                          type="button"
                          disabled={sending}
                          onClick={() => sendQuery(fup)}
                          className="border border-[var(--hairline-rule)] px-2.5 py-1 font-mono text-[10px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
                        >
                          {fup} →
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Prompt Input Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuery(input);
              }}
              className="flex flex-col gap-3 bg-[var(--canvas-secondary)]/40 p-4 sm:flex-row"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
                placeholder={
                  mode === 'COMPANION'
                    ? activeFolio
                      ? `Ask a study question scoped to "${activeFolio.name}"...`
                      : 'Select a folio above to ask scoped study questions...'
                    : 'Ask the archivist (e.g. "African music & kora", "Ancient Nubia history", "Stoic philosophy")...'
                }
                aria-label="Ask the Archivist"
                className="athena-input h-11 flex-1"
              />
              <button
                type="submit"
                disabled={sending || !input.trim() || (mode === 'COMPANION' && !selectedFolioId)}
                className="athena-btn-primary h-11 shrink-0 gap-2 px-5"
              >
                <Send strokeWidth={1.25} className="h-3.5 w-3.5" />
                {sending ? 'Consulting...' : 'Ask Archivist'}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
};
