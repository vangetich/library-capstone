import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Book } from '../types';
import { useAuth } from '../context/AuthContext';
import { FormField, Input, Select } from '../components/ui/FormControls';
import { SearchableFilterDropdown } from '../components/study/SearchableFilterDropdown';
import { BookCover } from '../components/ui/BookCover';
import { ErrorState } from '../components/ui/StateViews';
import { trackEvent, trackSearch } from '../utils/telemetry';

const FEATURED_COLLECTIONS = [
  { label: 'African Art', category: 'African Art' },
  { label: 'African History', category: 'African History' },
  { label: 'Ancient Culture', category: 'African Ancient Culture' },
  { label: 'African Music', category: 'African Music' },
  { label: 'Instruments', category: 'African Instruments' },
  { label: 'African Dance', category: 'African Dance' },
  { label: 'Languages', category: 'African Languages' },
  { label: 'Oral Traditions', category: 'African Oral Traditions' },
  { label: 'Classics', category: 'Classics' },
  { label: 'Philosophy', category: 'Philosophy' },
];

interface FacetOption {
  value: string;
  count: number;
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

const PAGE_SIZE = 24;

function buildPageWindow(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export const CatalogPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const gridTopRef = useRef<HTMLDivElement | null>(null);

  const [books, setBooks] = useState<Book[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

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
  const [selectedSort, setSelectedSort] = useState(() => searchParams.get('sort') || 'default');
  const [availableOnly, setAvailableOnly] = useState(
    () => searchParams.get('availableOnly') === 'true'
  );
  const [page, setPage] = useState(() => {
    const raw = Number.parseInt(searchParams.get('page') || '1', 10);
    return Number.isNaN(raw) || raw < 1 ? 1 : raw;
  });

  const [savedBookIds, setSavedBookIds] = useState<Set<string>>(new Set());
  const [recommendations, setRecommendations] = useState<
    Array<{
      bookId: string;
      score: number;
      reason: string;
      book: Book;
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [fetchingPage, setFetchingPage] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      setSavedBookIds(new Set());
      setRecommendations([]);
      return;
    }
    api
      .get('/reading-list')
      .then((res) => {
        const ids = new Set<string>(res.data.items.map((item: any) => item.bookId));
        setSavedBookIds(ids);
      })
      .catch(() => {});

    api
      .get('/recommendations?limit=4')
      .then((res) => setRecommendations(res.data.recommendations || []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      if (books.length === 0) {
        setLoading(true);
      } else {
        setFetchingPage(true);
      }
      try {
        setLoadError('');
        const filterParams: Record<string, string> = {};
        if (search.trim()) filterParams.search = search.trim();
        if (selectedCategory !== 'All') filterParams.category = selectedCategory;
        if (selectedEra !== 'All') filterParams.era = selectedEra;
        if (selectedRegion !== 'All') filterParams.region = selectedRegion;
        if (selectedTradition !== 'All') filterParams.literaryTradition = selectedTradition;
        if (availableOnly) filterParams.availableOnly = 'true';

        const urlParams: Record<string, string> = { ...filterParams };
        if (selectedSort !== 'default') urlParams.sort = selectedSort;
        if (page > 1) urlParams.page = String(page);
        setSearchParams(urlParams, { replace: true });

        const bookParams = {
          ...filterParams,
          ...(selectedSort !== 'default' ? { sort: selectedSort } : {}),
          page: String(page),
          limit: String(PAGE_SIZE),
        };

        const [booksRes, filtersRes] = await Promise.all([
          api.get('/books', { params: bookParams, signal: controller.signal }),
          api.get('/books/filters', { params: filterParams, signal: controller.signal }),
        ]);

        if (cancelled) return;

        const nextBooks: Book[] = booksRes.data.books || [];
        const nextPagination: PaginationMeta = booksRes.data.pagination || {
          page,
          limit: PAGE_SIZE,
          total: nextBooks.length,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: page > 1,
        };

        setBooks(nextBooks);
        setPagination(nextPagination);

        // Log anonymized search & discovery friction (zero-result queries, active facets)
        if (search.trim().length >= 2) {
          const activeFacet =
            selectedCategory !== 'All'
              ? `category:${selectedCategory}`
              : selectedEra !== 'All'
              ? `era:${selectedEra}`
              : selectedRegion !== 'All'
              ? `region:${selectedRegion}`
              : undefined;
          trackSearch(search.trim(), nextPagination.total, 'CATALOG', activeFacet);
        }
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
      } catch (err: any) {
        if (cancelled || err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
        setLoadError('Unable to reach the catalog server. Please retry.');
        toast.error('Failed to load catalog');
      } finally {
        if (!cancelled) {
          setLoading(false);
          setFetchingPage(false);
        }
      }
    }, 200);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [
    search,
    selectedCategory,
    selectedEra,
    selectedRegion,
    selectedTradition,
    selectedSort,
    availableOnly,
    page,
    reloadTick,
    setSearchParams,
  ]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setPage(1);
    if (cat !== 'All') {
      trackEvent('FILTER_USE', `category:${cat}`);
    }
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > pagination.totalPages || nextPage === page) return;
    setPage(nextPage);
    gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
    selectedTradition !== 'All' ||
    availableOnly ||
    selectedSort !== 'default';

  const resetAllFilters = () => {
    setSearch('');
    setSelectedCategory('All');
    setSelectedEra('All');
    setSelectedRegion('All');
    setSelectedTradition('All');
    setSelectedSort('default');
    setAvailableOnly(false);
    setPage(1);
  };

  const activeChips: Array<{ label: string; onClear: () => void }> = [];
  if (search.trim()) {
    activeChips.push({ label: `Query: "${search.trim()}"`, onClear: () => handleSearchChange('') });
  }
  if (selectedCategory !== 'All') {
    activeChips.push({
      label: `Category: ${selectedCategory}`,
      onClear: () => handleCategoryChange('All'),
    });
  }
  if (selectedEra !== 'All') {
    activeChips.push({
      label: `Era: ${selectedEra}`,
      onClear: () => {
        setSelectedEra('All');
        setPage(1);
      },
    });
  }
  if (selectedRegion !== 'All') {
    activeChips.push({
      label: `Region: ${selectedRegion}`,
      onClear: () => {
        setSelectedRegion('All');
        setPage(1);
      },
    });
  }
  if (selectedTradition !== 'All') {
    activeChips.push({
      label: `Tradition: ${selectedTradition}`,
      onClear: () => {
        setSelectedTradition('All');
        setPage(1);
      },
    });
  }
  if (availableOnly) {
    activeChips.push({
      label: 'On Shelf Only',
      onClear: () => {
        setAvailableOnly(false);
        setPage(1);
      },
    });
  }

  const hasRoadmapFilters =
    eras.length > 0 || regions.length > 0 || traditions.length > 0 || hasActiveFilters;

  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(pagination.total, pagination.page * pagination.limit);
  const pageWindow = buildPageWindow(pagination.page, pagination.totalPages);

  return (
    <div className="space-y-6">
      {/* Editorial Header & Search */}
      <div className="flex flex-col gap-5 border-b border-[var(--hairline-rule)] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="swiss-index text-accent dark:text-accent-dark">
            CURATED ARCHIVE ·{' '}
            <span className="tabular-mono">
              {pagination.total > 0 ? `${pagination.total.toLocaleString()} VOLUMES` : 'INDEX'}
            </span>
          </p>
          <h1 className="mt-1.5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)] sm:text-5xl">
            Library Catalog
          </h1>
          <p className="mt-2 font-sans text-sm text-[var(--ink-secondary)]">
            Server-indexed search across classical editions, African art, history, music,
            instruments, dance, ancient culture, languages, philosophy, science, and design.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center md:w-auto">
          <FormField
            label="Search catalog"
            htmlFor="catalogSearch"
            srOnlyLabel
            className="w-full sm:w-80"
          >
            <Input
              id="catalogSearch"
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search title, author, or ISBN..."
              leftIcon={<Search strokeWidth={1.25} className="h-4 w-4" />}
            />
          </FormField>

          <button
            type="button"
            onClick={() => {
              setAvailableOnly((prev) => !prev);
              setPage(1);
            }}
            aria-pressed={availableOnly}
            className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 border px-3.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 ${
              availableOnly
                ? 'border-[var(--accent-olive)] bg-[var(--accent-olive)] text-[var(--canvas-primary)]'
                : 'border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <span
              className={`inline-block h-1.5 w-1.5 ${
                availableOnly
                  ? 'bg-[var(--canvas-primary)]'
                  : 'border border-[var(--ink-secondary)]'
              }`}
            />
            On Shelf
          </button>
        </div>
      </div>

      {/* Personalized "Recommended For You" Shelf (Authenticated Default View) */}
      {user && !hasActiveFilters && page === 1 && recommendations.length > 0 && (
        <section
          aria-label="Recommended For You"
          className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline-rule)] px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
                RECOMMENDED FOR YOU
              </span>
              <span className="hidden font-mono text-[10px] text-[var(--ink-secondary)] sm:inline">
                CURATED FROM YOUR READING LIST, LOANS &amp; PEER SCHOLARS
              </span>
            </div>
            <Link
              to="/scholar"
              className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              USER PORTAL →
            </Link>
          </div>
          <div className="grid grid-cols-1 divide-y divide-[var(--hairline-rule)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {recommendations.map((rec) => (
              <Link
                key={rec.bookId}
                to={`/books/${rec.book.id}`}
                className="group flex flex-col justify-between p-4 transition-colors hover:bg-surface/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      {rec.book.category}
                    </span>
                    <span className="tabular-mono font-mono text-[10px] font-medium text-[var(--accent-olive)]">
                      {Math.round(rec.score)}%
                    </span>
                  </div>
                  <h2 className="mt-1.5 line-clamp-1 font-serif text-lg font-normal text-[var(--ink-primary)] group-hover:underline">
                    {rec.book.title}
                  </h2>
                  <p className="truncate text-xs text-[var(--ink-secondary)]">{rec.book.author}</p>
                </div>
                <p className="mt-2.5 line-clamp-1 border-t border-[var(--hairline-rule)] pt-2 font-mono text-[10px] text-[var(--ink-secondary)]">
                  {rec.reason}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Collections Quick-Entry Strip */}
      <section aria-label="Featured Collections" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            Featured Collections · African Heritage &amp; World Classics
          </p>
          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => handleCategoryChange('All')}
              className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-olive)] hover:underline"
            >
              All Collections
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {FEATURED_COLLECTIONS.map((col) => {
            const active = selectedCategory === col.category;
            return (
              <button
                key={col.category}
                type="button"
                aria-pressed={active}
                onClick={() => handleCategoryChange(active ? 'All' : col.category)}
                className={`min-h-[38px] border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                  active
                    ? 'border-[var(--accent-olive)] bg-[var(--accent-olive)] text-[var(--canvas-primary)]'
                    : 'border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-primary)] hover:border-[var(--ink-primary)]'
                }`}
              >
                {col.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Reading Roadmap & Sort Bar: Unified Searchable Dropdowns */}
      {hasRoadmapFilters && (
        <div className="border border-[var(--hairline-rule)] bg-surface/35 dark:bg-obsidian-surface/60">
          {/* Mobile Collapsible Header */}
          <div className="flex items-center justify-between px-4 py-2.5 sm:hidden">
            <span className="swiss-index">
              FILTERS &amp; SORT{' '}
              {hasActiveFilters ? `(${pagination.total.toLocaleString()} MATCHING)` : ''}
            </span>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="swiss-index min-h-[44px] border border-[var(--hairline-rule)] px-3.5 text-[var(--ink-primary)]"
            >
              {mobileFiltersOpen ? 'HIDE' : 'FILTERS'}
            </button>
          </div>

          {/* 4-Column Hairline Bar */}
          <div
            className={`${
              mobileFiltersOpen ? 'grid' : 'hidden'
            } grid-cols-1 divide-y divide-[var(--hairline-rule)] border-t border-[var(--hairline-rule)] sm:grid sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:border-t-0 lg:grid-cols-4`}
          >
            <div className="p-3">
              <SearchableFilterDropdown
                id="filterEra"
                label="Era"
                allLabel="All Eras"
                options={eras}
                value={selectedEra}
                onChange={(val) => {
                  setSelectedEra(val);
                  setPage(1);
                }}
              />
            </div>

            <div className="p-3">
              <SearchableFilterDropdown
                id="filterRegion"
                label="Region"
                allLabel="All Regions"
                options={regions}
                value={selectedRegion}
                onChange={(val) => {
                  setSelectedRegion(val);
                  setPage(1);
                }}
              />
            </div>

            <div className="p-3">
              <SearchableFilterDropdown
                id="filterTradition"
                label="Literary Tradition"
                allLabel="All Traditions"
                options={traditions}
                value={selectedTradition}
                onChange={(val) => {
                  setSelectedTradition(val);
                  setPage(1);
                }}
              />
            </div>

            <div className="p-3">
              <FormField label="Sort Order" htmlFor="catalogSort">
                <Select
                  id="catalogSort"
                  value={selectedSort}
                  onChange={(e) => {
                    setSelectedSort(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="default">Recently Cataloged</option>
                  <option value="title_asc">Title (A → Z)</option>
                  <option value="title_desc">Title (Z → A)</option>
                  <option value="author">Author (A → Z)</option>
                  <option value="year_asc">Publication Year (Oldest)</option>
                  <option value="year_desc">Publication Year (Newest)</option>
                </Select>
              </FormField>
            </div>
          </div>

          {/* Active Filter Chips & Reset Strip */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline-rule)] px-4 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {activeChips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.onClear}
                    className="inline-flex items-center gap-1.5 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-primary)] transition-colors hover:border-[var(--ink-primary)]"
                  >
                    <span>{chip.label}</span>
                    <X strokeWidth={1.25} className="h-3 w-3 text-[var(--ink-secondary)]" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={resetAllFilters}
                className="swiss-index inline-flex items-center gap-1.5 text-accent transition-colors hover:text-[var(--ink-primary)] dark:text-accent-dark"
              >
                <RotateCcw strokeWidth={1.25} className="h-3 w-3" />
                <span>Reset All</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Category Tab Strip (Single-Row Horizontally Scrollable, 1px Attic Olive Active Underline) */}
      <div
        ref={gridTopRef}
        className="flex gap-6 overflow-x-auto whitespace-nowrap border-b border-[var(--hairline-rule)] pb-0"
      >
        {['All', ...categories].map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryChange(cat)}
            className={`swiss-index shrink-0 pb-2.5 transition-colors ${
              selectedCategory === cat
                ? 'border-b border-[var(--accent-olive)] text-[var(--ink-primary)]'
                : 'border-b border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results Telemetry & Subtle Fetch Progress Line */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
          <span className="tabular-mono">
            {loading
              ? 'QUERYING ARCHIVE...'
              : `SHOWING ${rangeStart.toLocaleString()}–${rangeEnd.toLocaleString()} OF ${pagination.total.toLocaleString()} VOLUMES`}
          </span>
          {!loading && pagination.totalPages > 1 && (
            <span className="tabular-mono">
              PAGE {pagination.page} / {pagination.totalPages}
            </span>
          )}
        </div>
        <div className="h-[1px] w-full overflow-hidden bg-transparent">
          {fetchingPage && (
            <div className="h-full w-full animate-pulse bg-[var(--accent-olive)]" />
          )}
        </div>
      </div>

      {/* Exposed Hairline Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 border-l border-t border-[var(--hairline-rule)] sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="h-96 animate-pulse border-b border-r border-[var(--hairline-rule)] bg-surface/40 dark:bg-obsidian-surface"
            />
          ))}
        </div>
      ) : loadError ? (
        <ErrorState
          title="Catalog Temporarily Unavailable"
          message={loadError}
          onRetry={() => setReloadTick((t) => t + 1)}
        />
      ) : books.length === 0 ? (
        <div className="border border-[var(--hairline-rule)] bg-surface/35 p-12 text-center dark:bg-obsidian-surface/60">
          <p className="swiss-index">NO VOLUMES FOUND IN THIS LEDGER</p>
          <p className="mt-2 font-sans text-sm text-[var(--ink-secondary)]">
            Try adjusting your search query, availability filter, or taxonomy selection.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="swiss-btn-ghost mt-5 h-10"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-1 border-l border-t border-[var(--hairline-rule)] transition-opacity duration-150 sm:grid-cols-2 lg:grid-cols-4 ${
              fetchingPage ? 'opacity-60' : 'opacity-100'
            }`}
          >
            {books.map((book) => {
              const isAvailable = book.availableCopies > 0;
              const isSaved = savedBookIds.has(book.id);
              const isNewEntry = !book.averageRating;
              const footerLine =
                [book.era, book.region].filter(Boolean).join(' · ') ||
                book.literaryTradition ||
                book.isbn;

              return (
                <Link
                  key={book.id}
                  to={`/books/${book.id}`}
                  className="group flex flex-col justify-between border-b border-r border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-5 transition-colors duration-150 hover:bg-surface/60 dark:hover:bg-white/[0.03]"
                >
                  <div>
                    {/* Top Hairline Metadata Strip */}
                    <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--hairline-rule)]/80 pb-2.5">
                      <span className="tabular-mono inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-primary)]">
                        <span
                          className={`inline-block h-1.5 w-1.5 ${
                            isAvailable
                              ? 'bg-[var(--accent-olive)]'
                              : 'border border-[var(--ink-secondary)]'
                          }`}
                        />
                        {book.availableCopies} AVAIL.
                      </span>

                      <span className="swiss-index truncate text-right">
                        {book.category}
                        {isNewEntry && (
                          <span className="text-accent dark:text-accent-dark"> · NEW</span>
                        )}
                      </span>
                    </div>

                    {/* Sharp 0px Aspect-[2/3] Cover Plate or Warm Archival Plate */}
                    <div className="mb-4 aspect-[2/3] w-full overflow-hidden border border-[var(--hairline-rule)] bg-surface dark:bg-obsidian-surface">
                      <BookCover
                        src={book.imageUrl}
                        alt={book.title}
                        category={book.category}
                        imgClassName="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        iconSize="lg"
                      />
                    </div>

                    {/* Quiet Bibliographic Title & Author */}
                    <h2 className="line-clamp-2 font-serif text-xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)] transition-colors duration-150 group-hover:text-accent dark:group-hover:text-accent-dark">
                      {book.title}
                    </h2>
                    <p className="mt-1 truncate font-sans text-xs text-[var(--ink-secondary)]">
                      {book.author}
                      {book.publicationYear ? ` · ${book.publicationYear}` : ''}
                    </p>
                  </div>

                  {/* Single Hairline Footer Line + Bookmark + Subtle 2px Arrow Shift */}
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--hairline-rule)] pt-3">
                    <span className="truncate font-sans text-[11px] text-[var(--ink-secondary)]">
                      {footerLine}
                    </span>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleReadingList(book.id);
                        }}
                        title={isSaved ? 'Remove from Reading List' : 'Save to Reading List'}
                        aria-label={isSaved ? 'Remove from Reading List' : 'Save to Reading List'}
                        className={`p-0.5 transition-colors ${
                          isSaved
                            ? 'text-accent dark:text-accent-dark'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck strokeWidth={1.25} className="h-3.5 w-3.5" />
                        ) : (
                          <Bookmark strokeWidth={1.25} className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <ArrowRight
                        strokeWidth={1.25}
                        className="h-3.5 w-3.5 text-[var(--ink-secondary)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-accent dark:group-hover:text-accent-dark"
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Swiss Archival Server-Side Pagination Bar */}
          {pagination.totalPages > 1 && (
            <nav
              aria-label="Catalog pagination"
              className="flex flex-col items-center justify-between gap-4 border-t border-[var(--hairline-rule)] pt-6 sm:flex-row"
            >
              <button
                type="button"
                disabled={!pagination.hasPrevPage || fetchingPage}
                onClick={() => handlePageChange(pagination.page - 1)}
                className="swiss-btn-ghost h-10 gap-2 px-4 disabled:opacity-40"
              >
                <ArrowLeft strokeWidth={1.25} className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {pageWindow.map((entry, idx) =>
                  entry === 'ellipsis' ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-2 font-mono text-xs text-[var(--ink-secondary)]"
                    >
                      ···
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      disabled={fetchingPage}
                      onClick={() => handlePageChange(entry)}
                      aria-current={entry === pagination.page ? 'page' : undefined}
                      className={`tabular-mono h-10 min-w-[40px] border px-2.5 font-mono text-xs transition-colors duration-150 ${
                        entry === pagination.page
                          ? 'border-[var(--accent-olive)] bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                          : 'border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {entry}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                disabled={!pagination.hasNextPage || fetchingPage}
                onClick={() => handlePageChange(pagination.page + 1)}
                className="swiss-btn-ghost h-10 gap-2 px-4 disabled:opacity-40"
              >
                <span>Next</span>
                <ArrowRight strokeWidth={1.25} className="h-3.5 w-3.5" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
};
