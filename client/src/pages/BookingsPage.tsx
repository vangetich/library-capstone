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
          <h2 className="font-serif text-xl font-bold text-ink dark:text-[#F5F1EA]">
            New Space Reservation
          </h2>

          {conflictError && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{conflictError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {/* Room Selection Grid */}
            <FormField label="Select Space">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {ROOMS.map((room) => (
                  <button
                    key={room.name}
                    type="button"
                    onClick={() => {
                      setRoomName(room.name);
                      setConflictError('');
                    }}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                      roomName === room.name
                        ? 'border-bronze bg-bronze/10 ring-1 ring-bronze dark:border-bronze-light dark:bg-bronze/15 dark:ring-bronze-light'
                        : 'border-stonehair bg-white/70 hover:border-bronze/40 dark:border-obsidian-border dark:bg-obsidian/70 dark:hover:border-bronze/40'
                    }`}
                  >
                    <DoorOpen
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        roomName === room.name
                          ? 'text-bronze-dark dark:text-bronze-light'
                          : 'text-ink-muted dark:text-stone-400'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-ink dark:text-[#F5F1EA]">
                        {room.name}
                      </p>
                      <p className="text-xs text-ink-muted dark:text-stone-400">{room.capacity}</p>
                    </div>
                  </button>
                ))}
              </div>
            </FormField>

            {/* Standardized Date & Time Inputs (uniform h-11, rounded-xl, border, ring) */}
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

            <button
              type="submit"
              disabled={submitting}
              className="athena-btn-primary h-11 w-full rounded-xl sm:w-auto sm:px-6"
            >
              {submitting ? 'Checking Availability...' : 'Confirm Reservation'}
            </button>
          </form>
        </div>

        {/* Occupied Slots Preview for Selected Room & Date */}
        <div className="athena-card p-6">
          <h3 className="font-serif text-lg font-bold text-ink dark:text-[#F5F1EA]">
            Occupied Slots
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
            {roomName} on {new Date(`${bookingDate}T00:00:00`).toLocaleDateString()}
          </p>

          <div className="mt-4 space-y-2.5">
            {roomSchedule.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/60 p-4 text-center text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                All time slots are currently open for this room and date.
              </div>
            ) : (
              roomSchedule.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-xl border border-bronze/30 bg-bronze/10 px-3.5 py-2.5 text-xs dark:border-bronze/40 dark:bg-bronze/15"
                >
                  <span className="flex items-center gap-1.5 font-semibold text-ink dark:text-[#F5F1EA]">
                    <Clock className="h-3.5 w-3.5 text-bronze dark:text-bronze-light" />
                    {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                  </span>
                  <span className="rounded bg-bronze/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-bronze-dark dark:text-bronze-light">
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
        <h2 className="font-serif text-xl font-bold text-ink dark:text-[#F5F1EA]">
          My Reservations ({myBookings.length})
        </h2>

        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-stone-200/70 dark:bg-obsidian-surface" />
        ) : myBookings.length === 0 ? (
          <div className="athena-card p-8 text-center text-sm text-ink-muted dark:text-stone-400">
            You haven&apos;t reserved any study rooms yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {myBookings.map((b) => (
              <div key={b.id} className="athena-card flex items-center justify-between p-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-ink dark:text-[#F5F1EA]">{b.roomName}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        b.status === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : 'bg-stone-200/80 text-ink-muted dark:bg-white/10 dark:text-stone-400'
                      }`}
                    >
                      {b.status === 'CONFIRMED' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {b.status}
                    </span>
                  </div>

                  <p className="flex items-center gap-1.5 text-xs text-ink-muted dark:text-stone-400">
                    <Calendar className="h-3.5 w-3.5 text-bronze dark:text-bronze-light" />
                    {new Date(b.bookingDate).toLocaleDateString()} • {formatTime(b.startTime)} –{' '}
                    {formatTime(b.endTime)}
                  </p>
                </div>

                {b.status === 'CONFIRMED' && (
                  <button
                    onClick={() => handleCancel(b.id)}
                    className="rounded-lg border border-stonehair px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-obsidian-border dark:text-stone-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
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
