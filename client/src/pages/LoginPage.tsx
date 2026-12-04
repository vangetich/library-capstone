import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, BookOpen, IdCard, KeyRound, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { FormField, Input, extractFieldErrors } from '../components/ui/FormControls';

type LoginMode = 'email' | 'memberId';

export const LoginPage: React.FC = () => {
  const { login, loginWithPin } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<LoginMode>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [memberId, setMemberId] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    memberId?: string;
    pin?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const nextErrors: typeof fieldErrors = {};
    if (mode === 'email') {
      if (!email.trim()) nextErrors.email = 'Please enter your email address.';
      if (!password) nextErrors.password = 'Please enter your password.';
    } else {
      if (!memberId.trim()) nextErrors.memberId = 'Please enter your Library Member ID.';
      if (!/^\d{6}$/.test(pin.trim())) {
        nextErrors.pin = 'Permanent PIN must be exactly 6 digits.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);

    try {
      if (mode === 'email') {
        await login(email, password);
      } else {
        await loginWithPin(memberId, pin);
      }
      toast.success('Welcome back!');
      navigate('/catalog', { replace: true });
    } catch (err: any) {
      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) setFieldErrors(serverFields);
      setError(err.response?.data?.message || 'Failed to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role: 'USER' | 'ADMIN') => {
    setError('');
    setFieldErrors({});
    if (role === 'ADMIN') {
      setEmail('admin@library.com');
      setPassword('Admin123!');
      setMemberId('ATH-2026-000001');
      setPin('135790');
    } else {
      setEmail('user@library.com');
      setPassword('User123!');
      setMemberId('ATH-2026-100201');
      setPin('246810');
    }
  };

  return (
    <div className="mx-auto max-w-md pt-6">
      <div className="athena-card p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-primary)]">
            <BookOpen strokeWidth={1.25} className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-3xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
            Sign in to AthenaLib
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Use your Email or Library Member ID &amp; Permanent PIN
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Sign in method"
          className="mb-5 grid grid-cols-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'email'}
            onClick={() => {
              setMode('email');
              setError('');
              setFieldErrors({});
            }}
            className={`inline-flex h-8 items-center justify-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors ${
              mode === 'email'
                ? 'bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Mail strokeWidth={1.25} className="h-3.5 w-3.5" />
            Email
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'memberId'}
            onClick={() => {
              setMode('memberId');
              setError('');
              setFieldErrors({});
            }}
            className={`inline-flex h-8 items-center justify-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors ${
              mode === 'memberId'
                ? 'bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <IdCard strokeWidth={1.25} className="h-3.5 w-3.5" />
            ID &amp; PIN
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 border border-[var(--oxblood)] bg-[var(--canvas-primary)] p-3 font-mono text-[11px] text-[var(--oxblood)]">
            <AlertCircle strokeWidth={1.25} className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'email' ? (
            <>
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
                  placeholder="user@library.com"
                />
              </FormField>

              <FormField label="Password" htmlFor="password" error={fieldErrors.password}>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  hasError={Boolean(fieldErrors.password)}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="••••••••"
                />
              </FormField>
            </>
          ) : (
            <>
              <FormField label="Library Member ID" htmlFor="memberId" error={fieldErrors.memberId}>
                <Input
                  id="memberId"
                  type="text"
                  required
                  value={memberId}
                  hasError={Boolean(fieldErrors.memberId)}
                  onChange={(e) => {
                    setMemberId(e.target.value.toUpperCase());
                    setFieldErrors((prev) => ({ ...prev, memberId: undefined }));
                  }}
                  placeholder="ATH-2026-100201"
                  className="font-mono uppercase tracking-[0.08em]"
                />
              </FormField>

              <FormField
                label="Permanent 6-Digit PIN"
                htmlFor="login-pin"
                error={fieldErrors.pin}
              >
                <div className="relative">
                  <KeyRound
                    strokeWidth={1.25}
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-secondary)]"
                  />
                  <Input
                    id="login-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={pin}
                    hasError={Boolean(fieldErrors.pin)}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setPin(digitsOnly);
                      setFieldErrors((prev) => ({ ...prev, pin: undefined }));
                    }}
                    placeholder="••••••"
                    className="pl-9 font-mono tracking-[0.2em]"
                  />
                </div>
              </FormField>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="athena-btn-primary h-11 w-full"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Credential Fillers */}
        <div className="mt-6 border-t border-[var(--hairline-rule)] pt-4">
          <p className="mb-2.5 text-center font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            Quick Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('USER')}
              className="swiss-btn-ghost min-h-[44px] px-3 text-[10px] md:min-h-[36px]"
            >
              Fill Member Demo
            </button>
            <button
              type="button"
              onClick={() => fillDemo('ADMIN')}
              className="swiss-btn-ghost min-h-[44px] border-[var(--accent-olive)] px-3 text-[10px] text-[var(--accent-olive)] md:min-h-[36px]"
            >
              Fill Admin Demo
            </button>
          </div>
          {mode === 'memberId' && (
            <p className="mt-2.5 text-center font-mono text-[10px] leading-relaxed text-[var(--ink-secondary)]">
              Member: <span className="text-[var(--ink-primary)]">ATH-2026-100201</span> /{' '}
              <span className="text-[var(--ink-primary)]">246810</span> · Admin:{' '}
              <span className="text-[var(--ink-primary)]">ATH-2026-000001</span> /{' '}
              <span className="text-[var(--ink-primary)]">135790</span>
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-3 text-sm text-[var(--ink-secondary)]">
          <span>Don&apos;t have an account?</span>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="athena-btn-primary h-8 px-4 text-[10px]"
          >
            Join
          </button>
        </div>
      </div>
    </div>
  );
};
