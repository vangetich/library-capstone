import React, { useEffect, useState } from 'react';
import { Calendar, Clock, AlertCircle, CheckCircle2, XCircle, DoorOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { BookingStatus } from '../types';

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
    setSubmitting(true);

    const startTime = new Date(`${bookingDate}T${startHour}:00`).toISOString();
    const endTime = new Date(`${bookingDate}T${endHour}:00`).toISOString();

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
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Study Space Booking</h1>
        <p className="text-sm text-slate-500">
          Reserve quiet pods or group rooms with automatic conflict prevention
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Booking Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">New Space Reservation</h2>

          {conflictError && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
              <span>{conflictError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {/* Room Selection Grid */}
            <div>
              <label className="block text-sm font-medium text-slate-700">Select Space</label>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                        ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <DoorOpen
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        roomName === room.name ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{room.name}</p>
                      <p className="text-xs text-slate-500">{room.capacity}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Date & Time Inputs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="bookingDate" className="block text-sm font-medium text-slate-700">
                  Date
                </label>
                <input
                  id="bookingDate"
                  type="date"
                  required
                  value={bookingDate}
                  onChange={(e) => {
                    setBookingDate(e.target.value);
                    setConflictError('');
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label htmlFor="startTime" className="block text-sm font-medium text-slate-700">
                  Start Time
                </label>
                <input
                  id="startTime"
                  type="time"
                  required
                  value={startHour}
                  onChange={(e) => {
                    setStartHour(e.target.value);
                    setConflictError('');
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label htmlFor="endTime" className="block text-sm font-medium text-slate-700">
                  End Time
                </label>
                <input
                  id="endTime"
                  type="time"
                  required
                  value={endHour}
                  onChange={(e) => {
                    setEndHour(e.target.value);
                    setConflictError('');
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 sm:w-auto sm:px-6"
            >
              {submitting ? 'Checking Availability...' : 'Confirm Reservation'}
            </button>
          </form>
        </div>

        {/* Occupied Slots Preview for Selected Room & Date */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">Occupied Slots</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {roomName} on {new Date(`${bookingDate}T00:00:00`).toLocaleDateString()}
          </p>

          <div className="mt-4 space-y-2.5">
            {roomSchedule.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 p-4 text-center text-xs font-medium text-emerald-700">
                All time slots are currently open for this room and date.
              </div>
            ) : (
              roomSchedule.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs"
                >
                  <span className="flex items-center gap-1.5 font-semibold text-amber-900">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                  </span>
                  <span className="rounded bg-amber-200/70 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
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
        <h2 className="text-lg font-bold text-slate-900">My Reservations ({myBookings.length})</h2>

        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        ) : myBookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            You haven&apos;t reserved any study rooms yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {myBookings.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{b.roomName}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        b.status === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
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

                  <p className="flex items-center gap-1.5 text-xs text-slate-600">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {new Date(b.bookingDate).toLocaleDateString()} • {formatTime(b.startTime)} –{' '}
                    {formatTime(b.endTime)}
                  </p>
                </div>

                {b.status === 'CONFIRMED' && (
                  <button
                    onClick={() => handleCancel(b.id)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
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