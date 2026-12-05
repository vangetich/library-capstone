import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  GraduationCap,
  KeyRound,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Book } from '../../types';
import { FOCUS_RING } from '../landing/types';

interface DrawerMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  books?: Array<{
    id: string;
    title: string;
    author: string;
    category: string;
    callNumber?: string | null;
    availableCopies: number;
    totalCopies: number;
  }>;
  marginaliaMatches?: Array<{
    id: string;
    bookTitle: string;
    citation: string;
    note: string;
  }>;
  syllabusWeeks?: Array<{
    week: number;
    moduleTitle: string;
    priority: 'REQUIRED' | 'SUPPLEMENTAL';
    bookTitle: string;
    bookId: string;
  }>;
  sideDoorEdition?: {
    frictionType: string;
    lensLabel: string;
    entryTip: string;
    book: {
      id: string;
      title: string;
      author: string;
      category: string;
      callNumber?: string | null;
      availableCopies: number;
      totalCopies: number;
    };
  } | null;
}

interface LibrarianStudyDrawerProps {
  open: boolean;
  onClose: () => void;
  book: Pick<Book, 'id' | 'title' | 'author' | 'category' | 'era' | 'region' | 'callNumber'> | null;
  activeFolio?: { id: string; name: string } | null;
  initialPrompt?: string | null;
}

export const LibrarianStudyDrawer: React.FC<LibrarianStudyDrawerProps> = ({
  open,
  onClose,
  book,
  activeFolio = null,
  initialPrompt = null,
}) => {
  const [messages, setMessages] = useState<DrawerMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [comparativeSeminar, setComparativeSeminar] = useState<{
    unlocked: boolean;
    prompt: string | null;
    pillars: string[];
  }>({ unlocked: false, prompt: null, pillars: [] });
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    api
      .get('/scholar/pacing')
      .then((res) => {
        if (!active) return;
        const kc = res.data?.pacing?.commonplaceKeychain;
        if (kc?.comparativeSeminarUnlocked && kc?.comparativePrompt) {
          setComparativeSeminar({
            unlocked: true,
            prompt: kc.comparativePrompt,
            pillars: kc.distinctPillars || [],
          });
        }
      })
      .catch(() => {
        // Silent background check — never interrupt reading flow
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !book) return;
    setMessages([
      {
        id: `intro-${book.id}`,
        role: 'assistant',
        text: activeFolio
          ? `Study Companion ready for "${book.title}" inside folio "${activeFolio.name}". Ask about themes, companion works, or your saved marginalia notes.`
          : `Librarian AI Study Drawer ready for "${book.title}" by ${book.author} (${book.category}). Ask for companion works, historical context, or a 4-week study guide.`,
      },
    ]);
    setInput(initialPrompt || '');
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [open, book?.id, activeFolio?.id, initialPrompt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open || !book) return null;

  const scrollBottom = () => {
    window.setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 50);
  };

  const askAssistant = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || sending) return;

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: prompt }]);
    setInput('');
    setSending(true);
    scrollBottom();

    try {
      const res = await api.post('/assistant/chat', {
        query: prompt,
        bookId: book.id,
        ...(activeFolio?.id ? { folioId: activeFolio.id } : {}),
      });
      const data = res.data;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: String(data.reply || '').replace(/\*\*/g, ''),
          books: (data.books || []).slice(0, 4),
          marginaliaMatches: data.marginaliaMatches || [],
          sideDoorEdition: data.sideDoorEdition || null,
        },
      ]);
      scrollBottom();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Librarian AI unavailable');
    } finally {
      setSending(false);
    }
  };

  const buildMiniSyllabus = async () => {
    if (sending) return;
    const topic = `${book.category} ${book.title}`.slice(0, 120);
    setMessages((prev) => [
      ...prev,
      {
        id: `u-syl-${Date.now()}`,
        role: 'user',
        text: `Build a 4-week study syllabus anchored to "${book.title}"`,
      },
    ]);
    setSending(true);
    scrollBottom();

    try {
      const res = await api.post('/assistant/syllabus', { topic, weeks: 4 });
      const syl = res.data.syllabus;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-syl-${Date.now()}`,
          role: 'assistant',
          text: syl.summary,
          syllabusWeeks: (syl.weeks || []).map((w: any) => ({
            week: w.week,
            moduleTitle: w.moduleTitle,
            priority: w.priority,
            bookTitle: w.book.title,
            bookId: w.book.id,
          })),
        },
      ]);
      scrollBottom();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not generate study syllabus');
    } finally {
      setSending(false);
    }
  };

  const quickPrompts = [
    `Find companion works for ${book.title} in ${book.category}`,
    `Study path for ${book.category}${book.region ? ` (${book.region})` : ''}`,
    ...(activeFolio ? ['Review my marginalia notes in this folio'] : []),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`AI Study Drawer for ${book.title}`}
    >
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[1px] dark:bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="athena-drawer-enter relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[var(--hairline-rule)] bg-[var(--canvas-primary)] shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--hairline-rule)] px-5 py-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
              <Sparkles strokeWidth={1.5} className="h-3.5 w-3.5" />
              LIBRARIAN AI STUDY DRAWER
              {activeFolio ? ` · FOLIO SCOPED` : ''}
            </p>
            <h2 className="mt-1 truncate font-serif text-xl font-normal text-[var(--ink-primary)]">
              {book.title}
            </h2>
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
              {book.author}
              {book.callNumber ? ` · ${book.callNumber}` : ` · ${book.category}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Study Drawer"
            className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] ${FOCUS_RING}`}
          >
            <X strokeWidth={1.5} className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Actions Strip */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/45 px-5 py-3">
          {quickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              disabled={sending}
              onClick={() => askAssistant(p)}
              className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 py-1.5 font-mono text-[10px] text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-olive)] hover:text-[var(--accent-olive)] disabled:opacity-50"
            >
              {p.length > 44 ? `${p.slice(0, 44)}…` : p}
            </button>
          ))}
          <button
            type="button"
            disabled={sending}
            onClick={buildMiniSyllabus}
            className="inline-flex items-center gap-1 border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-olive)] hover:bg-[var(--accent-olive)] hover:text-[var(--canvas-primary)] disabled:opacity-50"
          >
            <GraduationCap strokeWidth={1.5} className="h-3 w-3" />
            4-Week Study Plan
          </button>
          {comparativeSeminar.unlocked && comparativeSeminar.prompt && (
            <button
              type="button"
              disabled={sending}
              onClick={() => askAssistant(comparativeSeminar.prompt!)}
              title={`Unlocked across ${comparativeSeminar.pillars.join(' & ')}`}
              className="inline-flex items-center gap-1 border border-[var(--accent-ochre)] bg-[var(--accent-ochre)]/10 px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-ochre)] hover:bg-[var(--accent-ochre)] hover:text-[var(--canvas-primary)] disabled:opacity-50"
            >
              <KeyRound strokeWidth={1.5} className="h-3 w-3" />
              Comparative Seminar
            </button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`space-y-3 ${
                msg.role === 'user'
                  ? 'ml-8 border-l-2 border-l-[var(--ink-primary)] bg-[var(--canvas-secondary)]/60 p-3'
                  : 'border-l-2 border-l-[var(--accent-olive)] pl-3.5'
              }`}
            >
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                {msg.role === 'user' ? 'YOUR QUESTION' : 'ARCHIVIST AI'}
              </p>
              <p className="text-xs leading-relaxed text-[var(--ink-primary)]">{msg.text}</p>

              {msg.syllabusWeeks && msg.syllabusWeeks.length > 0 && (
                <div className="space-y-1.5 border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/35 p-3">
                  <p className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                    <Compass strokeWidth={1.5} className="h-3 w-3" />
                    4-WEEK READING SEQUENCE
                  </p>
                  {msg.syllabusWeeks.map((w) => (
                    <Link
                      key={w.week}
                      to={`/books/${w.bookId}`}
                      onClick={onClose}
                      className="flex items-center justify-between gap-2 border-t border-[var(--hairline-rule)]/70 pt-1.5 text-xs hover:underline"
                    >
                      <span className="truncate text-[var(--ink-primary)]">
                        <strong className="font-mono text-[10px]">W{w.week}:</strong> {w.bookTitle}
                      </span>
                      <span className="shrink-0 font-mono text-[9px] text-[var(--accent-ochre)]">
                        {w.priority}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {msg.marginaliaMatches && msg.marginaliaMatches.length > 0 && (
                <div className="space-y-1.5 border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/35 p-3">
                  <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--accent-ochre)]">
                    YOUR SAVED MARGINALIA
                  </p>
                  {msg.marginaliaMatches.map((m) => (
                    <div key={m.id} className="text-xs">
                      <span className="font-mono text-[10px] text-[var(--ink-secondary)]">
                        {m.citation}:{' '}
                      </span>
                      <span className="text-[var(--ink-primary)]">{m.note}</span>
                    </div>
                  ))}
                </div>
              )}

              {msg.sideDoorEdition && (
                <div className="space-y-1.5 border border-[var(--accent-ochre)]/50 bg-[var(--accent-ochre)]/[0.06] p-3">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-[var(--accent-ochre)]">
                    <Compass strokeWidth={1.5} className="h-3 w-3" />
                    SIDE-DOOR EDITION · {msg.sideDoorEdition.lensLabel}
                  </p>
                  <Link
                    to={`/books/${msg.sideDoorEdition.book.id}`}
                    onClick={onClose}
                    className="flex items-center justify-between gap-2 text-xs hover:underline"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-serif text-sm text-[var(--ink-primary)]">
                        {msg.sideDoorEdition.book.title}
                      </p>
                      <p className="truncate font-mono text-[10px] text-[var(--ink-secondary)]">
                        {msg.sideDoorEdition.book.author}
                        {msg.sideDoorEdition.book.callNumber
                          ? ` · ${msg.sideDoorEdition.book.callNumber}`
                          : ` · ${msg.sideDoorEdition.book.category}`}
                      </p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ochre)]" />
                  </Link>
                  <p className="text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                    {msg.sideDoorEdition.entryTip}
                  </p>
                </div>
              )}

              {msg.books && msg.books.length > 0 && (
                <div className="space-y-1.5">
                  {msg.books.map((b) => (
                    <Link
                      key={b.id}
                      to={`/books/${b.id}`}
                      onClick={onClose}
                      className="flex items-center justify-between gap-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 py-2 text-xs transition-colors hover:border-[var(--ink-primary)]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-serif text-sm text-[var(--ink-primary)]">
                          {b.title}
                        </p>
                        <p className="truncate font-mono text-[10px] text-[var(--ink-secondary)]">
                          {b.author} · {b.callNumber || b.category}
                        </p>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Footer Input + Open Full Studio */}
        <div className="shrink-0 space-y-2.5 border-t border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/40 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant(input);
            }}
            className="flex gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder={`Ask about "${book.title}"...`}
              aria-label="Ask Librarian AI about this reading"
              className="athena-input h-11 flex-1 text-xs"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send study question"
              className="athena-btn-primary h-11 min-w-[44px] px-3.5"
            >
              <Send strokeWidth={1.5} className="h-4 w-4" />
            </button>
          </form>

          <div className="flex items-center justify-between text-[10px]">
            <span className="inline-flex items-center gap-1 font-mono uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
              <BookOpen strokeWidth={1.25} className="h-3 w-3" />
              4,650+ Indexed Works
            </span>
            <Link
              to="/assistant"
              onClick={onClose}
              className="inline-flex items-center gap-1 font-mono uppercase tracking-[0.1em] text-[var(--accent-olive)] hover:underline"
            >
              Open Full Librarian AI Studio
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
};
