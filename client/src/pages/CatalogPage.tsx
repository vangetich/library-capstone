import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Bookmark, BookmarkCheck, RotateCcw, Search } from 'lucide-react';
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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
    <div className="space-y-6">
      {/* Editorial Header & Search */}
      <div className="flex flex-col gap-5 border-b border-rule pb-6 md:flex-row md:items-end md:justify-between dark:border-obsidian-border">
        <div>
          <p className="swiss-index text-accent dark:text-accent-dark">
            CURATED ARCHIVE · {books.length > 0 ? `${books.length} VOLUMES` : 'INDEX'}
          </p>
          <h1 className="mt-1.5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-ink sm:text-5xl dark:text-[#F2EFE9]">
            Library Catalog
          </h1>
          <p className="mt-2 font-sans text-sm text-ink-muted dark:text-[#9A958C]">
            Browse by era, region, and literary tradition across the full classical and modern
            collection.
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
            leftIcon={<Search strokeWidth={1.25} className="h-4 w-4" />}
          />
        </FormField>
      </div>

      {/* Reading Roadmap Filters: Exposed 3-Column 1px Hairline Bar on Desktop + Collapsible Toggle on Mobile */}
      {hasRoadmapFilters && (
        <div className="border border-rule bg-surface/35 dark:border-obsidian-border dark:bg-obsidian-surface/60">
          {/* Mobile Collapsible Header */}
          <div className="flex items-center justify-between px-4 py-2.5 sm:hidden">
            <span className="swiss-index">
              FILTERS {hasActiveFilters ? `(${books.length} MATCHING)` : ''}
            </span>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="swiss-index border border-rule px-2.5 py-1 text-ink dark:border-obsidian-border dark:text-[#F2EFE9]"
            >
              {mobileFiltersOpen ? 'HIDE' : 'FILTERS'}
            </button>
          </div>

          {/* 3-Column Hairline Bar */}
          <div
            className={`${
              mobileFiltersOpen ? 'grid' : 'hidden'
            } grid-cols-1 divide-y divide-rule border-t border-rule sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:border-t-0 dark:divide-obsidian-border dark:border-obsidian-border`}
          >
            <div className="p-3">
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
            </div>

            <div className="p-3">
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
            </div>

            <div className="p-3">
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
          </div>

          {hasActiveFilters && (
            <div className="flex items-center justify-between border-t border-rule px-4 py-2.5 text-xs dark:border-obsidian-border">
              <span className="tabular-mono text-[11px] text-ink-muted dark:text-[#9A958C]">
                {books.length} MATCHING VOLUME{books.length === 1 ? '' : 'S'}
              </span>
              <button
                type="button"
                onClick={resetAllFilters}
                className="swiss-index inline-flex items-center gap-1.5 text-accent transition-colors hover:text-ink dark:text-accent-dark dark:hover:text-[#F2EFE9]"
              >
                <RotateCcw strokeWidth={1.25} className="h-3 w-3" />
                <span>Reset Filters</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Category Tab Strip (Single-Row Horizontally Scrollable, 1px Attic Olive Active Underline) */}
      <div className="flex gap-6 overflow-x-auto whitespace-nowrap border-b border-rule pb-0 dark:border-obsidian-border">
        {['All', ...categories].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`swiss-index shrink-0 pb-2.5 transition-colors ${
              selectedCategory === cat
                ? 'border-b border-olive text-ink dark:border-accent-dark dark:text-[#F2EFE9]'
                : 'border-b border-transparent text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Exposed Hairline Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 border-l border-t border-rule sm:grid-cols-2 lg:grid-cols-4 dark:border-obsidian-border">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="h-96 animate-pulse border-b border-r border-rule bg-surface/40 dark:border-obsidian-border dark:bg-obsidian-surface"
            />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="border border-rule bg-surface/35 p-12 text-center dark:border-obsidian-border dark:bg-obsidian-surface/60">
          <p className="swiss-index">NO VOLUMES FOUND</p>
          <p className="mt-2 font-sans text-sm text-ink-muted dark:text-[#9A958C]">
            Try adjusting your search query or roadmap filters.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 border-l border-t border-rule sm:grid-cols-2 lg:grid-cols-4 dark:border-obsidian-border">
            {visibleBooks.map((book) => {
              const isAvailable = book.availableCopies > 0;
              const isSaved = savedBookIds.has(book.id);
              const showImage = Boolean(book.imageUrl) && !brokenImages.has(book.id);
              const isNewEntry = !book.averageRating;
              const footerLine =
                [book.era, book.region].filter(Boolean).join(' · ') ||
                book.literaryTradition ||
                book.isbn;

              return (
                <Link
                  key={book.id}
                  to={`/books/${book.id}`}
                  className="group flex flex-col justify-between border-b border-r border-rule bg-canvas p-5 transition-colors duration-150 hover:bg-surface/60 dark:border-obsidian-border dark:bg-obsidian dark:hover:bg-white/[0.03]"
                >
                  <div>
                    {/* Top Hairline Metadata Strip */}
                    <div className="mb-4 flex items-center justify-between gap-2 border-b border-rule/80 pb-2.5 dark:border-obsidian-border">
                      <span className="tabular-mono inline-flex items-center gap-1.5 text-[11px] font-medium text-ink dark:text-[#F2EFE9]">
                        <span
                          className={`inline-block h-1.5 w-1.5 ${
                            isAvailable
                              ? 'bg-olive dark:bg-olive-light'
                              : 'border border-ink-muted dark:border-[#9A958C]'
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
                    <div className="mb-4 aspect-[2/3] w-full overflow-hidden border border-rule bg-surface dark:border-obsidian-border dark:bg-obsidian-surface">
                      {showImage ? (
                        <img
                          src={book.imageUrl}
                          alt={book.title}
                          loading="lazy"
                          onError={() =>
                            setBrokenImages((prev) => new Set(prev).add(book.id))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center p-5 text-center">
                          <p className="line-clamp-3 font-serif text-xl font-normal leading-[1.12] tracking-[-0.015em] text-ink dark:text-[#F2EFE9]">
                            {book.title}
                          </p>
                          <p className="mt-2 font-sans text-xs text-ink-muted dark:text-[#9A958C]">
                            {book.author}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Quiet Bibliographic Title & Author */}
                    <h2 className="line-clamp-2 font-serif text-xl font-normal leading-[1.12] tracking-[-0.015em] text-ink transition-colors duration-150 group-hover:text-accent dark:text-[#F2EFE9] dark:group-hover:text-accent-dark">
                      {book.title}
                    </h2>
                    <p className="mt-1 truncate font-sans text-xs text-ink-muted dark:text-[#9A958C]">
                      {book.author}
                    </p>
                  </div>

                  {/* Single Hairline Footer Line + Bookmark + Subtle 2px Arrow Shift */}
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-rule pt-3 dark:border-obsidian-border">
                    <span className="truncate font-sans text-[11px] text-ink-muted dark:text-[#9A958C]">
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
                            : 'text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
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
                        className="h-3.5 w-3.5 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-accent dark:text-[#9A958C] dark:group-hover:text-accent-dark"
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {remaining > 0 && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="swiss-btn-ghost h-11 font-sans text-xs"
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
