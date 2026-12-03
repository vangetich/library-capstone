import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Bookmark, BookmarkCheck, Star, BookOpen, Globe2, Compass, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Book } from '../types';
import { useAuth } from '../context/AuthContext';
import { FormField, Input, Select } from '../components/ui/FormControls';

interface FacetOption {
  value: string;
  count: number;
}

const PAGE_SIZE = 24;

export const CatalogPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [eras, setEras] = useState<FacetOption[]>([]);
  const [regions, setRegions] = useState<FacetOption[]>([]);
  const [traditions, setTraditions] = useState<FacetOption[]>([]);

  const [search, setSearch] = useState(
    () => searchParams.get('q') || searchParams.get('search') || ''
  );
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get('category') || 'All'
  );
  const [selectedEra, setSelectedEra] = useState(() => searchParams.get('era') || 'All');
  const [selectedRegion, setSelectedRegion] = useState(
    () => searchParams.get('region') || 'All'
  );
  const [selectedTradition, setSelectedTradition] = useState(
    () => searchParams.get('literaryTradition') || 'All'
  );
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [savedBookIds, setSavedBookIds] = useState<Set<string>>(new Set());
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setSavedBookIds(new Set());
      return;
    }
    api
      .get('/reading-list')
      .then((res) => {
        const ids = new Set<string>(res.data.items.map((item: any) => item.bookId));
        setSavedBookIds(ids);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params: Record<string, string> = {};
        if (search.trim()) params.search = search.trim();
        if (selectedCategory !== 'All') params.category = selectedCategory;
        if (selectedEra !== 'All') params.era = selectedEra;
        if (selectedRegion !== 'All') params.region = selectedRegion;
        if (selectedTradition !== 'All') params.literaryTradition = selectedTradition;

        setSearchParams(params, { replace: true });

        const [booksRes, filtersRes] = await Promise.all([
          api.get('/books', { params }),
          api.get('/books/filters', { params }),
        ]);

        setBooks(booksRes.data.books);
        setCategories(filtersRes.data.categories || []);
        setEras(
          filtersRes.data.facets?.eras ||
            (filtersRes.data.eras || []).map((v: string) => ({ value: v, count: 0 }))
        );
        setRegions(
          filtersRes.data.facets?.regions ||
            (filtersRes.data.regions || []).map((v: string) => ({ value: v, count: 0 }))
        );
        setTraditions(
          filtersRes.data.facets?.literaryTraditions ||
            (filtersRes.data.literaryTraditions || []).map((v: string) => ({ value: v, count: 0 }))
        );
        setVisibleCount(PAGE_SIZE);
      } catch {
        toast.error('Failed to load catalog');
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [search, selectedCategory, selectedEra, selectedRegion, selectedTradition, setSearchParams]);

  const toggleReadingList = async (bookId: string) => {
    if (!user) {
      toast.error('Please sign in to save books to your reading list');
      return;
    }

    const isSaved = savedBookIds.has(bookId);
    try {
      if (isSaved) {
        await api.delete(`/reading-list/${bookId}`);
        setSavedBookIds((prev) => {
          const next = new Set(prev);
          next.delete(bookId);
          return next;
        });
        toast.success('Removed from reading list');
      } else {
        await api.post('/reading-list', { bookId });
        setSavedBookIds((prev) => new Set(prev).add(bookId));
        toast.success('Added to reading list');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    selectedCategory !== 'All' ||
    selectedEra !== 'All' ||
    selectedRegion !== 'All' ||
    selectedTradition !== 'All';

  const resetAllFilters = () => {
    setSearch('');
    setSelectedCategory('All');
    setSelectedEra('All');
    setSelectedRegion('All');
    setSelectedTradition('All');
  };

  const hasRoadmapFilters =
    eras.length > 0 || regions.length > 0 || traditions.length > 0 || hasActiveFilters;
  const visibleBooks = books.slice(0, visibleCount);
  const remaining = Math.max(0, books.length - visibleBooks.length);

  return (
    <div className="space-y-7">
      {/* Editorial Header & Search */}
      <div className="flex flex-col gap-5 border-b border-stonehair/80 pb-6 md:flex-row md:items-end md:justify-between dark:border-obsidian-border">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-bronze dark:text-bronze-light">
            Curated Archive &amp; Reading Roadmap
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-ink sm:text-4xl dark:text-[#F5F1EA]">
            Library Catalog
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted dark:text-stone-400">
            Browse by era, region, literary tradition, or search across{' '}
            {books.length > 0 ? `${books.length} volumes` : 'our curated collection'}
          </p>
        </div>

        <FormField
          label="Search catalog"
          htmlFor="catalogSearch"
          srOnlyLabel
          className="w-full md:w-80"
        >
          <Input
            id="catalogSearch"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, author, or ISBN..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </FormField>
      </div>

      {/* Reading Roadmap Filters (Era, Region, Literary Tradition) */}
      {hasRoadmapFilters && (
        <div className="athena-card space-y-3 p-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Era" htmlFor="filterEra">
              <Select
                id="filterEra"
                value={selectedEra}
                onChange={(e) => setSelectedEra(e.target.value)}
              >
                <option value="All">All Eras</option>
                {eras.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.count > 0 ? `${opt.value} (${opt.count})` : opt.value}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Region" htmlFor="filterRegion">
              <Select
                id="filterRegion"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
              >
                <option value="All">All Regions</option>
                {regions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.count > 0 ? `${opt.value} (${opt.count})` : opt.value}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Literary Tradition" htmlFor="filterTradition">
              <Select
                id="filterTradition"
                value={selectedTradition}
                onChange={(e) => setSelectedTradition(e.target.value)}
              >
                <option value="All">All Traditions</option>
                {traditions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.count > 0 ? `${opt.value} (${opt.count})` : opt.value}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center justify-between border-t border-rule pt-3 text-xs dark:border-obsidian-border">
              <span className="tabular-mono text-ink-muted dark:text-[#9A958C]">
                Showing {books.length} matching volume{books.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 font-medium text-accent transition-colors hover:text-accent-hover dark:text-accent-dark"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', ...categories].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-all ${
              selectedCategory === cat
                ? 'bg-ink text-parchment shadow-sm dark:bg-bronze dark:text-obsidian'
                : 'border border-stonehair bg-white/75 text-ink-muted hover:border-bronze/50 hover:text-ink dark:border-obsidian-border dark:bg-obsidian-surface/80 dark:text-stone-300 dark:hover:border-bronze/50 dark:hover:text-[#F5F1EA]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Book Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-2xl border border-stonehair/60 bg-stone-200/60 dark:border-obsidian-border dark:bg-obsidian-surface"
            />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="athena-card p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-bronze/50 dark:text-bronze-light/40" />
          <h3 className="mt-3 font-serif text-xl font-semibold text-ink dark:text-[#F5F1EA]">
            No books found
          </h3>
          <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
            Try adjusting your search query or roadmap filters.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {visibleBooks.map((book) => {
              const isAvailable = book.availableCopies > 0;
              const isSaved = savedBookIds.has(book.id);
              const showImage = Boolean(book.imageUrl) && !brokenImages.has(book.id);

              return (
                <div
                  key={book.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-stonehair bg-white/90 shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-bronze/40 hover:shadow-md dark:border-obsidian-border dark:bg-obsidian-surface/90 dark:hover:border-bronze/40"
                >
                  <Link
                    to={`/books/${book.id}`}
                    className="relative h-52 w-full overflow-hidden bg-stone-100 dark:bg-obsidian"
                  >
                    {showImage ? (
                      <img
                        src={book.imageUrl}
                        alt={book.title}
                        loading="lazy"
                        onError={() =>
                          setBrokenImages((prev) => new Set(prev).add(book.id))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-bronze/40">
                        <BookOpen className="h-12 w-12" />
                      </div>
                    )}
                    <span
                      className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide shadow-sm backdrop-blur-sm ${
                        isAvailable
                          ? 'bg-emerald-950/80 text-emerald-100 dark:bg-emerald-900/90 dark:text-emerald-100'
                          : 'bg-rose-950/85 text-rose-100 dark:bg-rose-900/90 dark:text-rose-100'
                      }`}
                    >
                      {isAvailable ? `${book.availableCopies} Available` : 'Out of Stock'}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium uppercase tracking-wider text-bronze dark:text-bronze-light">
                        {book.category}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        {book.averageRating ? book.averageRating.toFixed(1) : 'New'}
                      </span>
                    </div>

                    <Link
                      to={`/books/${book.id}`}
                      className="mt-2 line-clamp-2 font-serif text-lg font-bold leading-snug text-ink transition-colors hover:text-bronze-dark dark:text-[#F5F1EA] dark:hover:text-bronze-light"
                    >
                      {book.title}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-ink-muted dark:text-stone-400">
                      {book.author}
                    </p>

                    {(book.era || book.region) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted dark:text-stone-400">
                        {book.era && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-parchment px-2 py-0.5 dark:bg-obsidian">
                            <Compass className="h-3 w-3 text-bronze dark:text-bronze-light" />
                            {book.era}
                          </span>
                        )}
                        {book.region && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-parchment px-2 py-0.5 dark:bg-obsidian">
                            <Globe2 className="h-3 w-3 text-bronze dark:text-bronze-light" />
                            {book.region}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <Link
                        to={`/books/${book.id}`}
                        className="flex-1 rounded-lg bg-ink py-2 text-center text-xs font-semibold text-parchment transition-colors hover:bg-bronze-dark dark:bg-bronze dark:text-obsidian dark:hover:bg-bronze-light"
                      >
                        View Details
                      </Link>
                      <button
                        onClick={() => toggleReadingList(book.id)}
                        title={isSaved ? 'Remove from Reading List' : 'Save to Reading List'}
                        className={`rounded-lg border p-2 transition-colors ${
                          isSaved
                            ? 'border-bronze/40 bg-bronze/10 text-bronze-dark dark:border-bronze/50 dark:bg-bronze/20 dark:text-bronze-light'
                            : 'border-stonehair text-ink-muted hover:border-bronze/40 hover:text-ink dark:border-obsidian-border dark:text-stone-400 dark:hover:border-bronze/40 dark:hover:text-[#F5F1EA]'
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="h-4 w-4" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {remaining > 0 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="rounded-xl border border-stonehair bg-white/85 px-6 py-2.5 text-sm font-semibold text-ink shadow-sm transition-colors hover:border-bronze hover:text-bronze-dark dark:border-obsidian-border dark:bg-obsidian-surface dark:text-[#F5F1EA] dark:hover:border-bronze-light dark:hover:text-bronze-light"
              >
                Load More Books ({remaining} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
