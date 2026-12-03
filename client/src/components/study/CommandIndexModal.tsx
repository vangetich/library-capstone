import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Book } from '../../types';
import { MarginaliaNote } from '../../types/classical';

interface CommandIndexModalProps {
  open: boolean;
  books: Book[];
  marginaliaMap: Record<string, MarginaliaNote[]>;
  initialQuery?: string;
  onClose: () => void;
  onSelectBook: (bookId: string, tab: 'EDITION' | 'MARGINALIA') => void;
  onClearAndShowAll: () => void;
}

export const CommandIndexModal: React.FC<CommandIndexModalProps> = ({
  open,
  books,
  marginaliaMap,
  initialQuery = '',
  onClose,
  onSelectBook,
  onClearAndShowAll,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery(initialQuery);
      setActiveIndex(0);
      window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 10);
    } else if (prevFocusRef.current) {
      prevFocusRef.current.focus();
      prevFocusRef.current = null;
    }
  }, [open, initialQuery]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? books
          .map((book) => {
            const notes = marginaliaMap[book.id] || [];
            const matchedNote = notes.find(
              (n) =>
                n.citation.toLowerCase().includes(q) || n.note.toLowerCase().includes(q)
            );
            const matchesCore =
              book.title.toLowerCase().includes(q) ||
              (book.originalTitle || '').toLowerCase().includes(q) ||
              book.author.toLowerCase().includes(q) ||
              (book.translator || '').toLowerCase().includes(q) ||
              (book.callNumber || '').toLowerCase().includes(q) ||
              book.isbn.toLowerCase().includes(q);
            if (!matchesCore && !matchedNote) return null;
            return { book, matchedCitation: matchedNote?.citation };
          })
          .filter(Boolean) as { book: Book; matchedCitation?: string }[]
      : books.slice(0, 7).map((book) => ({ book, matchedCitation: undefined }));

    return list.slice(0, 7);
  }, [books, marginaliaMap, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      onSelectBook(results[activeIndex].book.id, 'MARGINALIA');
      onClose();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      onSelectBook(results[activeIndex].book.id, 'MARGINALIA');
      onClose();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      onSelectBook(results[activeIndex].book.id, 'EDITION');
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Index Search"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/35 px-4 pt-[14vh] backdrop-blur-[1px] dark:bg-black/65"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[640px] border border-stone-300/80 bg-canvas dark:border-obsidian-border dark:bg-obsidian"
      >
        {/* Search Header */}
        <div className="relative flex h-12 items-center border-b border-stone-300/80 px-4 dark:border-obsidian-border">
          <Search
            strokeWidth={1.25}
            className="mr-3 h-4 w-4 shrink-0 text-ink-muted dark:text-[#9A958C]"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search call number, author, translator, original title, or citation..."
            className="h-full w-full bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none dark:text-[#F2EFE9] dark:placeholder:text-stone-500"
          />
          <button
            type="button"
            onClick={onClose}
            className="swiss-index ml-3 shrink-0 border border-stone-300/80 px-1.5 py-0.5 text-[10px] hover:border-ink hover:text-ink dark:border-obsidian-border"
          >
            ESC
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[360px] overflow-y-auto">
          {results.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-3 px-5 py-6 sm:flex-row sm:items-center">
              <p className="swiss-index">
                NO ARCHIVAL ENTRY FOR &ldquo;{query.trim().toUpperCase()}&rdquo;
              </p>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="swiss-index text-ink underline underline-offset-4 hover:text-accent dark:text-[#F2EFE9]"
                >
                  Clear Query
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAndShowAll();
                    onClose();
                  }}
                  className="swiss-index inline-flex items-center gap-1 text-accent hover:text-ink dark:text-accent-dark"
                >
                  <span>View All Works</span>
                  <ArrowRight strokeWidth={1.25} className="h-3 w-3" />
                </button>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-stone-300/80 dark:divide-obsidian-border">
              {results.map(({ book, matchedCitation }, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={book.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onSelectBook(book.id, 'EDITION');
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between border-l-2 px-4 py-3 text-left transition-colors duration-100 ${
                        isSelected
                          ? 'border-accent bg-surface/70 dark:border-accent-dark dark:bg-white/[0.04]'
                          : 'border-transparent hover:bg-surface/40'
                      }`}
                    >
                      <div className="flex min-w-0 items-baseline gap-4">
                        <span className="tabular-mono w-24 shrink-0 text-[11px] text-ink-muted dark:text-[#9A958C]">
                          {book.callNumber || book.isbn}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-serif text-lg leading-[1.15] text-ink dark:text-[#F2EFE9]">
                            {book.title}
                          </p>
                          <p className="truncate text-xs text-ink-muted dark:text-[#9A958C]">
                            {book.author}
                            {book.translator ? ` · tr. ${book.translator}` : ''}
                          </p>
                        </div>
                      </div>

                      {matchedCitation && (
                        <span className="tabular-mono ml-3 shrink-0 border border-stone-300/80 px-1.5 py-0.5 text-[10px] text-accent dark:border-obsidian-border dark:text-accent-dark">
                          {matchedCitation}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Monospace Keyboard Hints */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-stone-300/80 bg-surface/50 px-4 py-2 dark:border-obsidian-border dark:bg-obsidian-surface">
          <span className="tabular-mono text-[10px] text-ink-muted dark:text-[#9A958C]">
            ↑↓ NAVIGATE
          </span>
          <span className="tabular-mono text-[10px] text-ink-muted dark:text-[#9A958C]">
            ↵ INSPECT EDITION
          </span>
          <span className="tabular-mono text-[10px] text-ink-muted dark:text-[#9A958C]">
            ⌘E / ⇧↵ ADD MARGINALIA
          </span>
          <span className="tabular-mono ml-auto text-[10px] text-ink-muted dark:text-[#9A958C]">
            ESC CLOSE
          </span>
        </div>
      </div>
    </div>
  );
};
