import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  DoorOpen,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Book } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { FOCUS_RING } from '../landing/types';

interface StudyGroupItem {
  id: string;
  name: string;
  topic?: string | null;
  inviteCode?: string;
  _count?: { members: number; books: number };
}

interface SpaceBookingConnectorModalProps {
  open: boolean;
  onClose: () => void;
  book: Pick<Book, 'id' | 'title' | 'author' | 'category' | 'callNumber'> | null;
  activeFolio?: { id: string; name: string } | null;
}

const ROOMS = [
  'Study Room A',
  'Study Room B',
  'Quiet Pod 1',
  'Collaboration Lab',
];

export const SpaceBookingConnectorModal: React.FC<SpaceBookingConnectorModalProps> = ({
  open,
  onClose,
  book,
  activeFolio = null,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'BOOKING' | 'GROUP'>('BOOKING');
  const [groups, setGroups] = useState<StudyGroupItem[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);

  // Booking form state
  const tomorrow = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();
  const [roomName, setRoomName] = useState(ROOMS[0]);
  const [bookingDate, setBookingDate] = useState(tomorrow);
  const [startHour, setStartHour] = useState('14:00');
  const [endHour, setEndHour] = useState('16:00');
  const [linkGroupId, setLinkGroupId] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  // Group attach state
  const [attachingGroupId, setAttachingGroupId] = useState<string | null>(null);
  const [attachedGroupIds, setAttachedGroupIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    setBookingError('');
    setBookingConfirmed(false);
    setAttachedGroupIds(new Set());

    if (!user) {
      setGroups([]);
      return;
    }

    setLoadingGroups(true);
    api
      .get('/groups')
      .then((res) => {
        const list: StudyGroupItem[] = res.data.myGroups || res.data.groups || [];
        setGroups(list);
      })
      .catch(() => setGroups([]))
      .finally(() => setLoadingGroups(false));
  }, [open, user]);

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

  const sessionTitle = activeFolio
    ? `Folio Seminar: ${activeFolio.name} — ${book.title}`
    : `Reading Session: ${book.title}${book.callNumber ? ` (${book.callNumber})` : ''}`;

  const handleReserveSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');

    if (!user) {
      toast.error('Please sign in to reserve a study space.');
      onClose();
      navigate('/login');
      return;
    }

    if (endHour <= startHour) {
      setBookingError('End time must be after start time.');
      return;
    }

    setSubmittingBooking(true);
    try {
      const startTime = `${bookingDate}T${startHour}:00`;
      const endTime = `${bookingDate}T${endHour}:00`;

      if (linkGroupId) {
        await api.post(`/groups/${linkGroupId}/bookings`, {
          roomName,
          bookingDate,
          startTime,
          endTime,
          title: sessionTitle.slice(0, 120),
        });
        // Also ensure the book is attached to that study group non-blockingly
        await api.post(`/groups/${linkGroupId}/books`, { bookId: book.id }).catch(() => {});
        toast.success(`Group study session booked in ${roomName}!`);
      } else {
        await api.post('/bookings', {
          roomName,
          bookingDate,
          startTime,
          endTime,
        });
        toast.success(`Reserved ${roomName} for your reading session!`);
      }
      setBookingConfirmed(true);
    } catch (err: any) {
      setBookingError(err.response?.data?.message || 'Unable to book this room slot.');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleAttachToGroup = async (groupId: string, groupName: string) => {
    if (!user) {
      toast.error('Please sign in to anchor works to a study group.');
      onClose();
      navigate('/login');
      return;
    }
    setAttachingGroupId(groupId);
    try {
      await api.post(`/groups/${groupId}/books`, { bookId: book.id });
      setAttachedGroupIds((prev) => new Set(prev).add(groupId));
      toast.success(`Anchored "${book.title}" to ${groupName}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Already attached or unable to add to group');
    } finally {
      setAttachingGroupId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Space Booking and Study Group Connector for ${book.title}`}
    >
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-[1px] dark:bg-black/65"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="swiss-modal-enter relative z-10 w-full max-w-lg border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--hairline-rule)] px-5 py-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
              ACTIVE LEARNING CONNECTOR · SPACE &amp; STUDY GROUPS
            </p>
            <h2 className="mt-1 truncate font-serif text-2xl font-normal text-[var(--ink-primary)]">
              {book.title}
            </h2>
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
              {book.callNumber ? `${book.callNumber} · ` : ''}
              {book.author}
              {activeFolio ? ` · Folio: ${activeFolio.name}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Space Booking Connector"
            className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] ${FOCUS_RING}`}
          >
            <X strokeWidth={1.5} className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div
          role="tablist"
          aria-label="Connector actions"
          className="grid grid-cols-2 border-b border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/40"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'BOOKING'}
            onClick={() => setTab('BOOKING')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors ${
              tab === 'BOOKING'
                ? 'border-b-2 border-[var(--accent-olive)] bg-[var(--canvas-primary)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <DoorOpen strokeWidth={1.5} className="h-3.5 w-3.5" />
            Book Study Space
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'GROUP'}
            onClick={() => setTab('GROUP')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 border-l border-[var(--hairline-rule)] font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors ${
              tab === 'GROUP'
                ? 'border-b-2 border-[var(--accent-olive)] bg-[var(--canvas-primary)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Users strokeWidth={1.5} className="h-3.5 w-3.5" />
            Anchor to Study Group
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          {!user ? (
            <div className="space-y-3 py-4 text-center">
              <p className="text-sm text-[var(--ink-secondary)]">
                Sign in with your Library Member ID or email to reserve a study room or anchor this
                text to a Study Group.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/login');
                }}
                className="athena-btn-primary min-h-[44px] px-6"
              >
                Sign In
              </button>
            </div>
          ) : tab === 'BOOKING' ? (
            bookingConfirmed ? (
              <div className="space-y-4 py-4 text-center">
                <CheckCircle2
                  strokeWidth={1.5}
                  className="mx-auto h-9 w-9 text-[var(--accent-olive)]"
                />
                <h3 className="font-serif text-2xl text-[var(--ink-primary)]">
                  Study Session Reserved
                </h3>
                <p className="text-xs text-[var(--ink-secondary)]">
                  <strong>{roomName}</strong> booked on {bookingDate} ({startHour}–{endHour}) for{' '}
                  <em>{book.title}</em>.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <Link
                    to="/bookings"
                    onClick={onClose}
                    className="swiss-btn-ghost min-h-[40px] gap-1 px-4 text-[10px]"
                  >
                    View My Bookings
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={onClose}
                    className="athena-btn-primary min-h-[40px] px-5 text-[10px]"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleReserveSpace} className="space-y-4">
                {bookingError && (
                  <div className="flex items-center gap-2 border border-[var(--oxblood)] p-3 font-mono text-[11px] text-[var(--oxblood)]">
                    <AlertCircle strokeWidth={1.5} className="h-4 w-4 shrink-0" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="conn-room"
                      className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
                    >
                      Room / Quiet Pod
                    </label>
                    <select
                      id="conn-room"
                      value={roomName}
                      onChange={(e) => setRoomName(e.target.value)}
                      className="athena-input h-10 font-mono text-xs"
                    >
                      {ROOMS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="conn-date"
                      className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
                    >
                      Date
                    </label>
                    <input
                      id="conn-date"
                      type="date"
                      required
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="athena-input h-10 font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="conn-start"
                      className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
                    >
                      Start Time
                    </label>
                    <input
                      id="conn-start"
                      type="time"
                      required
                      value={startHour}
                      onChange={(e) => setStartHour(e.target.value)}
                      className="athena-input h-10 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="conn-end"
                      className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
                    >
                      End Time
                    </label>
                    <input
                      id="conn-end"
                      type="time"
                      required
                      value={endHour}
                      onChange={(e) => setEndHour(e.target.value)}
                      className="athena-input h-10 font-mono text-xs"
                    />
                  </div>
                </div>

                {groups.length > 0 && (
                  <div>
                    <label
                      htmlFor="conn-group"
                      className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]"
                    >
                      Attach to Study Group (Optional)
                    </label>
                    <select
                      id="conn-group"
                      value={linkGroupId}
                      onChange={(e) => setLinkGroupId(e.target.value)}
                      className="athena-input h-10 font-mono text-xs"
                    >
                      <option value="">Solo Reading Session</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <Link
                    to="/bookings"
                    onClick={onClose}
                    className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    <Calendar className="h-3 w-3" />
                    Full Weekly Calendar
                  </Link>
                  <button
                    type="submit"
                    disabled={submittingBooking}
                    className="athena-btn-primary min-h-[44px] px-5 text-[10px]"
                  >
                    {submittingBooking ? 'Booking...' : 'Confirm Space Booking'}
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                Anchor <strong>{book.title}</strong>
                {book.callNumber ? ` (${book.callNumber})` : ''} to one of your Study Groups so your
                peers can study this primary text together.
              </p>

              {loadingGroups ? (
                <p className="font-mono text-xs text-[var(--ink-secondary)]">
                  Loading your study groups...
                </p>
              ) : groups.length === 0 ? (
                <div className="border border-[var(--hairline-rule)] p-5 text-center">
                  <p className="text-xs text-[var(--ink-secondary)]">
                    You haven&apos;t joined a Study Group yet.
                  </p>
                  <Link
                    to="/groups"
                    onClick={onClose}
                    className="athena-btn-primary mt-3 inline-flex min-h-[40px] items-center gap-1.5 px-4 text-[10px]"
                  >
                    Create or Join a Study Group
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)]">
                  {groups.map((g) => {
                    const attached = attachedGroupIds.has(g.id);
                    const busy = attachingGroupId === g.id;
                    return (
                      <li
                        key={g.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-serif text-lg text-[var(--ink-primary)]">
                            {g.name}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--ink-secondary)]">
                            {g.topic || 'General Reading Circle'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busy || attached}
                          onClick={() => handleAttachToGroup(g.id, g.name)}
                          className={`min-h-[38px] shrink-0 px-3 font-mono text-[10px] uppercase tracking-[0.1em] ${
                            attached
                              ? 'border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 text-[var(--accent-olive)]'
                              : 'athena-btn-primary'
                          }`}
                        >
                          {attached ? 'Anchored ✓' : busy ? 'Adding...' : 'Add to Group'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
