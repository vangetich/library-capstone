import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Sparkles, BookOpen, Star, ArrowUpRight, Compass } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

interface AssistantBookHit {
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

interface StudyPathStep {
  step: number;
  stage: string;
  focus: string;
  recommendedTitles: string[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  intent?: 'STUDY_PATH' | 'PERSONALIZED' | 'SEARCH';
  books?: AssistantBookHit[];
  studyPlan?: StudyPathStep[];
  suggestedFollowUps?: string[];
}

const STARTER_PROMPTS = [
  'I want beginner JavaScript books',
  'I want to become a backend developer',
  'Find me books on networking',
  'Which Stoic philosophy book should I read first?',
  'What should I read next for me?',
];

export const AssistantPage: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: user
        ? `Welcome to the Reference Desk, ${user.name}. Ask for curated book discoveries, difficulty-matched tutorials, structured career reading paths, or tailored recommendations from the live AthenaLib archive.`
        : 'Welcome to the AthenaLib Reference Desk. Ask me to locate books across the archive, map out a study curriculum, or filter editions ready on shelf.',
      suggestedFollowUps: STARTER_PROMPTS.slice(0, 4),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const sendQuery = async (rawQuery: string) => {
    const query = rawQuery.trim();
    if (!query || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await api.post('/assistant/chat', { query });
      const data = res.data;
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        intent: data.intent,
        books: data.books || [],
        studyPlan: data.studyPlan || [],
        suggestedFollowUps: data.suggestedFollowUps || [],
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--hairline-rule)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
            AI LIBRARIAN ASSISTANT · REFERENCE &amp; STUDY GUIDANCE
          </p>
          <h1 className="mt-1.5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
            Ask the Archivist
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Natural-language catalog search, difficulty matching, and structured reading roadmaps
            grounded directly in AthenaLib holdings.
          </p>
        </div>

        <Link to="/catalog" className="swiss-btn-ghost h-9 gap-1.5 px-3 text-xs">
          <span>Full Catalog</span>
          <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Starter Prompt Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
          TRY ASKING:
        </span>
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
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
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  {msg.role === 'assistant' && (
                    <Sparkles strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--accent-olive)]" />
                  )}
                  {msg.role === 'user' ? 'SCHOLAR INQUIRY' : 'ATHENALIB LIBRARIAN'}
                </span>
                {msg.intent && (
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                    {msg.intent.replace('_', ' ')}
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
                {msg.text.replace(/\*\*/g, '')}
              </p>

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
                          {book.imageUrl ? (
                            <img
                              src={book.imageUrl}
                              alt={book.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[var(--ink-secondary)]/40">
                              <BookOpen strokeWidth={1.25} className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                            {book.category}
                          </span>
                          <h3 className="mt-0.5 line-clamp-2 font-serif text-lg leading-snug text-[var(--ink-primary)] group-hover:underline">
                            {book.title}
                          </h3>
                          <p className="truncate text-xs text-[var(--ink-secondary)]">
                            {book.author}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-[var(--hairline-rule)] pt-2.5 font-mono text-[10px]">
                        <span
                          className={
                            book.availableCopies > 0
                              ? 'text-[var(--accent-olive)]'
                              : 'text-[var(--ink-secondary)]'
                          }
                        >
                          {book.availableCopies > 0
                            ? `${book.availableCopies} AVAILABLE`
                            : 'WAITLIST OPEN'}
                        </span>
                        <span className="tabular-mono inline-flex items-center gap-1 text-[var(--ink-secondary)]">
                          <Star strokeWidth={1.25} className="h-3 w-3 fill-accent text-accent" />
                          {book.averageRating > 0 ? book.averageRating : 'New'}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {/* Suggested Follow-Ups */}
              {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && msg.id !== 'welcome' && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {msg.suggestedFollowUps.map((follow) => (
                    <button
                      key={follow}
                      type="button"
                      disabled={sending}
                      onClick={() => sendQuery(follow)}
                      className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-secondary)] underline underline-offset-4 hover:text-[var(--accent-olive)]"
                    >
                      → {follow}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="border-l-2 border-l-[var(--accent-olive)] pl-4 font-mono text-xs text-[var(--ink-secondary)]">
              Searching catalog indices and compiling recommendations...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Prompt Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(input);
          }}
          className="flex items-center gap-2 bg-surface/30 p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask e.g. 'I want beginner JavaScript books' or 'Backend developer study path'..."
            className="h-11 min-w-0 flex-1 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-4 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="athena-btn-primary h-11 gap-2 px-5 text-xs"
          >
            <Send strokeWidth={1.25} className="h-3.5 w-3.5" />
            Ask Librarian
          </button>
        </form>
      </div>
    </div>
  );
};
