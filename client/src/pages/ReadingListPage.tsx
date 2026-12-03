import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Book } from '../types';

interface ReadingListItem {
  id: string;
  bookId: string;
  createdAt: string;
  book: Book;
}

export const ReadingListPage: React.FC = () => {
  const [items, setItems] = useState<ReadingListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadList = async () => {
    try {
      const res = await api.get('/reading-list');
      setItems(res.data.items);
    } catch {
      toast.error('Failed to load reading list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleRemove = async (bookId: string) => {
    try {
      await api.delete(`/reading-list/${bookId}`);
      setItems((prev) => prev.filter((item) => item.bookId !== bookId));
      toast.success('Removed from reading list');
    } catch {
      toast.error('Failed to remove book');
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[var(--hairline-rule)] pb-5">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
          Saved Folios · <span className="tabular-mono">{items.length}</span> Volumes
        </p>
        <h1 className="mt-1.5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
          My Reading List
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Volumes bookmarked for future study and reference
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 border-l border-t border-[var(--hairline-rule)] md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-32 animate-pulse border-b border-r border-[var(--hairline-rule)] bg-surface/40"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="athena-card p-12 text-center">
          <Bookmark strokeWidth={1.25} className="mx-auto h-8 w-8 text-[var(--ink-secondary)]/50" />
          <h3 className="mt-3 font-serif text-2xl font-normal text-[var(--ink-primary)]">
            No volumes bookmarked in your reading ledger
          </h3>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Browse the catalog and bookmark titles you want to revisit later.
          </p>
          <Link to="/catalog" className="athena-btn-primary mt-5 h-10">
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 border-l border-t border-[var(--hairline-rule)] bg-[var(--canvas-primary)] md:grid-cols-2">
          {items.map(({ id, book, createdAt }) => (
            <div
              key={id}
              className="flex items-center gap-4 border-b border-r border-[var(--hairline-rule)] p-5 transition-colors duration-150 hover:bg-surface/40"
            >
              <div className="h-24 w-16 shrink-0 overflow-hidden border border-[var(--hairline-rule)] bg-surface/40">
                {book.imageUrl ? (
                  <img
                    src={book.imageUrl}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-[var(--ink-secondary)]/50">
                    <BookOpen strokeWidth={1.25} className="h-5 w-5" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  {book.category}
                </span>
                <Link
                  to={`/books/${book.id}`}
                  className="mt-0.5 block truncate font-serif text-xl font-normal leading-snug tracking-[-0.01em] text-[var(--ink-primary)] hover:underline"
                >
                  {book.title}
                </Link>
                <p className="text-xs text-[var(--ink-secondary)]">{book.author}</p>
                <p className="tabular-mono mt-1.5 font-mono text-[10px] text-[var(--ink-secondary)]/80">
                  Saved {new Date(createdAt).toLocaleDateString()}
                </p>
              </div>

              <button
                onClick={() => handleRemove(book.id)}
                className="swiss-btn-destructive h-8 w-8 p-0"
                title="Remove from Reading List"
                aria-label={`Remove ${book.title} from reading list`}
              >
                <Trash2 strokeWidth={1.25} className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};