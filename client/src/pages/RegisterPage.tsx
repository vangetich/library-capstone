import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, BookOpen, CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { FormField, Input, extractFieldErrors } from '../components/ui/FormControls';
import { User } from '../types';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    pin?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [issuedCard, setIssuedCard] = useState<{ user: User; pinDisplay: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const nextErrors: { name?: string; email?: string; password?: string; pin?: string } = {};
    if (name.trim().length < 2) nextErrors.name = 'Name must be at least 2 characters.';
    if (!email.trim()) nextErrors.email = 'Please enter a valid email address.';
    if (password.length < 6) nextErrors.password = 'Password must be at least 6 characters.';
    if (pin.trim() && !/^\d{6}$/.test(pin.trim())) {
      nextErrors.pin = 'Permanent PIN must be exactly 6 numeric digits (or leave blank to auto-issue).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);

    try {
      const { user, issuedPin } = await register(name, email, password, pin.trim() || undefined);
      toast.success('Library ID & 14-day trial activated!');
      setIssuedCard({
        user,
        pinDisplay: issuedPin || pin.trim(),
      });
    } catch (err: any) {
      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) setFieldErrors(serverFields);
      setError(err.response?.data?.message || 'Failed to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (issuedCard) {
    return (
      <div className="mx-auto max-w-md pt-6">
        <div className="athena-card p-8">
          <div className="mb-5 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 text-[var(--accent-olive)]">
              <CheckCircle2 strokeWidth={1.25} className="h-5 w-5" />
            </div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
              01 / LIBRARY CREDENTIAL ISSUED
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
              Welcome, {issuedCard.user.name}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Your 14-day free trial is active. Save your permanent ID and PIN for secure sign-in.
            </p>
          </div>

          <div className="space-y-3 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-5">
            <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                Library Member ID
              </span>
              <span className="font-mono text-sm font-semibold tracking-[0.08em] text-[var(--ink-primary)]">
                {issuedCard.user.memberId}
              </span>
            </div>

            <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                Permanent Fraud-Lock PIN
              </span>
              <span className="font-mono text-sm font-semibold tracking-[0.18em] text-[var(--accent-ochre)]">
                {issuedCard.pinDisplay}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                Membership Phase
              </span>
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--accent-olive)]">
                14-DAY FREE TRIAL · $0 TODAY
              </span>
            </div>
          </div>

          <p className="mt-4 font-mono text-[10px] leading-relaxed text-[var(--ink-secondary)]">
            Your permanent PIN is cryptographically hashed and locked to prevent unauthorized account use. Settle the one-time $15.00 lifetime activation fee anytime in your User portal.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate('/scholar', { replace: true })}
              className="athena-btn-secondary h-11"
            >
              User Portal
            </button>
            <button
              type="button"
              onClick={() => navigate('/catalog', { replace: true })}
              className="athena-btn-primary h-11"
            >
              Enter Catalog
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md pt-6">
      <div className="athena-card p-8">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-primary)]">
            <BookOpen strokeWidth={1.25} className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-3xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
            Join AthenaLib
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Start with a 14-day free trial to build your reading habit
          </p>
        </div>

        <div className="mb-5 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-3.5">
          <div className="flex items-start gap-2.5">
            <ShieldCheck strokeWidth={1.25} className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-olive)]" />
            <div className="space-y-1 text-xs text-[var(--ink-secondary)]">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                14-Day Free Trial · One-Time $15.00 Thereafter
              </p>
              <p>
                Every new member receives a unique Library ID and a permanent 6-digit PIN to prevent fraud. No recurring subscriptions.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 border border-[var(--oxblood)] bg-[var(--canvas-primary)] p-3 font-mono text-[11px] text-[var(--oxblood)]">
            <AlertCircle strokeWidth={1.25} className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Full Name" htmlFor="name" error={fieldErrors.name}>
            <Input
              id="name"
              type="text"
              required
              minLength={2}
              value={name}
              hasError={Boolean(fieldErrors.name)}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Alex Morgan"
            />
          </FormField>

          <FormField label="Email Address" htmlFor="email" error={fieldErrors.email}>
            <Input
              id="email"
              type="email"
              required
              value={email}
              hasError={Boolean(fieldErrors.email)}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="alex@library.com"
            />
          </FormField>

          <FormField
            label="Password"
            htmlFor="password"
            helperText="Minimum 6 characters."
            error={fieldErrors.password}
          >
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              hasError={Boolean(fieldErrors.password)}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }}
              placeholder="••••••••"
            />
          </FormField>

          <FormField
            label="Permanent 6-Digit Security PIN (Optional)"
            htmlFor="pin"
            helperText="Locked permanently once issued to prevent fraud. Leave blank to auto-generate."
            error={fieldErrors.pin}
          >
            <div className="relative">
              <KeyRound
                strokeWidth={1.25}
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-secondary)]"
              />
              <Input
                id="pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                hasError={Boolean(fieldErrors.pin)}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setPin(digitsOnly);
                  setFieldErrors((prev) => ({ ...prev, pin: undefined }));
                }}
                placeholder="e.g. 482917"
                className="pl-9 font-mono tracking-[0.2em]"
              />
            </div>
          </FormField>

          <button
            type="submit"
            disabled={submitting}
            className="athena-btn-primary h-11 w-full"
          >
            {submitting ? 'Issuing Library ID...' : 'Start 14-Day Free Trial'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--ink-secondary)]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-[var(--ink-primary)] underline decoration-[var(--hairline-rule)] underline-offset-4 hover:decoration-[var(--ink-primary)]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
