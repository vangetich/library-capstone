import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Flame,
  RefreshCw,
  Sparkles,
  Trophy,
  ArrowUpRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { MembershipPanel } from '../components/membership/MembershipPanel';
import { ErrorState } from '../components/ui/StateViews';
import { BadgeSeal } from '../components/scholar/BadgeSeal';
import {
  GamifiedBadgeItem,
  ScholarBadgesShowcase,
} from '../components/scholar/ScholarBadgesShowcase';
import {
  HabitAndQuestsSection,
  HabitChallengeData,
  WeeklyQuestItem,
} from '../components/scholar/HabitAndQuestsSection';
import {
  ActivityHeatmapCell,
  ReadingRhythmHeatmap,
} from '../components/scholar/ReadingRhythmHeatmap';
import { MemberHandbookCard } from '../components/scholar/MemberHandbookCard';
import { PersonalReadingInsights } from '../components/scholar/PersonalReadingInsights';
import { PersonalStudyDossierCard } from '../components/scholar/PersonalStudyDossierCard';
import { QuietPacingStrip, SlowPacingData } from '../components/scholar/QuietPacingStrip';
import { FirstTenMinutesStrip } from '../components/scholar/FirstTenMinutesStrip';
import {
  AfterwordLabBridge,
  AfterwordLabCard,
  RecommendationBridgesData,
  UnstickingCompanionBridge,
  UnstickingCompanionInlineRow,
  UnwrittenSyllabusCard,
} from '../components/scholar/RecommendationBridgesPanel';
import { LibrarianStudyDrawer } from '../components/study/LibrarianStudyDrawer';
import { SpaceBookingConnectorModal } from '../components/study/SpaceBookingConnectorModal';

interface ScholarDashboardData {
  gamification: {
    xp: number;
    level: number;
    levelTitle: string;
    minXp: number;
    nextXp: number | null;
    streakDays: number;
    booksBorrowed: number;
    booksReviewed: number;
    booksCompleted: number;
    roomsBooked: number;
    pagesReadThisMonth: number;
  };
  stats: {
    booksReading: number;
    booksCompleted: number;
    pagesReadThisMonth: number;
    marginaliaCount: number;
    foliosCount: number;
    readingListCount: number;
  };
  badges: GamifiedBadgeItem[];
  habitChallenge?: HabitChallengeData;
  weeklyQuests?: WeeklyQuestItem[];
  activityHeatmap?: ActivityHeatmapCell[];
  slowPacing?: SlowPacingData;
  currentReading: Array<{
    bookId: string;
    title: string;
    author: string;
    category: string;
    imageUrl: string | null;
    status: string;
    currentPage: number;
    totalPages: number;
    percentComplete: number;
    readingProgress: string;
    dueDate: string | null;
  }>;
  completedBooks: Array<{
    bookId: string;
    title: string;
    author: string;
    category: string;
    completedAt: string;
  }>;
  upcomingBookings: Array<{
    id: string;
    roomName: string;
    bookingDate: string;
    startTime: string;
    endTime: string;
  }>;
  categoryBreakdown: Array<{
    category: string;
    count: number;
  }>;
}

interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  xp: number;
  level: number;
  levelTitle: string;
  booksBorrowed: number;
  booksCompleted: number;
  streakDays: number;
}

interface WaitlistEntry {
  id: string;
  bookId: string;
  position: number;
  status: 'WAITING' | 'NOTIFIED' | 'FULFILLED' | 'CANCELLED';
  notifiedAt: string | null;
  queueLength: number;
  book: {
    id: string;
    title: string;
    author: string;
    category: string;
    imageUrl: string | null;
    availableCopies: number;
  };
}

interface RecommendationItem {
  bookId: string;
  score: number;
  reason: string;
  book: {
    id: string;
    title: string;
    author: string;
    category: string;
    imageUrl: string | null;
    availableCopies: number;
    totalCopies: number;
    averageRating: number;
    reviewCount: number;
  };
}

export const ScholarHubPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<ScholarDashboardData | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [bridges, setBridges] = useState<RecommendationBridgesData | null>(null);
  const [dismissedUnstickBookId, setDismissedUnstickBookId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`athena_dismiss_unstick_${user?.id || 'guest'}`);
    } catch {
      return null;
    }
  });
  const [dismissedSyllabusKey, setDismissedSyllabusKey] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`athena_dismiss_syllabus_${user?.id || 'guest'}`);
    } catch {
      return null;
    }
  });
  const [dismissedAfterwordBookId, setDismissedAfterwordBookId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`athena_dismiss_afterword_${user?.id || 'guest'}`);
    } catch {
      return null;
    }
  });
  const [aiDrawerContext, setAiDrawerContext] = useState<{
    book: {
      id: string;
      title: string;
      author: string;
      category: string;
      callNumber: string | null;
      era: string | null;
      region: string | null;
    };
    initialPrompt: string | null;
  } | null>(null);
  const [afterwordSpaceBridge, setAfterwordSpaceBridge] = useState<AfterwordLabBridge | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [recalculating, setRecalculating] = useState(false);
  const [updatingBookId, setUpdatingBookId] = useState<string | null>(null);
  const [draftPages, setDraftPages] = useState<
    Record<string, { currentPage: string; totalPages: string }>
  >({});

  const pinStorageKey = `athena_pinned_badges_${user?.id || 'guest'}`;
  const [pinnedCodes, setPinnedCodes] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(pinStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
    } catch {
      return [];
    }
  });

  const handleTogglePin = (code: string) => {
    setPinnedCodes((prev) => {
      let next: string[];
      if (prev.includes(code)) {
        next = prev.filter((c) => c !== code);
      } else if (prev.length >= 3) {
        toast('You can pin up to 3 distinctions on your Member Card. Unpin one first.');
        return prev;
      } else {
        next = [...prev, code];
      }
      try {
        localStorage.setItem(pinStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const loadData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [dashRes, lbRes, wlRes, recRes, bridgeRes] = await Promise.all([
        api.get('/scholar/dashboard'),
        api.get('/scholar/leaderboard').catch(() => ({ data: { leaderboard: [] } })),
        api.get('/waitlist/me').catch(() => ({ data: { items: [] } })),
        api.get('/recommendations?limit=6').catch(() => ({ data: { recommendations: [] } })),
        api.get('/recommendations/bridges').catch(() => ({ data: { bridges: null } })),
      ]);
      setDashboard(dashRes.data);
      setLeaderboard(lbRes.data.leaderboard || []);
      setWaitlist(wlRes.data.items || []);
      setRecommendations(recRes.data.recommendations || []);
      setBridges(bridgeRes.data.bridges || null);

      const nextDrafts: Record<string, { currentPage: string; totalPages: string }> = {};
      for (const item of dashRes.data.currentReading || []) {
        nextDrafts[item.bookId] = {
          currentPage: item.currentPage ? String(item.currentPage) : '',
          totalPages: item.totalPages ? String(item.totalPages) : '',
        };
      }
      setDraftPages(nextDrafts);
    } catch {
      setLoadError('Unable to load your User Portal profile. Please try again.');
      toast.error('Failed to load scholar profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateProgress = async (
    bookId: string,
    payload: { currentPage?: number; totalPages?: number; percentComplete?: number }
  ) => {
    setUpdatingBookId(bookId);
    try {
      const res = await api.put(`/scholar/progress/${bookId}`, payload);
      const { xpAwarded, newlyUnlockedBadges } = res.data;
      if (xpAwarded > 0) {
        toast.success(`Volume completed · +${xpAwarded} XP awarded!`);
      } else {
        toast.success('Reading progress recorded');
      }
      if (Array.isArray(newlyUnlockedBadges)) {
        for (const badge of newlyUnlockedBadges) {
          toast.success(`Badge unlocked: ${badge.name}`);
        }
      }
      await loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update progress');
    } finally {
      setUpdatingBookId(null);
    }
  };

  const handleRecalculateXp = async () => {
    setRecalculating(true);
    try {
      const res = await api.post('/gamification/recalculate');
      toast.success(
        `Synced ledger: ${res.data.profile.xp} XP · Level ${res.data.profile.level} ${res.data.profile.levelTitle}`
      );
      await loadData();
    } catch {
      toast.error('Failed to recalculate XP');
    } finally {
      setRecalculating(false);
    }
  };

  const handleLeaveWaitlist = async (bookId: string) => {
    try {
      await api.delete(`/waitlist/${bookId}`);
      toast.success('Removed from waitlist');
      await loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to leave waitlist');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
          ))}
        </div>
      </div>
    );
  }

  if (loadError || !dashboard) {
    return (
      <ErrorState
        title="User Portal Unavailable"
        message={loadError || 'Unable to load your dashboard metrics.'}
        onRetry={loadData}
      />
    );
  }

  const {
    gamification,
    stats,
    badges,
    habitChallenge,
    weeklyQuests,
    activityHeatmap,
    currentReading,
    completedBooks,
    upcomingBookings,
    categoryBreakdown,
  } = dashboard;

  const pinnedBadges = badges.filter((b) => b.earned && pinnedCodes.includes(b.code));

  const xpProgressPct = gamification.nextXp
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((gamification.xp - gamification.minXp) /
              Math.max(1, gamification.nextXp - gamification.minXp)) *
              100
          )
        )
      )
    : 100;

  const earnedBadgesCount = badges.filter((b) => b.earned).length;
  const maxCategoryCount = Math.max(1, ...categoryBreakdown.map((c) => c.count));

  const currentIsoWeekKey = new Date().toISOString().slice(0, 10).slice(0, 7);
  const activeUnstickBridge =
    bridges?.unstickingCompanion &&
    dismissedUnstickBookId !== bridges.unstickingCompanion.pausedBook.id
      ? bridges.unstickingCompanion
      : null;
  const activeSyllabusBridge =
    bridges?.unwrittenSyllabus &&
    dismissedSyllabusKey !== `${currentIsoWeekKey}:${bridges.unwrittenSyllabus.proposedFolioName}`
      ? bridges.unwrittenSyllabus
      : null;
  const activeAfterwordBridge =
    bridges?.afterwordLab &&
    dismissedAfterwordBookId !== bridges.afterwordLab.completedBook.id
      ? bridges.afterwordLab
      : null;

  const handleDismissUnstick = (bookId: string) => {
    setDismissedUnstickBookId(bookId);
    try {
      localStorage.setItem(`athena_dismiss_unstick_${user?.id || 'guest'}`, bookId);
    } catch {
      // Ignore storage errors
    }
  };

  const handleDismissSyllabus = (folioName: string) => {
    const key = `${currentIsoWeekKey}:${folioName}`;
    setDismissedSyllabusKey(key);
    try {
      localStorage.setItem(`athena_dismiss_syllabus_${user?.id || 'guest'}`, key);
    } catch {
      // Ignore storage errors
    }
  };

  const handleDismissAfterword = (bookId: string) => {
    setDismissedAfterwordBookId(bookId);
    try {
      localStorage.setItem(`athena_dismiss_afterword_${user?.id || 'guest'}`, bookId);
    } catch {
      // Ignore storage errors
    }
  };

  const handleOpenWarmupDrawer = (b: UnstickingCompanionBridge) => {
    setAiDrawerContext({
      book: {
        id: b.pausedBook.id,
        title: b.pausedBook.title,
        author: b.pausedBook.author,
        category: b.pausedBook.category,
        callNumber: b.pausedBook.callNumber,
        era: null,
        region: null,
      },
      initialPrompt: b.librarianAiSeedPrompt,
    });
  };

  const handleOpenDebateDrawer = (b: AfterwordLabBridge) => {
    setAiDrawerContext({
      book: {
        id: b.completedBook.id,
        title: b.completedBook.title,
        author: b.completedBook.author,
        category: b.completedBook.category,
        callNumber: b.completedBook.callNumber,
        era: b.completedBook.era,
        region: b.completedBook.region,
      },
      initialPrompt: b.synthesisExercise.debateSeedPrompt,
    });
  };

  return (
    <div className="space-y-10">
      {/* 01 / SCHOLAR IDENTITY & LEVEL BANNER */}
      <section className="athena-card p-6 md:p-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--hairline-rule)] pb-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              01 / USER · SCHOLAR PROFILE
            </p>
            <h1 className="mt-2 font-serif text-4xl font-normal leading-[1.1] tracking-[-0.015em] text-[var(--ink-primary)]">
              Welcome Back, {user?.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                <Award strokeWidth={1.25} className="h-3.5 w-3.5" />
                LEVEL {gamification.level} · {gamification.levelTitle}
              </span>
              <span className="tabular-mono inline-flex items-center gap-1.5 border border-[var(--hairline-rule)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-primary)]">
                <Flame strokeWidth={1.25} className="h-3.5 w-3.5 text-accent dark:text-accent-dark" />
                {gamification.streakDays} DAY STREAK
              </span>
              <span className="tabular-mono font-mono text-[11px] text-[var(--ink-secondary)]">
                {earnedBadgesCount} / {badges.length} ACHIEVEMENTS EARNED
              </span>
              <button
                type="button"
                onClick={handleRecalculateXp}
                disabled={recalculating}
                className="swiss-btn-ghost h-7 gap-1.5 px-2.5 text-[10px]"
              >
                <RefreshCw strokeWidth={1.25} className="h-3 w-3" />
                {recalculating ? 'Syncing...' : 'Sync XP'}
              </button>
            </div>

            {pinnedBadges.length > 0 && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  Pinned Seals:
                </span>
                {pinnedBadges.map((b) => (
                  <span
                    key={b.code}
                    className="inline-flex items-center gap-1.5 border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-primary)]"
                  >
                    <BadgeSeal
                      tier={b.tier || 'BRONZE'}
                      category={b.category}
                      earned
                      size="sm"
                    />
                    {b.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="w-full lg:w-80">
            <div className="flex items-baseline justify-between font-mono text-[11px]">
              <span className="uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                EXPERIENCE LEDGER
              </span>
              <span className="tabular-mono font-medium text-[var(--ink-primary)]">
                {gamification.nextXp
                  ? `${gamification.xp} / ${gamification.nextXp} XP`
                  : `${gamification.xp} XP · MAX RANK`}
              </span>
            </div>
            <div className="mt-2 h-2 w-full border border-[var(--hairline-rule)] bg-surface/40">
              <div
                className="h-full bg-[var(--accent-olive)] transition-all duration-300"
                style={{ width: `${xpProgressPct}%` }}
              />
            </div>
            <p className="tabular-mono mt-1.5 font-mono text-[10px] text-[var(--ink-secondary)]">
              {gamification.nextXp
                ? `${Math.max(0, gamification.nextXp - gamification.xp)} XP to Level ${
                    gamification.level + 1
                  }`
                : 'Master Reader standing achieved'}
            </p>
          </div>
        </div>

        {/* 4-Column Reading Telemetry */}
        <div className="mt-6 grid grid-cols-2 divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              BOOKS READING
            </p>
            <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--ink-primary)]">
              {stats.booksReading}
            </p>
            <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
              {stats.readingListCount} saved in reading list
            </p>
          </div>
          <div className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              BOOKS COMPLETED
            </p>
            <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--ink-primary)]">
              {stats.booksCompleted}
            </p>
            <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
              {gamification.booksBorrowed} total checkouts
            </p>
          </div>
          <div className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              PAGES READ (MONTH)
            </p>
            <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--ink-primary)]">
              {stats.pagesReadThisMonth}
            </p>
            <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
              {stats.marginaliaCount} marginalia footnotes
            </p>
          </div>
          <div className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              REVIEWS &amp; SPACES
            </p>
            <p className="tabular-mono mt-1.5 font-serif text-3xl text-[var(--ink-primary)]">
              {gamification.booksReviewed} / {gamification.roomsBooked}
            </p>
            <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
              {stats.foliosCount} custom reading folios
            </p>
          </div>
        </div>
      </section>

      {/* First 10 Minutes Calm Archival Onboarding Strip (auto-retires or dismissible) */}
      <FirstTenMinutesStrip userId={user?.id} stats={stats} />

      {/* Library Credential, 14-Day Trial & One-Time Membership Settlement */}
      <MembershipPanel />

      {/* 14-Day Reading Habit Builder & Weekly Quests */}
      <HabitAndQuestsSection habitChallenge={habitChallenge} weeklyQuests={weeklyQuests} />

      {/* Downloadable & Printable Member Welcome Package */}
      <MemberHandbookCard />

      {/* Collision #4: Personal Study Dossier & Archival Capstone Publication */}
      <PersonalStudyDossierCard />

      {/* Silent Slow-Pacing Engine: Astrolabe, Vellum Kiln, Quiet Lantern & Keychain */}
      <QuietPacingStrip pacing={dashboard.slowPacing} />

      {/* 12-Week Archival Reading Rhythm Heatmap & Personal Monthly Goal */}
      <ReadingRhythmHeatmap
        cells={activityHeatmap}
        pagesReadThisMonth={stats.pagesReadThisMonth}
        streakDays={gamification.streakDays}
        userId={user?.id}
      />

      {/* Personal Reading Analytics: Pace Forecast, Archive Balance & Trial Momentum */}
      <PersonalReadingInsights
        pagesReadThisMonth={stats.pagesReadThisMonth}
        streakDays={gamification.streakDays}
        earnedBadgesCount={earnedBadgesCount}
        booksExplored={stats.booksReading + stats.booksCompleted + stats.readingListCount}
        currentReading={currentReading}
        categoryBreakdown={categoryBreakdown}
        membershipStatus={user?.membershipStatus}
        trialDaysRemaining={user?.trialDaysRemaining}
      />

      {/* 02 / CURRENT READING & PROGRESS TRACKING */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--hairline-rule)] pb-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              02 / READING PROGRESS TRACKER
            </p>
            <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
              Current Reading Desk
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/app')}
            className="athena-btn-primary h-9 px-4 text-[10px]"
          >
            Study Classic Library Session →
          </button>
        </div>

        {currentReading.length === 0 ? (
          <div className="athena-card p-8 text-center">
            <BookOpen strokeWidth={1.25} className="mx-auto h-7 w-7 text-[var(--ink-secondary)]/50" />
            <p className="mt-3 font-serif text-xl text-[var(--ink-primary)]">
              No active volumes on your reading desk
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Borrow a volume or set any book&apos;s reading progress on its detail page to track
              pages and earn +100 XP at 100% completion.
            </p>
            <Link to="/catalog" className="athena-btn-primary mt-4 h-9 px-4 text-xs">
              Explore Catalog
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]">
            {currentReading.map((item) => {
              const draft = draftPages[item.bookId] || {
                currentPage: String(item.currentPage || ''),
                totalPages: String(item.totalPages || ''),
              };
              const isBusy = updatingBookId === item.bookId;

              const showUnstickRow =
                activeUnstickBridge && activeUnstickBridge.pausedBook.id === item.bookId;

              return (
                <div key={item.bookId}>
                  <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12 lg:items-center">
                  <div className="flex items-start gap-4 lg:col-span-5">
                    <div className="h-16 w-12 shrink-0 overflow-hidden border border-[var(--hairline-rule)] bg-surface/40">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[var(--ink-secondary)]/40">
                          <BookOpen strokeWidth={1.25} className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/books/${item.bookId}`}
                        className="font-serif text-xl leading-snug text-[var(--ink-primary)] hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-[var(--ink-secondary)]">{item.author}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[10px] text-[var(--ink-secondary)]">
                        <span className="tabular-mono font-medium text-[var(--accent-olive)]">
                          PROGRESS: {item.percentComplete}%
                        </span>
                        {item.dueDate && (
                          <span className="tabular-mono">
                            DUE {new Date(item.dueDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 h-1.5 w-full max-w-xs border border-[var(--hairline-rule)] bg-surface/40">
                        <div
                          className="h-full bg-[var(--accent-olive)] transition-all duration-300"
                          style={{ width: `${item.percentComplete}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Page Input Form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const cp = Number(draft.currentPage);
                      const tp = Number(draft.totalPages);
                      if (Number.isNaN(cp) || cp < 0) return;
                      handleUpdateProgress(item.bookId, {
                        currentPage: cp,
                        ...(tp > 0 ? { totalPages: tp } : {}),
                      });
                    }}
                    className="flex flex-wrap items-end gap-2 lg:col-span-4"
                  >
                    <div>
                      <label className="block font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                        Page
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={draft.currentPage}
                        onChange={(e) =>
                          setDraftPages((prev) => ({
                            ...prev,
                            [item.bookId]: { ...draft, currentPage: e.target.value },
                          }))
                        }
                        placeholder="e.g. 120"
                        className="tabular-mono mt-1 h-9 w-24 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                        Of Pages
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={draft.totalPages}
                        onChange={(e) =>
                          setDraftPages((prev) => ({
                            ...prev,
                            [item.bookId]: { ...draft, totalPages: e.target.value },
                          }))
                        }
                        placeholder="e.g. 320"
                        className="tabular-mono mt-1 h-9 w-24 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="swiss-btn-ghost h-9 px-3 text-[11px]"
                    >
                      Save
                    </button>
                  </form>

                  {/* Quick Percent Milestones */}
                  <div className="flex flex-wrap items-center justify-end gap-1.5 lg:col-span-3">
                    {[25, 50, 75].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleUpdateProgress(item.bookId, { percentComplete: pct })}
                        className={`tabular-mono h-8 border px-2 font-mono text-[10px] transition-colors ${
                          item.percentComplete === pct
                            ? 'border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 text-[var(--accent-olive)]'
                            : 'border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleUpdateProgress(item.bookId, { percentComplete: 100 })}
                      className="athena-btn-primary h-8 gap-1 px-2.5 text-[10px]"
                    >
                      <Check strokeWidth={1.5} className="h-3 w-3" />
                      100% (+100 XP)
                    </button>
                  </div>
                  </div>
                  {showUnstickRow && activeUnstickBridge && (
                    <UnstickingCompanionInlineRow
                      bridge={activeUnstickBridge}
                      onDismiss={() => handleDismissUnstick(activeUnstickBridge.pausedBook.id)}
                      onOpenWarmupDrawer={handleOpenWarmupDrawer}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 03 / ACHIEVEMENT BADGES 2.0 */}
      <ScholarBadgesShowcase
        badges={badges}
        pinnedCodes={pinnedCodes}
        onTogglePin={handleTogglePin}
      />

      {/* 04 / UPCOMING BOOKINGS, CATEGORY BREAKDOWN & LEADERBOARD */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming Study Reservations */}
        <div className="athena-card flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                UPCOMING STUDY SPACES
              </span>
              <Calendar strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
            </div>
            {upcomingBookings.length === 0 ? (
              <p className="mt-4 text-xs text-[var(--ink-secondary)]">
                No upcoming study room bookings scheduled.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--hairline-rule)]">
                {upcomingBookings.map((b) => (
                  <li key={b.id} className="py-3">
                    <p className="font-serif text-lg text-[var(--ink-primary)]">{b.roomName}</p>
                    <p className="tabular-mono mt-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                      {new Date(b.bookingDate).toLocaleDateString()} ·{' '}
                      {new Date(b.startTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      –{' '}
                      {new Date(b.endTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link
            to="/bookings"
            className="mt-4 inline-flex items-center gap-1 border-t border-[var(--hairline-rule)] pt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-olive)] hover:text-[var(--ink-primary)]"
          >
            <span>Reserve Study Space (+15 XP)</span>
            <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Reading Distribution + Recent Completions */}
        <div className="athena-card p-5">
          <div className="border-b border-[var(--hairline-rule)] pb-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              SUBJECT DISTRIBUTION
            </span>
          </div>
          {categoryBreakdown.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--ink-secondary)]">
              Borrow or annotate volumes to build your reading profile across subjects.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {categoryBreakdown.map((item) => (
                <li key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--ink-primary)]">{item.category}</span>
                    <span className="tabular-mono font-mono text-[11px] text-[var(--ink-secondary)]">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full border border-[var(--hairline-rule)] bg-surface/40">
                    <div
                      className="h-full bg-[var(--ink-primary)]"
                      style={{ width: `${Math.round((item.count / maxCategoryCount) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {completedBooks.length > 0 && (
            <div className="mt-6 border-t border-[var(--hairline-rule)] pt-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                RECENTLY COMPLETED
              </p>
              <ul className="mt-2 space-y-1.5 text-xs">
                {completedBooks.slice(0, 4).map((b) => (
                  <li key={b.bookId} className="flex items-center justify-between gap-2">
                    <Link
                      to={`/books/${b.bookId}`}
                      className="truncate text-[var(--ink-primary)] hover:underline"
                    >
                      {b.title}
                    </Link>
                    <span className="tabular-mono shrink-0 font-mono text-[10px] text-[var(--ink-secondary)]">
                      100%
                    </span>
                  </li>
                ))}
              </ul>
              {activeAfterwordBridge && (
                <AfterwordLabCard
                  bridge={activeAfterwordBridge}
                  onDismiss={() =>
                    handleDismissAfterword(activeAfterwordBridge.completedBook.id)
                  }
                  onOpenDebateDrawer={handleOpenDebateDrawer}
                  onOpenSpaceConnector={(b) => setAfterwordSpaceBridge(b)}
                />
              )}
            </div>
          )}
        </div>

        {/* Scholar Leaderboard */}
        <div className="athena-card p-5">
          <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              SCHOLAR STANDINGS
            </span>
            <Trophy strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
          </div>
          {leaderboard.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--ink-secondary)]">
              Standings populate as readers record checkouts, reviews, and completions.
            </p>
          ) : (
            <ol className="mt-3 divide-y divide-[var(--hairline-rule)]">
              {leaderboard.slice(0, 6).map((entry) => {
                const isSelf = entry.userId === user?.id;
                return (
                  <li
                    key={entry.userId}
                    className={`flex items-center justify-between gap-3 py-2.5 text-xs ${
                      isSelf ? 'font-medium text-[var(--accent-olive)]' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="tabular-mono w-5 font-mono text-[10px] text-[var(--ink-secondary)]">
                        #{entry.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[var(--ink-primary)]">
                          {entry.name} {isSelf ? '(You)' : ''}
                        </p>
                        <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                          Lv.{entry.level} · {entry.levelTitle}
                        </p>
                      </div>
                    </div>
                    <span className="tabular-mono shrink-0 font-mono text-[11px] text-[var(--ink-primary)]">
                      {entry.xp} XP
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </section>

      {/* RECOMMENDED FOR YOU & WAITLIST QUEUE */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recommended For You (8 cols) */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-end justify-between border-b border-[var(--hairline-rule)] pb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                HYBRID RECOMMENDATION ENGINE · 40/30/20/10 WEIGHTED
              </p>
              <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
                Recommended For You
              </h2>
            </div>
            <Sparkles strokeWidth={1.25} className="h-4 w-4 text-[var(--accent-olive)]" />
          </div>

          {/* Recommendation Bridge #2: Your Unwritten Syllabus (Hard 1-Slot Rule) */}
          {activeSyllabusBridge && (
            <UnwrittenSyllabusCard
              bridge={activeSyllabusBridge}
              onDismiss={() => handleDismissSyllabus(activeSyllabusBridge.proposedFolioName)}
              onFolioSaved={loadData}
            />
          )}

          {recommendations.length === 0 ? (
            <div className="athena-card p-6 text-xs text-[var(--ink-secondary)]">
              Save books to your reading list or review volumes to unlock personalized discovery.
            </div>
          ) : (
            <div className="grid grid-cols-1 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] sm:grid-cols-2">
              {recommendations.map((rec) => (
                <Link
                  key={rec.bookId}
                  to={`/books/${rec.book.id}`}
                  className="group flex flex-col justify-between border-b border-r border-[var(--hairline-rule)] p-4 transition-colors hover:bg-surface/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                        {rec.book.category}
                      </span>
                      <span className="tabular-mono font-mono text-[10px] font-medium text-[var(--accent-olive)]">
                        {Math.round(rec.score)}% MATCH
                      </span>
                    </div>
                    <h3 className="mt-1.5 line-clamp-1 font-serif text-xl font-normal text-[var(--ink-primary)] group-hover:underline">
                      {rec.book.title}
                    </h3>
                    <p className="text-xs text-[var(--ink-secondary)]">{rec.book.author}</p>
                    <p className="mt-2 font-mono text-[10px] text-[var(--ink-secondary)]">
                      {rec.reason}
                    </p>
                  </div>
                  <div className="tabular-mono mt-3 flex items-center justify-between border-t border-[var(--hairline-rule)] pt-2.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                    <span>
                      {rec.book.availableCopies > 0
                        ? `${rec.book.availableCopies} available`
                        : 'Waitlist open'}
                    </span>
                    <span className="text-[var(--ink-primary)]">INSPECT →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Waitlist Queue Status (4 cols) */}
        <div className="space-y-4 lg:col-span-4">
          <div className="flex items-end justify-between border-b border-[var(--hairline-rule)] pb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                SMART WAITLIST QUEUE
              </p>
              <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
                Waitlist Status
              </h2>
            </div>
            <Clock strokeWidth={1.25} className="h-4 w-4 text-[var(--ink-secondary)]" />
          </div>

          {waitlist.length === 0 ? (
            <div className="athena-card p-6 text-xs leading-relaxed text-[var(--ink-secondary)]">
              No volumes currently queued. When a popular book has zero copies available, join its
              waitlist to hold your place in line and earn the Patience Badge.
            </div>
          ) : (
            <div className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]">
              {waitlist.map((item) => (
                <div key={item.id} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`tabular-mono font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
                        item.status === 'NOTIFIED'
                          ? 'text-[var(--accent-olive)]'
                          : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {item.status === 'NOTIFIED'
                        ? 'BOOK AVAILABLE · CLAIM NOW'
                        : `POSITION #${item.position} OF ${item.queueLength}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLeaveWaitlist(item.bookId)}
                      className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] hover:text-[var(--oxblood)]"
                    >
                      LEAVE
                    </button>
                  </div>
                  <Link
                    to={`/books/${item.book.id}`}
                    className="mt-1.5 block font-serif text-lg leading-snug text-[var(--ink-primary)] hover:underline"
                  >
                    {item.book.title}
                  </Link>
                  <p className="text-xs text-[var(--ink-secondary)]">{item.book.author}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* XP Rules Reference Strip */}
      <div className="border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-5 py-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
        XP SCHEDULE · BORROW +20 · RETURN ON TIME +50 · WRITE REVIEW +30 · BOOK STUDY SPACE +15 ·
        JOIN WAITLIST +10 · COMPLETE VOLUME (100%) +100
      </div>

      {/* Bridge #1 & Bridge #4 Librarian AI Drawer (Warm-Up / Counter-Argument Debate) */}
      <LibrarianStudyDrawer
        open={Boolean(aiDrawerContext)}
        onClose={() => setAiDrawerContext(null)}
        book={aiDrawerContext?.book || null}
        initialPrompt={aiDrawerContext?.initialPrompt || null}
      />

      {/* Bridge #4 Study Pod / Group Connector */}
      <SpaceBookingConnectorModal
        open={Boolean(afterwordSpaceBridge)}
        onClose={() => setAfterwordSpaceBridge(null)}
        book={
          afterwordSpaceBridge
            ? {
                id: afterwordSpaceBridge.completedBook.id,
                title: afterwordSpaceBridge.completedBook.title,
                author: afterwordSpaceBridge.completedBook.author,
                category: afterwordSpaceBridge.completedBook.category,
                callNumber: afterwordSpaceBridge.completedBook.callNumber,
              }
            : null
        }
      />
    </div>
  );
};
