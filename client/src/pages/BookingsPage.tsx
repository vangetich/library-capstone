import React, { useEffect, useState } from 'react';
import { Calendar, Clock, AlertCircle, CheckCircle2, XCircle, DoorOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { BookingStatus } from '../types';
import { FormField, Input } from '../components/ui/FormControls';

interface BookingRecord {
  id: string;
  roomName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
}

const ROOMS = [
  { name: 'Study Room A', capacity: '4 People • Whiteboard & Display' },
  { name: 'Study Room B', capacity: '6 People • Video Conferencing' },
  { name: 'Quiet Pod 1', capacity: '1–2 People • Sound-Insulated' },
  { name: 'Collaboration Lab', capacity: '10 People • Dual Monitors' },
];

export const BookingsPage: React.FC = () => {
  const tomorrowStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();

  const [roomName, setRoomName] = useState(ROOMS[0].name);
  const [bookingDate, setBookingDate] = useState(tomorrowStr);
  const [startHour, setStartHour] = useState('14:00');
  const [endHour, setEndHour] = useState('16:00');

  const [myBookings, setMyBookings] = useState<BookingRecord[]>([]);
  const [roomSchedule, setRoomSchedule] = useState<BookingRecord[]>([]);
  const [conflictError, setConflictError] = useState('');
  const [timeFieldError, setTimeFieldError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [mineRes, scheduleRes] = await Promise.all([
        api.get('/bookings/me'),
        api.get('/bookings/schedule', { params: { roomName, date: bookingDate } }),
      ]);
      setMyBookings(mineRes.data.bookings);
      setRoomSchedule(scheduleRes.data.schedule);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [roomName, bookingDate]);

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
      <div className="border-b border-stonehair/80 pb-5 dark:border-obsidian-border">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-bronze dark:text-bronze-light">
          Quiet Rooms &amp; Labs
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink dark:text-[#F5F1EA]">
          Study Space Booking
        </h1>
        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
          Reserve quiet pods or group rooms with automatic conflict prevention
        </p>
      </div>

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
