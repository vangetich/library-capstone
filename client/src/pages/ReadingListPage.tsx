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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Reading List</h1>
        <p className="text-sm text-slate-500">
          Books you have bookmarked for future reading ({items.length})
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            Your reading list is empty
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Browse the catalog and bookmark books you want to read later.
          </p>
          <Link
            to="/catalog"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map(({ id, book, createdAt }) => (
            <div
              key={id}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                {book.imageUrl ? (
                  <img
                    src={book.imageUrl}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-400">
                    <BookOpen className="h-6 w-6" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <span className="text-xs font-medium text-indigo-600">{book.category}</span>
                <Link
                  to={`/books/${book.id}`}
                  className="block truncate text-base font-bold text-slate-900 hover:text-indigo-600"
                >
                  {book.title}
                </Link>
                <p className="text-xs text-slate-500">{book.author}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Saved {new Date(createdAt).toLocaleDateString()}
                </p>
              </div>

              <button
                onClick={() => handleRemove(book.id)}
                className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                title="Remove from Reading List"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};