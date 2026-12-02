import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { FormField, Input, extractFieldErrors } from '../components/ui/FormControls';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) nextErrors.email = 'Please enter your email address.';
    if (!password) nextErrors.password = 'Please enter your password.';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);

    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/catalog');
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
    } else {
      setEmail('user@library.com');
      setPassword('User123!');
    }
  };

  return (
    <div className="mx-auto max-w-md pt-6">
      <div className="athena-card p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-bronze/30 bg-ink text-parchment dark:border-bronze/40 dark:bg-bronze/20 dark:text-bronze-light">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-ink dark:text-[#F5F1EA]">
            Sign in to AthenaLib
          </h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
            Access your reading list, book borrows, and study spaces
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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

          <button
            type="submit"
            disabled={submitting}
            className="athena-btn-primary h-11 w-full rounded-xl"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Credential Fillers */}
        <div className="mt-6 border-t border-stonehair pt-4 dark:border-obsidian-border">
          <p className="mb-2 text-center text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted dark:text-stone-400">
            Quick Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('USER')}
              className="rounded-xl border border-stonehair bg-parchment px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-bronze/50 dark:border-obsidian-border dark:bg-obsidian dark:text-stone-200 dark:hover:border-bronze/50"
            >
              Fill Member Demo
            </button>
            <button
              type="button"
              onClick={() => fillDemo('ADMIN')}
              className="rounded-xl border border-bronze/40 bg-bronze/10 px-3 py-2 text-xs font-medium text-bronze-dark transition-colors hover:bg-bronze/20 dark:border-bronze/40 dark:bg-bronze/15 dark:text-bronze-light dark:hover:bg-bronze/25"
            >
              Fill Admin Demo
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-ink-muted dark:text-stone-400">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-bronze-dark hover:text-bronze dark:text-bronze-light"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
};
