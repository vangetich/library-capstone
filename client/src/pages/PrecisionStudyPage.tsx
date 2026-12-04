import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Book, BookSuggestion, SuggestionStatus } from '../types';
import { MarginaliaNote, ReadingStatus, StudyFolio } from '../types/classical';
import { useAuth } from '../context/AuthContext';
import { useSessionGuard } from '../context/SessionGuardContext';
import { AthenaBackdrop } from '../components/AthenaBackdrop';
import { StudyTopBar } from '../components/study/StudyTopBar';
import { CommandIndexModal } from '../components/study/CommandIndexModal';
import {
  ClassificationRail,
  ReadingStateKey,
  TraditionFilterKey,
} from '../components/study/ClassificationRail';
import { EditionInspector, InspectorTab } from '../components/study/EditionInspector';
import { FormField, Input, Select, Textarea } from '../components/ui/FormControls';

interface FacetOption {
  value: string;
  count: number;
}

const PAGE_SIZE = 30;
const STATUS_KEY = 'athena_scholarly_statuses';
const PROGRESS_KEY = 'athena_scholarly_progress';
const MARGINALIA_KEY = 'athena_scholarly_marginalia';
const FOLIOS_KEY = 'athena_scholarly_folios';

const SUGGESTION_STATUS_META: Record<
  SuggestionStatus,
  { label: string; borderClass: string; textClass: string }
> = {
  PENDING: {
    label: 'PENDING REVIEW',
    borderClass: 'border-[var(--hairline-rule)]',
    textClass: 'text-[var(--ink-secondary)]',
  },
  UNDER_CONSIDERATION: {
    label: 'UNDER CONSIDERATION',
    borderClass: 'border-[var(--accent-ochre)]',
    textClass: 'text-[var(--accent-ochre)]',
  },
  UPDATING_SOON: {
    label: 'UPDATING SOON',
    borderClass: 'border-[var(--accent-olive)]',
    textClass: 'text-[var(--accent-olive)]',
  },
  APPROVED: {
    label: 'APPROVED FOR ARCHIVE',
    borderClass: 'border-[var(--accent-olive)]',
    textClass: 'text-[var(--accent-olive)]',
  },
  DECLINED: {
    label: 'DECLINED',
    borderClass: 'border-[var(--accent-oxblood)]',
    textClass: 'text-[var(--accent-oxblood)]',
  },
};

const ERA_STRIP: { key: string; label: string }[] = [
  { key: 'All', label: 'ALL ERAS' },
  { key: 'Ancient World', label: 'ANCIENT WORLD' },
  { key: 'Medieval', label: 'MEDIEVAL' },
  { key: '19th Century', label: '19TH CENTURY' },
  { key: '20th Century', label: '20TH CENTURY' },
];

function loadStoredMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const PrecisionStudyPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const { beginIntentionalLogout, setUnsavedWork } = useSessionGuard();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [books, setBooks] = useState<Book[]>([]);
  const [totalArchiveCount, setTotalArchiveCount] = useState(0);
  const [serverPage, setServerPage] = useState(1);
  const [hasMoreServerPages, setHasMoreServerPages] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [eras, setEras] = useState<FacetOption[]>([]);
  const [regions, setRegions] = useState<FacetOption[]>([]);
  const [traditions, setTraditions] = useState<FacetOption[]>([]);
  const [savedBookIds, setSavedBookIds] = useState<Set<string>>(new Set());
  const [onDeskBookIds, setOnDeskBookIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(
    () => searchParams.get('q') || searchParams.get('search') || ''
  );
  const [selectedEra, setSelectedEra] = useState(() => searchParams.get('era') || 'All');
  const [selectedRegion, setSelectedRegion] = useState(
    () => searchParams.get('region') || 'All'
  );
  const [selectedTradition, setSelectedTradition] = useState(
    () => searchParams.get('literaryTradition') || 'All'
  );
  const [railTradition, setRailTradition] = useState<TraditionFilterKey>('ALL');
  const [readingState, setReadingState] = useState<ReadingStateKey>('ALL');
  const [bilingualOnly, setBilingualOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'callNumber' | 'chronology' | 'author'>(
    'default'
  );

  // Tactile inspector + command palette state
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('EDITION');
  const [focusMarginaliaSignal, setFocusMarginaliaSignal] = useState(0);
  const [commandOpen, setCommandOpen] = useState(false);

  const [viewMode, setViewMode] = useState<'LEDGER' | 'ARCHIVAL_CARDS'>('LEDGER');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [railOpen, setRailOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [showAcquireModal, setShowAcquireModal] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );

  // Persisted scholarly state maps
  const [statusMap, setStatusMap] = useState<Record<string, ReadingStatus>>(() =>
    loadStoredMap<ReadingStatus>(STATUS_KEY)
  );
  const [progressMap, setProgressMap] = useState<Record<string, string>>(() =>
    loadStoredMap<string>(PROGRESS_KEY)
  );
  const [marginaliaMap, setMarginaliaMap] = useState<Record<string, MarginaliaNote[]>>(() =>
    loadStoredMap<MarginaliaNote[]>(MARGINALIA_KEY)
  );
  const [folios, setFolios] = useState<StudyFolio[]>(() => {
    try {
      const raw = localStorage.getItem(FOLIOS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [selectedFolioId, setSelectedFolioId] = useState<string | null>(null);
  const progressTimersRef = useRef<Record<string, number>>({});
  const [mySuggestions, setMySuggestions] = useState<BookSuggestion[]>([]);
  const [suggestionUnreadCount, setSuggestionUnreadCount] = useState(0);
  const [showSuggestionsDrawer, setShowSuggestionsDrawer] = useState(false);
  const [submittingSuggestion, setSubmittingSuggestion] = useState(false);
  const [showCancelAcquireConfirm, setShowCancelAcquireConfirm] = useState(false);

  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'Classics',
    era: 'Ancient World',
    region: 'Mediterranean & Greece',
    literaryTradition: 'Classical Greek Tradition',
    description: '',
    justification: '',
    totalCopies: 3,
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('athena_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('athena_theme', 'light');
    }
  }, [darkMode]);

  // Global keyboard shortcuts: ⌘K / `/` for Command Index, `[` for Rail, ⌘E for Marginalia
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName;
      const isEditing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(targetTag);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (!isEditing && e.key === '/') {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (!isEditing && e.key === '[') {
        e.preventDefault();
        setRailOpen((prev) => !prev);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e' && selectedBookId) {
        e.preventDefault();
        setInspectorTab('MARGINALIA');
        setFocusMarginaliaSignal((s) => s + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedBookId]);

  useEffect(() => {
    if (!user) {
      setSavedBookIds(new Set());
      setOnDeskBookIds(new Set());
      setStatusMap(loadStoredMap<ReadingStatus>(STATUS_KEY));
      setProgressMap(loadStoredMap<string>(PROGRESS_KEY));
      setMarginaliaMap(loadStoredMap<MarginaliaNote[]>(MARGINALIA_KEY));
      try {
        const raw = localStorage.getItem(FOLIOS_KEY);
        setFolios(raw ? JSON.parse(raw) : []);
      } catch {
        setFolios([]);
      }
      setSelectedFolioId(null);
      return;
    }

    api
      .get('/reading-list')
      .then((res) =>
        setSavedBookIds(new Set<string>(res.data.items.map((i: any) => i.bookId)))
      )
      .catch(() => {});

    api
      .get('/borrows/me')
      .then((res) => {
        const active = (res.data.requests || [])
          .filter((r: any) => r.status === 'PENDING' || r.status === 'APPROVED')
          .map((r: any) => r.bookId);
        setOnDeskBookIds(new Set<string>(active));
      })
      .catch(() => {});

    api
      .get('/study/snapshot')
      .then((res) => {
        setMarginaliaMap(res.data.marginaliaByBook || {});
        setStatusMap((res.data.statusByBook || {}) as Record<string, ReadingStatus>);
        setProgressMap(res.data.progressByBook || {});
        setFolios(res.data.folios || []);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params: Record<string, string> = { page: '1', limit: '100' };
        if (search.trim()) params.search = search.trim();
        if (selectedEra !== 'All') params.era = selectedEra;
        if (selectedRegion !== 'All') params.region = selectedRegion;
        if (selectedTradition !== 'All') params.literaryTradition = selectedTradition;
        if (bilingualOnly) params.bilingualOnly = 'true';
        if (sortBy !== 'default') params.sort = sortBy;

        const [booksRes, filtersRes] = await Promise.all([
          api.get('/books', { params }),
          api.get('/books/filters', { params }),
        ]);

        const loaded: Book[] = booksRes.data.books || [];
        setBooks(loaded);
        setTotalArchiveCount(
          booksRes.data.pagination?.total ?? (booksRes.data.books || []).length
        );
        setServerPage(1);
        setHasMoreServerPages(Boolean(booksRes.data.pagination?.hasNextPage));
        setEras(filtersRes.data.facets?.eras || []);
        setRegions(filtersRes.data.facets?.regions || []);
        setTraditions(filtersRes.data.facets?.literaryTraditions || []);
        setVisibleCount(PAGE_SIZE);

        const workParam = searchParams.get('work');
        if (workParam && !selectedBookId) {
          const match =
            loaded.find((b) => b.id === workParam) ||
            loaded.find((b) => b.title.toLowerCase().includes(workParam.toLowerCase()));
          if (match) setSelectedBookId(match.id);
        }
      } catch {
        toast.error('Failed to load archive');
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [search, selectedEra, selectedRegion, selectedTradition, bilingualOnly, sortBy]);

  // Ensure any volumes assigned to the active folio are loaded even if beyond the initial slice
  useEffect(() => {
    if (!selectedFolioId) return;
    const activeFolio = folios.find((f) => f.id === selectedFolioId);
    if (!activeFolio || activeFolio.bookIds.length === 0) return;

    const loadedIds = new Set(books.map((b) => b.id));
    const missingIds = activeFolio.bookIds.filter(
      (id) => !loadedIds.has(id) && !id.startsWith('local-')
    );
    if (missingIds.length === 0) return;

    Promise.all(
      missingIds.map((id) =>
        api
          .get(`/books/${id}`)
          .then((res) => res.data.book as Book)
          .catch(() => null)
      )
    ).then((fetched) => {
      const valid = fetched.filter((b): b is Book => Boolean(b));
      if (valid.length === 0) return;
      setBooks((prev) => {
        const existing = new Set(prev.map((b) => b.id));
        const toAdd = valid.filter((b) => !existing.has(b.id));
        return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
      });
    });
  }, [selectedFolioId, folios, books]);

  useEffect(() => {
    const next: Record<string, string> = {};
    if (search.trim()) next.q = search.trim();
    if (selectedEra !== 'All') next.era = selectedEra;
    if (selectedRegion !== 'All') next.region = selectedRegion;
    if (selectedTradition !== 'All') next.literaryTradition = selectedTradition;
    if (selectedBookId) next.work = selectedBookId;
    setSearchParams(next, { replace: true });
  }, [search, selectedEra, selectedRegion, selectedTradition, selectedBookId, setSearchParams]);

  const getBookStatus = (book: Book): ReadingStatus => {
    if (statusMap[book.id]) return statusMap[book.id];
    if (onDeskBookIds.has(book.id)) return 'On Desk';
    return book.availableCopies > 0 ? 'Shelved' : 'Reference';
  };

  const handleStatusChange = (bookId: string, status: ReadingStatus) => {
    setStatusMap((prev) => {
      const next = { ...prev, [bookId]: status };
      if (!user) localStorage.setItem(STATUS_KEY, JSON.stringify(next));
      return next;
    });

    if (user && !bookId.startsWith('local-')) {
      api.put(`/study/state/${bookId}`, { status }).catch(() => {
        toast.error('Failed to sync reading status');
      });
    }
  };

  const handleProgressChange = (bookId: string, progress: string) => {
    setProgressMap((prev) => {
      const next = { ...prev, [bookId]: progress };
      if (!user) localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      return next;
    });

    if (user && !bookId.startsWith('local-')) {
      if (progressTimersRef.current[bookId]) {
        window.clearTimeout(progressTimersRef.current[bookId]);
      }
      progressTimersRef.current[bookId] = window.setTimeout(() => {
        api.put(`/study/state/${bookId}`, { readingProgress: progress }).catch(() => {
          toast.error('Failed to sync reading progress');
        });
      }, 450);
    }
  };

  const handleAddMarginalia = async (bookId: string, citation: string, note: string) => {
    if (user && !bookId.startsWith('local-')) {
      try {
        const res = await api.post('/study/marginalia', { bookId, citation, note });
        const saved: MarginaliaNote = {
          id: res.data.note.id,
          citation: res.data.note.citation,
          note: res.data.note.note,
          createdAt: res.data.note.createdAt,
        };
        setMarginaliaMap((prev) => ({
          ...prev,
          [bookId]: [saved, ...(prev[bookId] || [])],
        }));
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Failed to save marginalia');
      }
      return;
    }

    const newEntry: MarginaliaNote = {
      id: `note-${Date.now()}`,
      citation,
      note,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setMarginaliaMap((prev) => {
      const next = { ...prev, [bookId]: [newEntry, ...(prev[bookId] || [])] };
      localStorage.setItem(MARGINALIA_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleDeleteMarginalia = async (bookId: string, noteId: string) => {
    const previousList = marginaliaMap[bookId] || [];
    setMarginaliaMap((prev) => {
      const filtered = (prev[bookId] || []).filter((n) => n.id !== noteId);
      const next = { ...prev, [bookId]: filtered };
      if (!user) localStorage.setItem(MARGINALIA_KEY, JSON.stringify(next));
      return next;
    });

    if (user && !bookId.startsWith('local-') && !noteId.startsWith('note-')) {
      try {
        await api.delete(`/study/marginalia/${noteId}`);
      } catch (err: any) {
        setMarginaliaMap((prev) => ({ ...prev, [bookId]: previousList }));
        toast.error(err.response?.data?.message || 'Failed to remove marginalia');
      }
    }
  };

  const handleCreateFolio = async (name: string) => {
    const clean = name.trim();
    if (!clean) return;

    if (user) {
      try {
        const res = await api.post('/study/folios', { name: clean });
        setFolios((prev) => [...prev, res.data.folio]);
        toast.success(`Folio "${clean}" created`);
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Failed to create folio');
      }
      return;
    }

    if (folios.some((f) => f.name.toLowerCase() === clean.toLowerCase())) {
      toast.error('A folio with this name already exists');
      return;
    }
    const localFolio: StudyFolio = {
      id: `folio-${Date.now()}`,
      name: clean,
      bookIds: [],
      createdAt: new Date().toISOString(),
    };
    setFolios((prev) => {
      const next = [...prev, localFolio];
      localStorage.setItem(FOLIOS_KEY, JSON.stringify(next));
      return next;
    });
    toast.success(`Folio "${clean}" created (local preview)`);
  };

  const handleDeleteFolio = async (folioId: string) => {
    const previous = folios;
    setFolios((prev) => {
      const next = prev.filter((f) => f.id !== folioId);
      if (!user) localStorage.setItem(FOLIOS_KEY, JSON.stringify(next));
      return next;
    });
    if (selectedFolioId === folioId) setSelectedFolioId(null);

    if (user && !folioId.startsWith('folio-')) {
      try {
        await api.delete(`/study/folios/${folioId}`);
        toast.success('Folio deleted');
      } catch (err: any) {
        setFolios(previous);
        toast.error(err.response?.data?.message || 'Failed to delete folio');
      }
    }
  };

  const handleToggleBookFolio = async (folioId: string, bookId: string) => {
    const target = folios.find((f) => f.id === folioId);
    if (!target) return;
    const isMember = target.bookIds.includes(bookId);

    setFolios((prev) => {
      const next = prev.map((f) => {
        if (f.id !== folioId) return f;
        const bookIds = isMember
          ? f.bookIds.filter((id) => id !== bookId)
          : [bookId, ...f.bookIds];
        return { ...f, bookIds };
      });
      if (!user) localStorage.setItem(FOLIOS_KEY, JSON.stringify(next));
      return next;
    });

    if (user && !folioId.startsWith('folio-') && !bookId.startsWith('local-')) {
      try {
        if (isMember) {
          await api.delete(`/study/folios/${folioId}/books/${bookId}`);
        } else {
          await api.post(`/study/folios/${folioId}/books`, { bookId });
        }
      } catch (err: any) {
        // Revert optimistic toggle
        setFolios((prev) =>
          prev.map((f) => (f.id === folioId ? target : f))
        );
        toast.error(err.response?.data?.message || 'Failed to update folio');
      }
    }
  };

  const handleSelectRailTradition = (key: TraditionFilterKey) => {
    setRailTradition(key);
    if (key === 'ALL') {
      setSelectedEra('All');
      setSelectedRegion('All');
      setSelectedTradition('All');
    } else if (key === 'HELLENIC') {
      setSelectedEra('All');
      setSelectedRegion('Mediterranean & Greece');
      setSelectedTradition('All');
    } else if (key === 'ROMAN') {
      setSelectedEra('All');
      setSelectedRegion('Mediterranean & Rome');
      setSelectedTradition('All');
    } else if (key === 'LATE_ANTIQUITY') {
      setSelectedEra('Ancient World');
      setSelectedRegion('All');
      setSelectedTradition('All');
    } else if (key === 'PATRISTIC_BYZANTINE') {
      setSelectedEra('All');
      setSelectedRegion('All');
      setSelectedTradition('Byzantine & Orthodox');
    }
  };

  const activeFolio = useMemo(
    () => (selectedFolioId ? folios.find((f) => f.id === selectedFolioId) || null : null),
    [selectedFolioId, folios]
  );

  const displayedBooks = useMemo(() => {
    const folioSet = activeFolio ? new Set(activeFolio.bookIds) : null;
    return books.filter((b) => {
      if (folioSet && !folioSet.has(b.id)) return false;
      if (readingState === 'CATALOGED') return b.availableCopies > 0;
      if (readingState === 'REFERENCE') return b.availableCopies === 0;
      if (readingState === 'ON_DESK') return getBookStatus(b) === 'On Desk';
      if (readingState === 'WISHLIST') return savedBookIds.has(b.id);
      return true;
    });
  }, [books, readingState, onDeskBookIds, savedBookIds, statusMap, activeFolio]);

  const visibleBooks = displayedBooks.slice(0, visibleCount);
  const remaining = Math.max(0, displayedBooks.length - visibleBooks.length);

  const toggleReadingList = async (bookId: string) => {
    if (!user) {
      toast.error('Please sign in to save books');
      navigate('/login');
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

  const fetchMySuggestions = async () => {
    if (!user) {
      setMySuggestions([]);
      setSuggestionUnreadCount(0);
      return;
    }
    try {
      const res = await api.get('/suggestions/me');
      setMySuggestions(res.data.suggestions || []);
      setSuggestionUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Ignore transient errors
    }
  };

  useEffect(() => {
    fetchMySuggestions();
    const onRefreshed = () => fetchMySuggestions();
    window.addEventListener('athena:session-refreshed', onRefreshed);
    return () => window.removeEventListener('athena:session-refreshed', onRefreshed);
  }, [user]);

  const handleOpenSuggestionsDrawer = async () => {
    if (!user) {
      toast.error('Please sign in to view your entry suggestions');
      navigate('/login');
      return;
    }
    setShowSuggestionsDrawer(true);
    await fetchMySuggestions();
    if (suggestionUnreadCount > 0) {
      try {
        await api.patch('/suggestions/me/read');
        setSuggestionUnreadCount(0);
      } catch {
        // Ignore read-mark errors
      }
    }
  };

  const handleAcquireSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to submit an entry suggestion');
      navigate('/login');
      return;
    }

    if (isAdmin) {
      try {
        const res = await api.post('/admin/books', {
          ...newBook,
          totalCopies: Number(newBook.totalCopies),
        });
        toast.success('Volume cataloged in archive');
        setShowAcquireModal(false);
        setSelectedBookId(res.data.book.id);
        setInspectorTab('EDITION');
        setSearch('');
        return;
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Failed to catalog volume');
        return;
      }
    }

    setSubmittingSuggestion(true);
    try {
      const res = await api.post('/suggestions', {
        title: newBook.title.trim(),
        author: newBook.author.trim(),
        isbn: newBook.isbn.trim() || undefined,
        category: newBook.category,
        era: newBook.era,
        region: newBook.region,
        literaryTradition: newBook.literaryTradition,
        description: newBook.description.trim() || undefined,
        justification: newBook.justification.trim() || undefined,
        requestedCopies: Number(newBook.totalCopies) || 1,
      });
      toast.success('Entry suggestion submitted for Librarian review');
      setShowAcquireModal(false);
      setNewBook((prev) => ({
        ...prev,
        title: '',
        author: '',
        isbn: '',
        description: '',
        justification: '',
        totalCopies: 1,
      }));
      await fetchMySuggestions();
      if (res.data?.suggestion) {
        setShowSuggestionsDrawer(true);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit entry suggestion');
    } finally {
      setSubmittingSuggestion(false);
    }
  };

  const isAcquireDirty = Boolean(
    showAcquireModal &&
      (newBook.title.trim() ||
        newBook.author.trim() ||
        newBook.isbn.trim() ||
        newBook.description.trim() ||
        newBook.justification.trim())
  );

  useEffect(() => {
    setUnsavedWork('precision-acquire-drawer', isAcquireDirty);
    return () => setUnsavedWork('precision-acquire-drawer', false);
  }, [isAcquireDirty, setUnsavedWork]);

  // Reset active entry/suggestion drawers cleanly whenever the session closes
  useEffect(() => {
    const resetSessionDrawers = () => {
      setShowAcquireModal(false);
      setShowCancelAcquireConfirm(false);
      setShowSuggestionsDrawer(false);
      setNewBook((prev) => ({
        ...prev,
        title: '',
        author: '',
        isbn: '',
        description: '',
        justification: '',
        totalCopies: 1,
      }));
    };

    if (!user) {
      resetSessionDrawers();
    }

    window.addEventListener('athena:session-closed', resetSessionDrawers);
    return () => window.removeEventListener('athena:session-closed', resetSessionDrawers);
  }, [user]);

  const requestCloseAcquireModal = () => {
    if (isAcquireDirty) {
      setShowCancelAcquireConfirm(true);
      return;
    }
    setShowCancelAcquireConfirm(false);
    setShowAcquireModal(false);
  };

  const resetAllFilters = () => {
    setSearch('');
    setSelectedEra('All');
    setSelectedRegion('All');
    setSelectedTradition('All');
    setRailTradition('ALL');
    setReadingState('ALL');
    setSelectedFolioId(null);
    setBilingualOnly(false);
    setSortBy('default');
  };

  const totalDisplayCount =
    readingState === 'ALL' && !activeFolio
      ? Math.max(displayedBooks.length, totalArchiveCount)
      : displayedBooks.length;

  const activeBreadcrumb = (() => {
    if (activeFolio)
      return `INDEX / FOLIO: "${activeFolio.name.toUpperCase()}" (${displayedBooks.length})`;
    if (search.trim())
      return `INDEX / SEARCH: "${search.trim().toUpperCase()}" (${totalDisplayCount.toLocaleString()})`;
    if (selectedEra !== 'All')
      return `INDEX / ${selectedEra.toUpperCase()} (${totalDisplayCount.toLocaleString()})`;
    if (selectedRegion !== 'All')
      return `INDEX / ${selectedRegion.toUpperCase()} (${totalDisplayCount.toLocaleString()})`;
    if (selectedTradition !== 'All')
      return `INDEX / ${selectedTradition.toUpperCase()} (${totalDisplayCount.toLocaleString()})`;
    return `INDEX / ALL WORKS (${totalDisplayCount.toLocaleString()})`;
  })();

  const handleLoadMoreVolumes = async () => {
    if (remaining > 0) {
      setVisibleCount((prev) => prev + PAGE_SIZE);
      return;
    }
    if (!hasMoreServerPages || loadingMore) return;
    setLoadingMore(true);
    try {
      const nextPage = serverPage + 1;
      const params: Record<string, string> = { page: String(nextPage), limit: '100' };
      if (search.trim()) params.search = search.trim();
      if (selectedEra !== 'All') params.era = selectedEra;
      if (selectedRegion !== 'All') params.region = selectedRegion;
      if (selectedTradition !== 'All') params.literaryTradition = selectedTradition;
      if (bilingualOnly) params.bilingualOnly = 'true';
      if (sortBy !== 'default') params.sort = sortBy;

      const res = await api.get('/books', { params });
      const moreBooks: Book[] = res.data.books || [];
      setBooks((prev) => {
        const seen = new Set(prev.map((b) => b.id));
        const uniqueMore = moreBooks.filter((b) => !seen.has(b.id));
        return [...prev, ...uniqueMore];
      });
      setServerPage(nextPage);
      setHasMoreServerPages(Boolean(res.data.pagination?.hasNextPage));
      setVisibleCount((prev) => prev + PAGE_SIZE);
    } catch {
      toast.error('Failed to load additional volumes');
    } finally {
      setLoadingMore(false);
    }
  };

  const hasFilters =
    Boolean(search.trim()) ||
    Boolean(selectedFolioId) ||
    selectedEra !== 'All' ||
    selectedRegion !== 'All' ||
    selectedTradition !== 'All' ||
    readingState !== 'ALL' ||
    bilingualOnly;

  const selectedBookObj = books.find((b) => b.id === selectedBookId) || null;

  const renderStatusDot = (book: Book) => {
    const st = getBookStatus(book);
    if (st === 'On Desk') {
      return (
        <span className="tabular-mono inline-flex items-center gap-1.5 text-[11px] text-accent dark:text-accent-dark">
          <span className="inline-block h-1.5 w-1.5 bg-accent dark:bg-accent-dark" />
          ON DESK
        </span>
      );
    }
    if (st === 'Reference' || book.availableCopies === 0) {
      return (
        <span className="tabular-mono inline-flex items-center gap-1.5 text-[11px] text-[#8C3B32] dark:text-[#D97C72]">
          <span className="inline-block h-1.5 w-1.5 border border-[#8C3B32] dark:border-[#D97C72]" />
          REFERENCE
        </span>
      );
    }
    return (
      <span className="tabular-mono inline-flex items-center gap-1.5 text-[11px] text-[#2F5D46] dark:text-[#6BAF8D]">
        <span className="inline-block h-1.5 w-1.5 bg-[#2F5D46] dark:bg-[#6BAF8D]" />
        {st === 'Completed' ? 'COMPLETED' : 'CATALOGED'}
      </span>
    );
  };

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-canvas text-ink dark:bg-obsidian dark:text-[#F2EFE9]">
      <AthenaBackdrop />

      <div className="relative z-10 flex h-full flex-col overflow-hidden">
        <StudyTopBar
          breadcrumb={activeBreadcrumb}
          search={search}
          onSearchChange={setSearch}
          onOpenCommandPalette={() => setCommandOpen(true)}
          railOpen={railOpen}
          onToggleRail={() => setRailOpen((prev) => !prev)}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((prev) => !prev)}
          isAuthenticated={Boolean(user)}
          isAdmin={isAdmin}
          onAcquireClick={() => {
            if (!user) {
              toast.error('Please sign in to submit an entry suggestion');
              navigate('/login');
              return;
            }
            setShowCancelAcquireConfirm(false);
            setShowAcquireModal(true);
          }}
          onLogout={() => beginIntentionalLogout('/login')}
          suggestionUnreadCount={suggestionUnreadCount}
          onOpenSuggestionsClick={user ? handleOpenSuggestionsDrawer : undefined}
        />

        {/* Three-Zone Workspace */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <ClassificationRail
            open={railOpen}
            onCloseMobile={() => setRailOpen(false)}
            activeTradition={railTradition}
            onSelectTradition={handleSelectRailTradition}
            activeState={readingState}
            onSelectState={setReadingState}
            folios={folios}
            activeFolioId={selectedFolioId}
            onSelectFolio={setSelectedFolioId}
            onCreateFolio={handleCreateFolio}
            onDeleteFolio={handleDeleteFolio}
            counts={{
              all: Math.max(books.length, totalArchiveCount),
              cataloged: books.filter((b) => b.availableCopies > 0).length,
              reference: books.filter((b) => b.availableCopies === 0).length,
              onDesk: onDeskBookIds.size,
              wishlist: savedBookIds.size,
            }}
            isAuthenticated={Boolean(user)}
            isAdmin={isAdmin}
            onLogout={() => beginIntentionalLogout('/login')}
          />

          {/* Primary Catalog Viewport */}
          <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
            {/* Faceted Controls Sub-Header */}
            <div className="sticky top-0 z-20 border-b border-stone-300/80 bg-canvas/95 px-5 py-3 backdrop-blur-sm dark:border-obsidian-border dark:bg-obsidian/95">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                  <FormField label="Era" htmlFor="studyEra">
                    <Select
                      id="studyEra"
                      value={selectedEra}
                      onChange={(e) => {
                        setRailTradition('ALL');
                        setSelectedEra(e.target.value);
                      }}
                    >
                      <option value="All">All Eras</option>
                      {eras.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value} ({opt.count})
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField label="Region" htmlFor="studyRegion">
                    <Select
                      id="studyRegion"
                      value={selectedRegion}
                      onChange={(e) => {
                        setRailTradition('ALL');
                        setSelectedRegion(e.target.value);
                      }}
                    >
                      <option value="All">All Regions</option>
                      {regions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value} ({opt.count})
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField label="Literary Tradition" htmlFor="studyTradition">
                    <Select
                      id="studyTradition"
                      value={selectedTradition}
                      onChange={(e) => {
                        setRailTradition('ALL');
                        setSelectedTradition(e.target.value);
                      }}
                    >
                      <option value="All">All Traditions</option>
                      {traditions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value} ({opt.count})
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>

                {/* View Mode Switch + Bilingual + Sort + Reset */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBilingualOnly((prev) => !prev)}
                    className={`swiss-index h-11 border px-3 transition-colors ${
                      bilingualOnly
                        ? 'border-accent bg-accent/15 text-accent dark:border-accent-dark dark:text-accent-dark'
                        : 'border-stone-300/80 text-ink-muted hover:text-ink dark:border-obsidian-border dark:text-[#9A958C]'
                    }`}
                  >
                    BILINGUAL
                  </button>

                  <div className="w-36">
                    <Select
                      aria-label="Sort catalog"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                    >
                      <option value="default">Sort: Recent</option>
                      <option value="callNumber">Sort: Call No.</option>
                      <option value="chronology">Sort: Chronology</option>
                      <option value="author">Sort: Author</option>
                    </Select>
                  </div>

                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="swiss-index inline-flex h-11 items-center border border-stone-300/80 px-3 text-accent hover:border-ink hover:text-ink dark:border-obsidian-border dark:text-accent-dark"
                    >
                      Reset
                    </button>
                  )}

                  <div className="flex h-11 border border-stone-300/80 dark:border-obsidian-border">
                    <button
                      type="button"
                      onClick={() => setViewMode('LEDGER')}
                      className={`swiss-index px-3 transition-colors ${
                        viewMode === 'LEDGER'
                          ? 'bg-ink text-canvas dark:bg-[#F2EFE9] dark:text-obsidian'
                          : 'text-ink-muted hover:text-ink dark:text-[#9A958C]'
                      }`}
                    >
                      LEDGER
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('ARCHIVAL_CARDS')}
                      className={`swiss-index border-l border-stone-300/80 px-3 transition-colors dark:border-obsidian-border ${
                        viewMode === 'ARCHIVAL_CARDS'
                          ? 'bg-ink text-canvas dark:bg-[#F2EFE9] dark:text-obsidian'
                          : 'text-ink-muted hover:text-ink dark:text-[#9A958C]'
                      }`}
                    >
                      CARDS
                    </button>
                  </div>
                </div>
              </div>

              {/* Text-Only Era Filter Strip with 1px Active Underline */}
              <div className="mt-3 flex flex-wrap items-center gap-5 border-t border-stone-300/80 pt-2.5 dark:border-obsidian-border">
                {ERA_STRIP.map((tab) => {
                  const active = selectedEra === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setRailTradition('ALL');
                        setSelectedEra(tab.key);
                      }}
                      className={`swiss-index pb-1 transition-colors duration-150 ${
                        active
                          ? 'border-b border-ink text-ink dark:border-[#F2EFE9] dark:text-[#F2EFE9]'
                          : 'border-b border-transparent text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Catalog Results */}
            <div className="flex-1">
              {loading ? (
                <div className="p-8 text-center">
                  <p className="swiss-index">QUERYING ARCHIVE...</p>
                </div>
              ) : displayedBooks.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="swiss-index">NO VOLUMES MATCH THIS CLASSIFICATION</p>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="swiss-btn-ghost mt-4 h-9 text-xs"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              ) : viewMode === 'LEDGER' ? (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-stone-300/80 bg-surface/50 dark:border-obsidian-border dark:bg-obsidian-surface/70">
                    <tr>
                      <th className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => setSortBy('callNumber')}
                          className={`swiss-index hover:text-ink dark:hover:text-[#F2EFE9] ${
                            sortBy === 'callNumber' ? 'text-accent dark:text-accent-dark' : ''
                          }`}
                        >
                          CALL NO. {sortBy === 'callNumber' ? '↑' : ''}
                        </button>
                      </th>
                      <th className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => setSortBy('author')}
                          className={`swiss-index hover:text-ink dark:hover:text-[#F2EFE9] ${
                            sortBy === 'author' ? 'text-accent dark:text-accent-dark' : ''
                          }`}
                        >
                          WORK &amp; AUTHOR {sortBy === 'author' ? '↑' : ''}
                        </button>
                      </th>
                      <th className="hidden px-5 py-3 md:table-cell">
                        <button
                          type="button"
                          onClick={() => setSortBy('chronology')}
                          className={`swiss-index hover:text-ink dark:hover:text-[#F2EFE9] ${
                            sortBy === 'chronology' ? 'text-accent dark:text-accent-dark' : ''
                          }`}
                        >
                          EDITION / TRANSLATOR {sortBy === 'chronology' ? '↑' : ''}
                        </button>
                      </th>
                      <th className="swiss-index px-5 py-3 text-right">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-300/80 dark:divide-obsidian-border">
                    {visibleBooks.map((book) => {
                      const active = selectedBookId === book.id;
                      return (
                        <tr
                          key={book.id}
                          tabIndex={0}
                          onClick={() => {
                            setSelectedBookId(book.id);
                            setInspectorTab('EDITION');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedBookId(book.id);
                              setInspectorTab('EDITION');
                            }
                          }}
                          className={`cursor-pointer transition-colors duration-150 focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent ${
                            active
                              ? 'border-l-2 border-l-accent bg-accent/10 dark:border-l-accent-dark dark:bg-accent-dark/15'
                              : 'hover:bg-surface/60 dark:hover:bg-white/[0.02]'
                          }`}
                        >
                          <td className="tabular-mono whitespace-nowrap px-5 py-4 text-xs text-ink-muted dark:text-[#9A958C]">
                            {book.callNumber || book.isbn}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-serif text-lg font-normal leading-[1.15] text-ink dark:text-[#F2EFE9]">
                              {book.title}
                            </p>
                            <p className="text-xs text-ink-muted dark:text-[#9A958C]">
                              {book.author}
                            </p>
                          </td>
                          <td className="hidden max-w-[34ch] truncate px-5 py-4 text-xs text-ink-muted md:table-cell dark:text-[#9A958C]">
                            {book.translator
                              ? `tr. ${book.translator}${book.publisher ? ` · ${book.publisher}` : ''}`
                              : [book.era, book.literaryTradition || book.category]
                                  .filter(Boolean)
                                  .join(' · ')}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            {renderStatusDot(book)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                /* ARCHIVAL CARDS VIEW (Shared 1px Swiss Grid) */
                <div className="grid grid-cols-1 border-b border-stone-300/80 sm:grid-cols-2 lg:grid-cols-3 dark:border-obsidian-border">
                  {visibleBooks.map((book) => {
                    const active = selectedBookId === book.id;
                    const isSaved = savedBookIds.has(book.id);
                    return (
                      <div
                        key={book.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setSelectedBookId(book.id);
                          setInspectorTab('EDITION');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedBookId(book.id);
                            setInspectorTab('EDITION');
                          }
                        }}
                        className={`flex cursor-pointer flex-col justify-between border-b border-r border-stone-300/80 p-5 text-left transition-colors duration-150 focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent dark:border-obsidian-border ${
                          active
                            ? 'border-l-2 border-l-accent bg-accent/10 dark:border-l-accent-dark dark:bg-accent-dark/15'
                            : 'hover:bg-surface/60 dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <div>
                          <div className="mb-4 flex items-center justify-between gap-2">
                            <span className="tabular-mono text-[11px] text-ink-muted dark:text-[#9A958C]">
                              {book.callNumber || book.isbn}
                            </span>
                            <div className="flex items-center gap-2.5">
                              {renderStatusDot(book)}
                              <button
                                type="button"
                                aria-label={
                                  isSaved ? 'Remove from reading list' : 'Save to reading list'
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleReadingList(book.id);
                                }}
                                className={`swiss-index text-[10px] transition-colors ${
                                  isSaved
                                    ? 'text-accent dark:text-accent-dark'
                                    : 'text-ink-muted hover:text-ink dark:text-[#9A958C]'
                                }`}
                              >
                                {isSaved ? 'SAVED' : 'SAVE'}
                              </button>
                            </div>
                          </div>

                          <p className="swiss-index">{book.era || book.category}</p>
                          <h3 className="mt-1.5 line-clamp-2 font-serif text-2xl font-normal leading-[1.12] tracking-[-0.02em] text-ink dark:text-[#F2EFE9]">
                            {book.title}
                          </h3>
                          {book.originalTitle && (
                            <p className="mt-0.5 font-serif text-sm italic text-accent dark:text-accent-dark">
                              {book.originalTitle}
                            </p>
                          )}
                          <p className="mt-1.5 text-xs text-ink-muted dark:text-[#9A958C]">
                            {book.author}
                          </p>
                        </div>

                        <div className="mt-5 border-t border-stone-300/80 pt-3 text-[11px] text-ink-muted dark:border-obsidian-border dark:text-[#9A958C]">
                          {book.translator
                            ? `tr. ${book.translator}${book.publisher ? ` · ${book.publisher}` : ''}`
                            : book.literaryTradition || book.category}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(remaining > 0 || hasMoreServerPages) && (
                <div className="border-t border-stone-300/80 p-5 text-center dark:border-obsidian-border">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={handleLoadMoreVolumes}
                    className="swiss-btn-ghost h-10 text-xs"
                  >
                    {loadingMore
                      ? 'Loading Volumes...'
                      : `Load More Volumes (${Math.max(
                          remaining,
                          totalArchiveCount - visibleBooks.length
                        ).toLocaleString()} remaining)`}
                  </button>
                </div>
              )}
            </div>
          </main>

          {/* Right Edition Inspector (420px) */}
          <EditionInspector
            bookId={selectedBookId}
            commandOpen={commandOpen}
            activeTab={inspectorTab}
            onTabChange={setInspectorTab}
            focusMarginaliaSignal={focusMarginaliaSignal}
            isSaved={selectedBookId ? savedBookIds.has(selectedBookId) : false}
            onToggleReadingList={toggleReadingList}
            readingStatus={selectedBookObj ? getBookStatus(selectedBookObj) : 'Shelved'}
            onStatusChange={handleStatusChange}
            readingProgress={
              selectedBookObj
                ? progressMap[selectedBookObj.id] ?? selectedBookObj.readingProgress ?? ''
                : ''
            }
            onProgressChange={handleProgressChange}
            marginalia={selectedBookId ? marginaliaMap[selectedBookId] || [] : []}
            onAddMarginalia={handleAddMarginalia}
            onDeleteMarginalia={handleDeleteMarginalia}
            folios={folios}
            onToggleBookFolio={handleToggleBookFolio}
            onCreateFolio={handleCreateFolio}
            isCloudSynced={Boolean(user)}
            onClose={() => setSelectedBookId(null)}
          />
        </div>
      </div>

      {/* ⌘K / `/` Command Index Palette */}
      <CommandIndexModal
        open={commandOpen}
        books={books}
        marginaliaMap={marginaliaMap}
        initialQuery={search}
        onClose={() => setCommandOpen(false)}
        onSelectBook={(id, tab) => {
          setSelectedBookId(id);
          setInspectorTab(tab);
          if (tab === 'MARGINALIA') {
            setFocusMarginaliaSignal((s) => s + 1);
          }
        }}
        onClearAndShowAll={resetAllFilters}
      />

      {/* + New Catalog Entry Slide-Over Drawer */}
      {showAcquireModal && (
        <div
          className="swiss-scrim archival-scrim-enter fixed inset-0 z-50 flex justify-end"
          onClick={requestCloseAcquireModal}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="New Catalog Entry"
            onClick={(e) => e.stopPropagation()}
            className="archival-drawer-enter flex h-full w-full max-w-md flex-col border-l border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-6"
          >
            <div className="mb-5 flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
              <span className="swiss-index">
                {isAdmin ? '+ NEW CATALOG ENTRY' : '+ SUGGEST NEW ENTRY · LIBRARIAN REVIEW'}
              </span>
              <button
                type="button"
                onClick={requestCloseAcquireModal}
                aria-label="Close entry drawer"
                className="flex h-7 w-7 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
              >
                <X strokeWidth={1.25} className="h-4 w-4" />
              </button>
            </div>
            {!isAdmin && (
              <p className="mb-4 border-l-2 border-[var(--accent-olive)] bg-[var(--canvas-secondary)]/60 px-3 py-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Suggestions enter the Curated Archive queue. The Librarian will review archival
                merit and send stage updates (Pending, Under Consideration, Updating Soon, or
                Approved) directly to your account.
              </p>
            )}
            <form
              onSubmit={handleAcquireSubmit}
              className="flex flex-1 flex-col justify-between overflow-y-auto"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Canonical Title" htmlFor="acqTitle" className="sm:col-span-2">
                  <Input
                    id="acqTitle"
                    required
                    value={newBook.title}
                    onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                    placeholder="e.g. Histories"
                  />
                </FormField>
                <FormField label="Author" htmlFor="acqAuthor">
                  <Input
                    id="acqAuthor"
                    required
                    value={newBook.author}
                    onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
                    placeholder="e.g. Herodotus"
                  />
                </FormField>
                <FormField label="ISBN / Call No." htmlFor="acqIsbn">
                  <Input
                    id="acqIsbn"
                    required={isAdmin}
                    value={newBook.isbn}
                    onChange={(e) => setNewBook({ ...newBook, isbn: e.target.value })}
                    placeholder="978-0140449082 (optional for suggestions)"
                  />
                </FormField>
                <FormField label="Era" htmlFor="acqEra">
                  <Select
                    id="acqEra"
                    value={newBook.era}
                    onChange={(e) => setNewBook({ ...newBook, era: e.target.value })}
                  >
                    <option value="Ancient World">Ancient World</option>
                    <option value="Medieval">Medieval</option>
                    <option value="19th Century">19th Century</option>
                    <option value="20th Century">20th Century</option>
                  </Select>
                </FormField>
                <FormField label={isAdmin ? 'Copies' : 'Requested Copies'} htmlFor="acqCopies">
                  <Input
                    id="acqCopies"
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={newBook.totalCopies}
                    onChange={(e) =>
                      setNewBook({ ...newBook, totalCopies: Number(e.target.value) })
                    }
                  />
                </FormField>
                <FormField label="Synopsis" htmlFor="acqDesc" className="sm:col-span-2">
                  <Textarea
                    id="acqDesc"
                    rows={3}
                    value={newBook.description}
                    onChange={(e) => setNewBook({ ...newBook, description: e.target.value })}
                    placeholder="Edition details, translator notes, or provenance..."
                  />
                </FormField>
                {!isAdmin && (
                  <FormField
                    label="Justification / Archival Merit"
                    htmlFor="acqJustification"
                    className="sm:col-span-2"
                  >
                    <Textarea
                      id="acqJustification"
                      rows={2}
                      value={newBook.justification}
                      onChange={(e) => setNewBook({ ...newBook, justification: e.target.value })}
                      placeholder="Why this volume merits inclusion in the curated archive..."
                    />
                  </FormField>
                )}
              </div>
              {showCancelAcquireConfirm && (
                <div className="mt-4 border-l-2 border-[var(--oxblood)] bg-[var(--canvas-secondary)] p-3.5 text-xs">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--oxblood)]">
                    UNSAVED ENTRY DRAFT
                  </p>
                  <p className="mt-1 text-[var(--ink-secondary)]">
                    You have unsaved changes in this entry. Keep editing to save, discard the draft,
                    or cancel and close your active session.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCancelAcquireConfirm(false)}
                      className="swiss-btn-ghost h-8 px-3 text-[10px]"
                    >
                      Keep Editing
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCancelAcquireConfirm(false);
                        setShowAcquireModal(false);
                        setNewBook((prev) => ({
                          ...prev,
                          title: '',
                          author: '',
                          isbn: '',
                          description: '',
                          justification: '',
                          totalCopies: 1,
                        }));
                      }}
                      className="swiss-btn-ghost h-8 px-3 text-[10px]"
                    >
                      Discard Draft
                    </button>
                    <button
                      type="button"
                      data-session-guard-bypass="true"
                      onClick={() => beginIntentionalLogout('/login')}
                      className="swiss-btn-destructive h-8 px-3 text-[10px]"
                    >
                      Cancel &amp; Close Session
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-[var(--hairline-rule)] pt-4">
                <button
                  type="button"
                  onClick={requestCloseAcquireModal}
                  className="swiss-btn-ghost h-11"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingSuggestion}
                  className="athena-btn-primary h-11 flex-1 disabled:opacity-50"
                >
                  {submittingSuggestion
                    ? 'Submitting...'
                    : isAdmin
                      ? 'Catalog Volume'
                      : 'Submit Suggestion'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* My Entry Suggestions & Librarian Stage Messages Drawer */}
      {showSuggestionsDrawer && (
        <div
          className="swiss-scrim archival-scrim-enter fixed inset-0 z-50 flex justify-end"
          onClick={() => setShowSuggestionsDrawer(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="My Entry Suggestions"
            onClick={(e) => e.stopPropagation()}
            className="archival-drawer-enter flex h-full w-full max-w-lg flex-col border-l border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-6"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
              <div>
                <span className="swiss-index">CURATED ARCHIVE · REQUEST LEDGER</span>
                <h2 className="mt-1 font-serif text-xl text-[var(--ink-primary)]">
                  My Entry Suggestions
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSuggestionsDrawer(false)}
                aria-label="Close suggestions drawer"
                className="flex h-7 w-7 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
              >
                <X strokeWidth={1.25} className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto pr-1">
              {mySuggestions.length === 0 ? (
                <div className="border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/40 p-6 text-center">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    No archive suggestions recorded yet.
                  </p>
                  <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                    Use <span className="font-mono">+ New Entry</span> to suggest a volume for
                    Librarian review.
                  </p>
                </div>
              ) : (
                mySuggestions.map((sug) => {
                  const meta = SUGGESTION_STATUS_META[sug.status];
                  return (
                    <div
                      key={sug.id}
                      className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-serif text-lg leading-snug text-[var(--ink-primary)]">
                            {sug.title}
                          </h3>
                          <p className="text-xs text-[var(--ink-secondary)]">
                            {sug.author}
                            {sug.isbn ? ` · ISBN ${sug.isbn}` : ''}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${meta.borderClass} ${meta.textClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      {sug.messages.length > 0 && (
                        <div className="mt-3 space-y-2 border-t border-[var(--hairline-rule)] pt-3">
                          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                            LIBRARIAN STAGE MESSAGES
                          </p>
                          {sug.messages.map((msg) => (
                            <div
                              key={msg.id}
                              className="border-l-2 border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/50 px-3 py-2 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                                  {msg.stage.replace(/_/g, ' ')}
                                </span>
                                <span className="tabular-mono font-mono text-[9px] text-[var(--ink-secondary)]">
                                  {new Date(msg.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="mt-1 leading-relaxed text-[var(--ink-primary)]">
                                {msg.message}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
