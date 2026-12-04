import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  DoorOpen,
  ChevronLeft,
  ChevronRight,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { BookingStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { FormField, Input } from '../components/ui/FormControls';
import { ErrorState } from '../components/ui/StateViews';

interface BookingRecord {
  id: string;
  userId?: string;
  roomName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  groupBooking?: {
    title?: string | null;
    group?: { id: string; name: string };
  } | null;
}

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

function getWeekStartIso(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function addDaysIso(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

const ROOMS = [
  { name: 'Study Room A', capacity: '4 People • Whiteboard & Display' },
  { name: 'Study Room B', capacity: '6 People • Video Conferencing' },
  { name: 'Quiet Pod 1', capacity: '1–2 People • Sound-Insulated' },
  { name: 'Collaboration Lab', capacity: '10 People • Dual Monitors' },
];

export const BookingsPage: React.FC = () => {
  const { user } = useAuth();
  const tomorrowStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();

  const [roomName, setRoomName] = useState(ROOMS[0].name);
  const [bookingDate, setBookingDate] = useState(tomorrowStr);
  const [weekStart, setWeekStart] = useState(() => getWeekStartIso(tomorrowStr));
  const [startHour, setStartHour] = useState('14:00');
  const [endHour, setEndHour] = useState('16:00');

  const [myBookings, setMyBookings] = useState<BookingRecord[]>([]);
  const [roomSchedule, setRoomSchedule] = useState<BookingRecord[]>([]);
  const [weeklySchedule, setWeeklySchedule] = useState<BookingRecord[]>([]);
  const [conflictError, setConflictError] = useState('');
  const [timeFieldError, setTimeFieldError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadData = async () => {
    setLoadError('');
    try {
      const [mineRes, scheduleRes, weeklyRes] = await Promise.all([
        api.get('/bookings/me'),
        api.get('/bookings/schedule', { params: { roomName, date: bookingDate } }),
        api
          .get('/bookings/weekly', { params: { roomName, weekStart } })
          .catch(() => ({ data: { schedule: [] } })),
      ]);
      setMyBookings(mineRes.data.bookings);
      setRoomSchedule(scheduleRes.data.schedule);
      setWeeklySchedule(weeklyRes.data.schedule || []);
    } catch {
      setLoadError('Unable to load study space bookings. Please retry.');
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [roomName, bookingDate, weekStart]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysIso(weekStart, i);
      const d = new Date(`${iso}T00:00:00`);
      return {
        iso,
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
        dayNum: d.getDate(),
        month: d.toLocaleDateString('en-US', { month: 'short' }),
      };
    });
  }, [weekStart]);

  const getSlotBooking = (dayIso: string, hour: number): BookingRecord | null => {
    const slotStart = new Date(`${dayIso}T${String(hour).padStart(2, '0')}:00:00`);
    const slotEnd = new Date(`${dayIso}T${String(hour + 1).padStart(2, '0')}:00:00`);
    return (
      weeklySchedule.find((bk) => {
        const s = new Date(bk.startTime);
        const e = new Date(bk.endTime);
        return s < slotEnd && e > slotStart;
      }) || null
    );
  };

  const handleSelectCalendarSlot = (dayIso: string, hour: number) => {
    const startStr = `${String(hour).padStart(2, '0')}:00`;
    const endStr = `${String(hour + 1).padStart(2, '0')}:00`;
    setBookingDate(dayIso);
    setStartHour(startStr);
    setEndHour(endStr);
    setConflictError('');
    setTimeFieldError('');
    toast.success(`Selected ${roomName} · ${dayIso} (${startStr}–${endStr})`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError('');
    setTimeFieldError('');

    const startDateObj = new Date(`${bookingDate}T${startHour}:00`);
    const endDateObj = new Date(`${bookingDate}T${endHour}:00`);

    if (endDateObj <= startDateObj) {
      setTimeFieldError('End time must be after start time.');
      return;
    }

    setSubmitting(true);

    const startTime = startDateObj.toISOString();
    const endTime = endDateObj.toISOString();

    try {
      await api.post('/bookings', {
        roomName,
        bookingDate: `${bookingDate}T00:00:00.000Z`,
        startTime,
        endTime,
      });
      toast.success(`${roomName} reserved!`);
      await loadData();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Unable to complete reservation';
      setConflictError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await api.patch(`/bookings/${id}/cancel`);
      toast.success('Reservation cancelled');
      await loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to cancel reservation');
    }
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 border-b border-stonehair/80 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-obsidian-border">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-bronze dark:text-bronze-light">
            Quiet Rooms &amp; Labs
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-ink dark:text-[#F5F1EA]">
            Study Space Booking
          </h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
            Reserve quiet pods or group rooms with automatic conflict prevention &amp; weekly
            calendar availability
          </p>
        </div>
        <Link to="/groups" className="swiss-btn-ghost h-9 gap-1.5 px-3 text-xs">
          <Users strokeWidth={1.25} className="h-3.5 w-3.5" />
          Book With Study Group →
        </Link>
      </div>

      {loadError && (
        <ErrorState
          title="Room Schedule Unavailable"
          message={loadError}
          onRetry={loadData}
        />
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Booking Form */}
        <div className="athena-card p-6 lg:col-span-2">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            01 / SPACE &amp; SCHEDULE
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
            New Space Reservation
          </h2>

          {conflictError && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2.5 border border-[var(--oxblood)] bg-[var(--canvas-primary)] px-3.5 py-2.5 font-mono text-[11px] text-[var(--oxblood)]"
            >
              <AlertCircle strokeWidth={1.25} className="h-4 w-4 shrink-0" />
              <span>{conflictError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-6">
            {/* Room Selection Grid */}
            <FormField label="Select Space">
              <div className="grid grid-cols-1 gap-0 border-l border-t border-[var(--hairline-rule)] sm:grid-cols-2">
                {ROOMS.map((room) => (
                  <button
                    key={room.name}
                    type="button"
                    onClick={() => {
                      setRoomName(room.name);
                      setConflictError('');
                    }}
                    className={`flex items-start gap-3 border-b border-r border-[var(--hairline-rule)] p-3.5 text-left transition-colors duration-150 ${
                      roomName === room.name
                        ? 'bg-surface/70 text-[var(--ink-primary)] dark:bg-white/[0.06]'
                        : 'bg-[var(--canvas-primary)] hover:bg-surface/40 dark:hover:bg-white/[0.02]'
                    }`}
                  >
                    <DoorOpen
                      strokeWidth={1.25}
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        roomName === room.name
                          ? 'text-[var(--accent-olive)]'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-[var(--ink-primary)]">{room.name}</p>
                        {roomName === room.name && (
                          <span className="h-1.5 w-1.5 bg-[var(--accent-olive)]" />
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
                        {room.capacity}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </FormField>

            {/* Standardized Date & Time Inputs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Date" htmlFor="bookingDate" helperText="Local reservation day.">
                <Input
                  id="bookingDate"
                  type="date"
                  required
                  value={bookingDate}
                  onChange={(e) => {
                    setBookingDate(e.target.value);
                    setConflictError('');
                  }}
                />
              </FormField>

              <FormField label="Start Time" htmlFor="startTime" helperText="Check-in hour.">
                <Input
                  id="startTime"
                  type="time"
                  required
                  value={startHour}
                  hasError={Boolean(timeFieldError)}
                  onChange={(e) => {
                    setStartHour(e.target.value);
                    setConflictError('');
                    setTimeFieldError('');
                  }}
                />
              </FormField>

              <FormField
                label="End Time"
                htmlFor="endTime"
                helperText="Back-to-back slots allowed."
                error={timeFieldError}
              >
                <Input
                  id="endTime"
                  type="time"
                  required
                  value={endHour}
                  hasError={Boolean(timeFieldError)}
                  onChange={(e) => {
                    setEndHour(e.target.value);
                    setConflictError('');
                    setTimeFieldError('');
                  }}
                />
              </FormField>
            </div>

            <div className="border-t border-[var(--hairline-rule)] pt-4">
              <button
                type="submit"
                disabled={submitting}
                className="athena-btn-primary h-11 w-full sm:w-auto sm:px-6"
              >
                {submitting ? 'Checking Availability...' : 'Confirm Reservation'}
              </button>
            </div>
          </form>
        </div>

        {/* Occupied Slots Preview for Selected Room & Date */}
        <div className="athena-card p-6">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            02 / AVAILABILITY
          </p>
          <h3 className="mt-1.5 font-serif text-xl font-normal leading-[1.12] text-[var(--ink-primary)]">
            Occupied Slots
          </h3>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
            {roomName} · {new Date(`${bookingDate}T00:00:00`).toLocaleDateString()}
          </p>

          <div className="mt-4 space-y-2.5">
            {roomSchedule.length === 0 ? (
              <div className="border border-dashed border-[var(--accent-olive)]/50 bg-[var(--canvas-primary)] p-4 text-center font-mono text-[11px] text-[var(--accent-olive)]">
                All time slots are currently open for this room and date.
              </div>
            ) : (
              roomSchedule.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between border border-[var(--hairline-rule)] bg-surface/40 px-3.5 py-2.5 text-xs"
                >
                  <span className="tabular-mono flex items-center gap-1.5 text-[var(--ink-primary)]">
                    <Clock strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                    {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                    Reserved
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 03 / Interactive Weekly Calendar View */}
      <section aria-label="Weekly Room Calendar" className="athena-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-rule)] px-6 py-4">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              03 / WEEKLY CALENDAR VIEW · {roomName.toUpperCase()}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
              7-Day Slot Availability
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]" />
                Open
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[var(--accent-olive)]" />
                Yours
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[var(--ink-secondary)]/35" />
                Occupied
              </span>
            </div>

            <div className="inline-flex border border-[var(--hairline-rule)]">
              <button
                type="button"
                onClick={() => setWeekStart((prev) => addDaysIso(prev, -7))}
                aria-label="Previous week"
                className="flex h-8 w-8 items-center justify-center border-r border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <ChevronLeft strokeWidth={1.25} className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setWeekStart(getWeekStartIso(tomorrowStr))}
                className="h-8 border-r border-[var(--hairline-rule)] px-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-primary)] hover:bg-surface/40"
              >
                This Week
              </button>
              <button
                type="button"
                onClick={() => setWeekStart((prev) => addDaysIso(prev, 7))}
                aria-label="Next week"
                className="flex h-8 w-8 items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <ChevronRight strokeWidth={1.25} className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--hairline-rule)] bg-surface/40">
                <th className="w-20 border-r border-[var(--hairline-rule)] px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  HOUR
                </th>
                {weekDays.map((day) => {
                  const isSelectedDay = day.iso === bookingDate;
                  return (
                    <th
                      key={day.iso}
                      className={`border-r border-[var(--hairline-rule)] px-3 py-2.5 text-center last:border-r-0 ${
                        isSelectedDay ? 'bg-[var(--accent-olive)]/10' : ''
                      }`}
                    >
                      <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                        {day.weekday}
                      </span>
                      <span className="tabular-mono font-mono text-xs font-medium text-[var(--ink-primary)]">
                        {day.month} {day.dayNum}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-rule)]">
              {HOURS.map((hour) => (
                <tr key={hour}>
                  <td className="tabular-mono border-r border-[var(--hairline-rule)] px-3 py-2 font-mono text-[10px] text-[var(--ink-secondary)]">
                    {String(hour).padStart(2, '0')}:00
                  </td>
                  {weekDays.map((day) => {
                    const slotBk = getSlotBooking(day.iso, hour);
                    const isMine = Boolean(slotBk && user && slotBk.userId === user.id);
                    const isSelectedCell =
                      day.iso === bookingDate && startHour === `${String(hour).padStart(2, '0')}:00`;

                    if (slotBk) {
                      return (
                        <td
                          key={day.iso}
                          className={`border-r border-[var(--hairline-rule)] px-2 py-2 text-center last:border-r-0 ${
                            isMine
                              ? 'bg-[var(--accent-olive)]/15 text-[var(--accent-olive)]'
                              : 'bg-surface/60 text-[var(--ink-secondary)]'
                          }`}
                        >
                          <span className="block truncate font-mono text-[9px] font-medium uppercase tracking-[0.08em]">
                            {slotBk.groupBooking?.group?.name
                              ? slotBk.groupBooking.group.name
                              : isMine
                              ? 'YOUR SLOT'
                              : 'OCCUPIED'}
                          </span>
                        </td>
                      );
                    }

                    return (
                      <td
                        key={day.iso}
                        className="border-r border-[var(--hairline-rule)] p-0 last:border-r-0"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectCalendarSlot(day.iso, hour)}
                          className={`flex h-9 w-full items-center justify-center font-mono text-[9px] uppercase tracking-[0.08em] transition-colors ${
                            isSelectedCell
                              ? 'bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                              : 'text-transparent hover:bg-surface/50 hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {isSelectedCell ? 'SELECTED' : '+ Pick'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* User's Booking History */}
      <div className="space-y-4">
        <h2 className="font-serif text-2xl font-normal leading-[1.12] text-[var(--ink-primary)]">
          My Reservations (<span className="tabular-mono">{myBookings.length}</span>)
        </h2>

        {loading ? (
          <div className="h-24 animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
        ) : myBookings.length === 0 ? (
          <div className="athena-card p-8 text-center text-sm text-[var(--ink-secondary)]">
            You haven&apos;t reserved any study rooms yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {myBookings.map((b) => (
              <div key={b.id} className="athena-card flex items-center justify-between p-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium text-[var(--ink-primary)]">{b.roomName}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                      {b.status === 'CONFIRMED' ? (
                        <CheckCircle2 strokeWidth={1.25} className="h-3 w-3 text-[var(--accent-olive)]" />
                      ) : (
                        <XCircle strokeWidth={1.25} className="h-3 w-3 text-[var(--ink-secondary)]" />
                      )}
                      {b.status}
                    </span>
                  </div>

                  <p className="tabular-mono flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
                    <Calendar strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                    {new Date(b.bookingDate).toLocaleDateString()} • {formatTime(b.startTime)} –{' '}
                    {formatTime(b.endTime)}
                  </p>
                </div>

                {b.status === 'CONFIRMED' && (
                  <button
                    onClick={() => handleCancel(b.id)}
                    className="swiss-btn-destructive h-8 px-3"
                  >
                    Cancel
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
