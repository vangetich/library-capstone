import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Plus,
  BookOpen,
  Calendar,
  Search,
  UserPlus,
  X,
  Copy,
  LogOut,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Book } from '../types';
import { FormField, Input, Select } from '../components/ui/FormControls';

interface GroupSummary {
  id: string;
  name: string;
  description?: string | null;
  topic?: string | null;
  inviteCode: string;
  myRole?: string;
  creator: { id: string; name: string };
  _count: { members: number; books: number; bookings: number };
}

interface GroupDetail {
  id: string;
  name: string;
  description?: string | null;
  topic?: string | null;
  inviteCode: string;
  isMember: boolean;
  myRole: string | null;
  creator: { id: string; name: string };
  members: Array<{
    id: string;
    role: string;
    joinedAt: string;
    user: { id: string; name: string; email: string };
  }>;
  books: Array<{
    id: string;
    bookId: string;
    book: {
      id: string;
      title: string;
      author: string;
      category: string;
      imageUrl?: string | null;
      availableCopies: number;
    };
  }>;
  bookings: Array<{
    id: string;
    title?: string | null;
    booking: {
      id: string;
      roomName: string;
      bookingDate: string;
      startTime: string;
      endTime: string;
      status: string;
      user?: { id: string; name: string };
    };
  }>;
}

const GROUP_ROOMS = ['Collaboration Lab', 'Study Room B', 'Study Room A', 'Quiet Pod 1'];

export const StudyGroupsPage: React.FC = () => {
  const [myGroups, setMyGroups] = useState<GroupSummary[]>([]);
  const [discoverGroups, setDiscoverGroups] = useState<GroupSummary[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState<GroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');

  // Shared Reading List book search
  const [bookQuery, setBookQuery] = useState('');
  const [bookResults, setBookResults] = useState<Book[]>([]);

  // Group Room Booking form
  const tomorrowStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();
  const [gbRoom, setGbRoom] = useState(GROUP_ROOMS[0]);
  const [gbDate, setGbDate] = useState(tomorrowStr);
  const [gbStart, setGbStart] = useState('15:00');
  const [gbEnd, setGbEnd] = useState('17:00');
  const [gbTitle, setGbTitle] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);

  const loadOverview = async (preferredId?: string | null) => {
    try {
      const res = await api.get('/groups');
      const mine: GroupSummary[] = res.data.myGroups || [];
      setMyGroups(mine);
      setDiscoverGroups(res.data.discoverGroups || []);
      const targetId =
        preferredId !== undefined
          ? preferredId
          : activeGroupId && mine.some((g) => g.id === activeGroupId)
          ? activeGroupId
          : mine[0]?.id || null;
      setActiveGroupId(targetId);
    } catch {
      toast.error('Failed to load study groups');
    } finally {
      setLoading(false);
    }
  };

  const loadDetail = async (id: string) => {
    setLoadingDetail(true);
    try {
      const res = await api.get(`/groups/${id}`);
      setActiveGroup(res.data.group);
    } catch {
      toast.error('Failed to load group workspace');
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (activeGroupId) {
      loadDetail(activeGroupId);
    } else {
      setActiveGroup(null);
    }
  }, [activeGroupId]);

  useEffect(() => {
    const q = bookQuery.trim();
    if (q.length < 2) {
      setBookResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .get('/books', { params: { search: q, limit: '5' } })
        .then((res) => setBookResults(res.data.books || []))
        .catch(() => {});
    }, 220);
    return () => clearTimeout(timer);
  }, [bookQuery]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) return;
    setCreating(true);
    try {
      const res = await api.post('/groups', {
        name: newName.trim(),
        topic: newTopic.trim() || undefined,
        description: newDesc.trim() || undefined,
      });
      toast.success(`Study group "${res.data.group.name}" created`);
      setNewName('');
      setNewTopic('');
      setNewDesc('');
      setShowCreate(false);
      await loadOverview(res.data.group.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (identifier: string) => {
    const clean = identifier.trim();
    if (!clean) return;
    try {
      const res = await api.post('/groups/join', { identifier: clean });
      toast.success(res.data.message);
      setInviteCodeInput('');
      await loadOverview(res.data.groupId);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to join study group');
    }
  };

  const handleInviteEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !inviteEmail.trim()) return;
    try {
      const res = await api.post(`/groups/${activeGroup.id}/invite`, {
        email: inviteEmail.trim(),
      });
      toast.success(res.data.message);
      setInviteEmail('');
      await loadDetail(activeGroup.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to invite member');
    }
  };

  const handleLeaveGroup = async () => {
    if (!activeGroup) return;
    try {
      const res = await api.delete(`/groups/${activeGroup.id}/leave`);
      toast.success(res.data.message);
      setActiveGroup(null);
      await loadOverview(null);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to leave group');
    }
  };

  const handleAddBook = async (bookId: string) => {
    if (!activeGroup) return;
    try {
      await api.post(`/groups/${activeGroup.id}/books`, { bookId });
      toast.success('Added volume to shared reading list');
      setBookQuery('');
      setBookResults([]);
      await loadDetail(activeGroup.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add volume');
    }
  };

  const handleRemoveBook = async (bookId: string) => {
    if (!activeGroup) return;
    try {
      await api.delete(`/groups/${activeGroup.id}/books/${bookId}`);
      toast.success('Removed from shared reading list');
      await loadDetail(activeGroup.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to remove volume');
    }
  };

  const handleGroupBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const startObj = new Date(`${gbDate}T${gbStart}:00`);
    const endObj = new Date(`${gbDate}T${gbEnd}:00`);
    if (endObj <= startObj) {
      toast.error('End time must be after start time');
      return;
    }
    setBookingBusy(true);
    try {
      await api.post(`/groups/${activeGroup.id}/bookings`, {
        roomName: gbRoom,
        bookingDate: `${gbDate}T00:00:00.000Z`,
        startTime: startObj.toISOString(),
        endTime: endObj.toISOString(),
        title: gbTitle.trim() || `${activeGroup.name} Session`,
      });
      toast.success(`${gbRoom} reserved for ${activeGroup.name}! (+15 XP)`);
      setGbTitle('');
      await loadDetail(activeGroup.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Room slot conflict or booking failed');
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--hairline-rule)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            Collaborative Learning · Reading Circles
          </p>
          <h1 className="mt-1.5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
            Study Groups
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Form reading circles, share curated volumes, and book study rooms together
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleJoin(inviteCodeInput);
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value)}
              placeholder="Invite code (ATH-...)"
              className="h-10 w-40 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 font-mono text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
            />
            <button
              type="submit"
              disabled={!inviteCodeInput.trim()}
              className="swiss-btn-ghost h-10 px-3 text-xs"
            >
              Join
            </button>
          </form>

          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className={showCreate ? 'swiss-btn-ghost h-10 gap-1.5' : 'athena-btn-primary h-10 gap-1.5'}
          >
            {showCreate ? <X strokeWidth={1.25} className="h-3.5 w-3.5" /> : <Plus strokeWidth={1.25} className="h-3.5 w-3.5" />}
            {showCreate ? 'Close' : 'New Study Group'}
          </button>
        </div>
      </div>

      {/* Create Study Group Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateGroup}
          className="athena-card grid grid-cols-1 gap-4 p-6 sm:grid-cols-3"
        >
          <FormField label="Group Name" htmlFor="groupName">
            <Input
              id="groupName"
              required
              placeholder="e.g. JavaScript Learners Club"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </FormField>
          <FormField label="Topic / Subject" htmlFor="groupTopic">
            <Input
              id="groupTopic"
              placeholder="e.g. Systems Programming"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
            />
          </FormField>
          <FormField label="Description" htmlFor="groupDesc">
            <Input
              id="groupDesc"
              placeholder="Weekly chapter discussions..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end sm:col-span-3">
            <button type="submit" disabled={creating} className="athena-btn-primary h-10 px-6">
              {creating ? 'Creating...' : 'Create Study Group'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-48 animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Rail: My Groups + Discoverable Circles */}
          <div className="space-y-6 lg:col-span-4">
            <div className="athena-card">
              <div className="border-b border-[var(--hairline-rule)] px-4 py-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                MY STUDY GROUPS ({myGroups.length})
              </div>
              {myGroups.length === 0 ? (
                <div className="p-5 text-xs text-[var(--ink-secondary)]">
                  Create a new reading circle or join an open group below.
                </div>
              ) : (
                <ul className="divide-y divide-[var(--hairline-rule)]">
                  {myGroups.map((g) => {
                    const selected = activeGroupId === g.id;
                    return (
                      <li key={g.id}>
                        <button
                          type="button"
                          onClick={() => setActiveGroupId(g.id)}
                          className={`w-full border-l-2 p-4 text-left transition-colors ${
                            selected
                              ? 'border-l-[var(--accent-olive)] bg-surface/50'
                              : 'border-l-transparent hover:bg-surface/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-serif text-lg text-[var(--ink-primary)]">
                              {g.name}
                            </span>
                            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--accent-olive)]">
                              {g.myRole}
                            </span>
                          </div>
                          {g.topic && (
                            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
                              {g.topic}
                            </p>
                          )}
                          <p className="tabular-mono mt-1.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                            {g._count.members} members · {g._count.books} books · {g._count.bookings}{' '}
                            sessions
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {discoverGroups.length > 0 && (
              <div className="athena-card">
                <div className="border-b border-[var(--hairline-rule)] px-4 py-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  DISCOVER READING CIRCLES ({discoverGroups.length})
                </div>
                <ul className="divide-y divide-[var(--hairline-rule)]">
                  {discoverGroups.map((g) => (
                    <li key={g.id} className="flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate font-serif text-base text-[var(--ink-primary)]">
                          {g.name}
                        </p>
                        <p className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                          {g._count.members} members · {g._count.books} shared books
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleJoin(g.id)}
                        className="swiss-btn-ghost h-8 shrink-0 px-3 text-[11px]"
                      >
                        Join
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Workspace: Selected Study Group */}
          <div className="space-y-6 lg:col-span-8">
            {loadingDetail ? (
              <div className="h-64 animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
            ) : !activeGroup ? (
              <div className="athena-card p-12 text-center">
                <Users strokeWidth={1.25} className="mx-auto h-8 w-8 text-[var(--ink-secondary)]/50" />
                <h2 className="mt-3 font-serif text-2xl text-[var(--ink-primary)]">
                  Select or create a study group
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Collaborate on shared reading lists and reserve study rooms together.
                </p>
              </div>
            ) : (
              <>
                {/* Group Header */}
                <div className="athena-card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--hairline-rule)] pb-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                        {activeGroup.topic || 'STUDY CIRCLE'} · CREATED BY {activeGroup.creator.name}
                      </p>
                      <h2 className="mt-1 font-serif text-3xl text-[var(--ink-primary)]">
                        {activeGroup.name}
                      </h2>
                      {activeGroup.description && (
                        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                          {activeGroup.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(activeGroup.inviteCode);
                          toast.success(`Copied invite code ${activeGroup.inviteCode}`);
                        }}
                        className="swiss-btn-ghost h-9 gap-1.5 px-3 font-mono text-[11px]"
                      >
                        <Copy strokeWidth={1.25} className="h-3.5 w-3.5" />
                        {activeGroup.inviteCode}
                      </button>
                      <button
                        type="button"
                        onClick={handleLeaveGroup}
                        className="swiss-btn-destructive h-9 gap-1.5 px-3 text-xs"
                      >
                        <LogOut strokeWidth={1.25} className="h-3.5 w-3.5" />
                        Leave
                      </button>
                    </div>
                  </div>

                  {/* 01 / Members & Invite by Email */}
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                        01 / MEMBERS ({activeGroup.members.length})
                      </span>
                      <form onSubmit={handleInviteEmail} className="flex items-center gap-2">
                        <input
                          type="email"
                          required
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          placeholder="Invite peer by email..."
                          className="h-8 w-52 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
                        />
                        <button type="submit" className="swiss-btn-ghost h-8 gap-1 px-2.5 text-[11px]">
                          <UserPlus strokeWidth={1.25} className="h-3 w-3" />
                          Invite
                        </button>
                      </form>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {activeGroup.members.map((m) => (
                        <span
                          key={m.id}
                          className="inline-flex items-center gap-2 border border-[var(--hairline-rule)] px-2.5 py-1 text-xs text-[var(--ink-primary)]"
                        >
                          <span>{m.user.name}</span>
                          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                            {m.role}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 02 / Shared Reading List */}
                <div className="athena-card p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline-rule)] pb-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                        02 / SHARED READING LIST ({activeGroup.books.length})
                      </p>
                      <h3 className="mt-0.5 font-serif text-xl text-[var(--ink-primary)]">
                        Club Curriculum Volumes
                      </h3>
                    </div>

                    <div className="relative w-64">
                      <Search
                        strokeWidth={1.25}
                        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-secondary)]"
                      />
                      <input
                        type="text"
                        value={bookQuery}
                        onChange={(e) => setBookQuery(e.target.value)}
                        placeholder="Search catalog to add book..."
                        className="h-9 w-full border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] pl-8 pr-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
                      />
                      {bookResults.length > 0 && (
                        <ul className="absolute right-0 top-10 z-20 w-80 divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]">
                          {bookResults.map((bk) => (
                            <li
                              key={bk.id}
                              className="flex items-center justify-between gap-2 p-2.5 text-xs hover:bg-surface/40"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-serif text-sm text-[var(--ink-primary)]">
                                  {bk.title}
                                </p>
                                <p className="truncate text-[10px] text-[var(--ink-secondary)]">
                                  {bk.author}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleAddBook(bk.id)}
                                className="swiss-btn-ghost h-7 shrink-0 px-2 text-[10px]"
                              >
                                + Add
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {activeGroup.books.length === 0 ? (
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Search the catalog above to pin shared volumes for your study group.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)]">
                      {activeGroup.books.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-4 p-3.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <BookOpen
                              strokeWidth={1.25}
                              className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/books/${entry.book.id}`}
                                className="block truncate font-serif text-lg text-[var(--ink-primary)] hover:underline"
                              >
                                {entry.book.title}
                              </Link>
                              <p className="text-xs text-[var(--ink-secondary)]">
                                {entry.book.author} · {entry.book.category}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveBook(entry.bookId)}
                            className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] hover:text-[var(--oxblood)]"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 03 / Group Room Reservations */}
                <div className="athena-card p-6 space-y-4">
                  <div className="border-b border-[var(--hairline-rule)] pb-3">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      03 / GROUP ROOM RESERVATIONS ({activeGroup.bookings.length})
                    </p>
                    <h3 className="mt-0.5 font-serif text-xl text-[var(--ink-primary)]">
                      Schedule Study Session
                    </h3>
                  </div>

                  <form
                    onSubmit={handleGroupBooking}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
                  >
                    <Select value={gbRoom} onChange={(e) => setGbRoom(e.target.value)}>
                      {GROUP_ROOMS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </Select>
                    <Input
                      type="date"
                      value={gbDate}
                      onChange={(e) => setGbDate(e.target.value)}
                      required
                    />
                    <Input
                      type="time"
                      value={gbStart}
                      onChange={(e) => setGbStart(e.target.value)}
                      required
                    />
                    <Input
                      type="time"
                      value={gbEnd}
                      onChange={(e) => setGbEnd(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      disabled={bookingBusy}
                      className="athena-btn-primary h-11 px-3 text-xs"
                    >
                      {bookingBusy ? 'Booking...' : 'Book Room'}
                    </button>
                    <div className="sm:col-span-2 lg:col-span-5">
                      <Input
                        type="text"
                        placeholder="Session agenda (optional, e.g. Chapter 4 Architecture Review)"
                        value={gbTitle}
                        onChange={(e) => setGbTitle(e.target.value)}
                      />
                    </div>
                  </form>

                  {activeGroup.bookings.length > 0 && (
                    <ul className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)]">
                      {activeGroup.bookings.map((gb) => (
                        <li
                          key={gb.id}
                          className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs"
                        >
                          <div>
                            <p className="font-medium text-[var(--ink-primary)]">
                              {gb.title || activeGroup.name} · {gb.booking.roomName}
                            </p>
                            <p className="tabular-mono mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                              <Calendar strokeWidth={1.25} className="h-3 w-3" />
                              {new Date(gb.booking.bookingDate).toLocaleDateString()} ·{' '}
                              {new Date(gb.booking.startTime).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}{' '}
                              –{' '}
                              {new Date(gb.booking.endTime).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-olive)]">
                            {gb.booking.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
