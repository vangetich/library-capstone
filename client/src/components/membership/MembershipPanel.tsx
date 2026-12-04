import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  IdCard,
  KeyRound,
  Lock,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { MembershipPayment, MembershipStatus } from '../../types';

interface MembershipSummaryResponse {
  memberId: string | null;
  hasPermanentPin: boolean;
  pinSetAt: string | null;
  membershipStatus: MembershipStatus;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  trialDaysRemaining: number;
  membershipPaidAt: string | null;
  membershipFeeCents: number;
  canBorrowOrBook: boolean;
}

const STATUS_BADGE: Record<
  MembershipStatus,
  { label: string; className: string }
> = {
  TRIAL: {
    label: '14-DAY FREE TRIAL',
    className: 'border-[var(--accent-ochre)] bg-[var(--accent-ochre)]/10 text-[var(--accent-ochre)]',
  },
  ACTIVE: {
    label: 'ACTIVE LIFETIME MEMBER',
    className: 'border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 text-[var(--accent-olive)]',
  },
  EXPIRED: {
    label: 'TRIAL EXPIRED · FEE DUE',
    className: 'border-[var(--oxblood)] bg-[var(--oxblood)]/10 text-[var(--oxblood)]',
  },
  SUSPENDED: {
    label: 'SUSPENDED',
    className: 'border-[var(--oxblood)] bg-[var(--oxblood)]/10 text-[var(--oxblood)]',
  },
};

export const MembershipPanel: React.FC = () => {
  const { refreshSession } = useAuth();
  const [membership, setMembership] = useState<MembershipSummaryResponse | null>(null);
  const [payments, setPayments] = useState<MembershipPayment[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'CARD_SIMULATED' | 'LIBRARY_DESK'>('CARD_SIMULATED');
  const [cardLast4, setCardLast4] = useState('4242');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchStatus = useCallback(async () => {
    try {
      const res = await api.get('/membership/status');
      setMembership(res.data.membership);
      setPayments(res.data.payments || []);
    } catch {
      // Handled silently if unavailable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleActivateMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(pin.trim())) {
      setError('Enter your permanent 6-digit security PIN to authorize payment.');
      return;
    }

    if (paymentMethod === 'CARD_SIMULATED' && !/^\d{4}$/.test(cardLast4.trim())) {
      setError('Enter 4 numeric digits for card reference.');
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await api.post('/membership/activate', {
        pin: pin.trim(),
        paymentMethod,
        ...(paymentMethod === 'CARD_SIMULATED' ? { cardLast4: cardLast4.trim() } : {}),
        idempotencyKey,
      });

      setMembership(res.data.membership);
      if (res.data.payment) {
        setPayments((prev) => [
          res.data.payment,
          ...prev.filter((p) => p.id !== res.data.payment.id),
        ]);
      }
      setPin('');
      setShowCheckout(false);
      await refreshSession();
      toast.success(`Membership activated! Receipt ${res.data.payment.receiptNumber}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to process one-time membership fee.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !membership) {
    return (
      <section className="athena-card p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
          Loading membership credential...
        </p>
      </section>
    );
  }

  const badge = STATUS_BADGE[membership.membershipStatus];
  const feeDollars = ((membership.membershipFeeCents || 1500) / 100).toFixed(2);
  const canPay =
    membership.membershipStatus === 'TRIAL' || membership.membershipStatus === 'EXPIRED';

  return (
    <section className="athena-card p-6 md:p-8" aria-label="Library Membership Credential">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--hairline-rule)] pb-5 md:flex-row md:items-center">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            02 / LIBRARY CREDENTIAL · ID &amp; ONE-TIME MEMBERSHIP
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-normal text-[var(--ink-primary)]">
            Member Identity &amp; Access Pass
          </h2>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 self-start border px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] md:self-auto ${badge.className}`}
        >
          <ShieldCheck strokeWidth={1.25} className="h-3.5 w-3.5" />
          {badge.label}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {/* Member ID */}
        <div className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-4">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            <IdCard strokeWidth={1.25} className="h-3.5 w-3.5" />
            Library Member ID
          </div>
          <p className="mt-2 font-mono text-lg font-semibold tracking-[0.06em] text-[var(--ink-primary)]">
            {membership.memberId || 'PENDING'}
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
            Accepted for ID + PIN sign-in
          </p>
        </div>

        {/* Permanent PIN */}
        <div className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-4">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            <Lock strokeWidth={1.25} className="h-3.5 w-3.5" />
            Permanent Security PIN
          </div>
          <p className="mt-2 font-mono text-lg font-semibold tracking-[0.12em] text-[var(--ink-primary)]">
            {membership.hasPermanentPin ? '•••••• (LOCKED)' : 'NOT ISSUED'}
          </p>
          <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
            Immutable anti-fraud verification
          </p>
        </div>

        {/* Trial / One-time Fee Status */}
        <div className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-4">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            <CreditCard strokeWidth={1.25} className="h-3.5 w-3.5" />
            Membership Plan
          </div>
          {membership.membershipStatus === 'ACTIVE' ? (
            <>
              <p className="mt-2 font-mono text-lg font-semibold text-[var(--accent-olive)]">
                PAID (${feeDollars} ONE-TIME)
              </p>
              <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
                Settled{' '}
                {membership.membershipPaidAt
                  ? new Date(membership.membershipPaidAt).toLocaleDateString()
                  : 'Verified'}
              </p>
            </>
          ) : membership.membershipStatus === 'TRIAL' ? (
            <>
              <p className="mt-2 font-mono text-lg font-semibold text-[var(--accent-ochre)]">
                {membership.trialDaysRemaining} DAY(S) LEFT
              </p>
              <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
                Free habit-building trial · ${feeDollars} one-time after
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 font-mono text-lg font-semibold text-[var(--oxblood)]">
                ACTION REQUIRED
              </p>
              <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
                One-time ${feeDollars} fee restores borrowing &amp; bookings
              </p>
            </>
          )}
        </div>
      </div>

      {/* One-Time Activation Call-to-Action / Checkout */}
      {canPay && (
        <div className="mt-5 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-5">
          {!showCheckout ? (
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                  Upgrade to Permanent Lifetime Membership — ${feeDollars} One-Time
                </p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Keep your reading habit going beyond the 14-day trial with a single one-time activation fee. Verified by your permanent 6-digit PIN.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCheckout(true)}
                className="athena-btn-primary h-10 shrink-0 px-5"
              >
                Pay ${feeDollars} One-Time Fee
              </button>
            </div>
          ) : (
            <form onSubmit={handleActivateMembership} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                  One-Time Membership Settlement (${feeDollars} USD)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowCheckout(false);
                    setError('');
                  }}
                  className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  Cancel
                </button>
              </div>

              {error && (
                <div className="flex items-center gap-2 border border-[var(--oxblood)] bg-[var(--canvas-secondary)] p-3 font-mono text-[11px] text-[var(--oxblood)]">
                  <AlertCircle strokeWidth={1.25} className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as 'CARD_SIMULATED' | 'LIBRARY_DESK')
                    }
                    className="h-10 w-full border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-3 font-mono text-xs text-[var(--ink-primary)]"
                  >
                    <option value="CARD_SIMULATED">Card (Instant Online)</option>
                    <option value="LIBRARY_DESK">Library Desk Voucher</option>
                  </select>
                </div>

                {paymentMethod === 'CARD_SIMULATED' && (
                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      Card Last 4 Digits
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      className="h-10 w-full border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-3 font-mono text-xs text-[var(--ink-primary)]"
                      placeholder="4242"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    Permanent 6-Digit PIN
                  </label>
                  <div className="relative">
                    <KeyRound
                      strokeWidth={1.25}
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-secondary)]"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      className="h-10 w-full border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] pl-9 pr-3 font-mono text-xs tracking-[0.2em] text-[var(--ink-primary)]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="athena-btn-primary h-10 px-6"
                >
                  {submitting ? 'Authorizing...' : `Confirm $${feeDollars} One-Time Payment`}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Payment Receipts */}
      {payments.length > 0 && (
        <div className="mt-5 border-t border-[var(--hairline-rule)] pt-4">
          <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            <Receipt strokeWidth={1.25} className="h-3.5 w-3.5" />
            Membership Payment Ledger
          </p>
          <div className="space-y-2">
            {payments.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3.5 py-2.5 font-mono text-[11px]"
              >
                <span className="flex items-center gap-2 text-[var(--ink-primary)]">
                  <CheckCircle2 strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--accent-olive)]" />
                  {p.receiptNumber}
                </span>
                <span className="text-[var(--ink-secondary)]">
                  {p.paymentMethod === 'CARD_SIMULATED'
                    ? `CARD •••• ${p.cardLast4 || '0000'}`
                    : 'LIBRARY DESK'}
                </span>
                <span className="text-[var(--ink-secondary)]">
                  {new Date(p.paidAt).toLocaleDateString()}
                </span>
                <span className="font-semibold text-[var(--accent-olive)]">
                  ${(p.amountCents / 100).toFixed(2)} {p.currency}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
