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
    } else {
      setEmail('user@library.com');
      setPassword('User123!');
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
            Access your reading list, book borrows, and study spaces
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 border border-[var(--oxblood)] bg-[var(--canvas-primary)] p-3 font-mono text-[11px] text-[var(--oxblood)]">
            <AlertCircle strokeWidth={1.25} className="h-4 w-4 shrink-0" />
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
              className="swiss-btn-ghost h-9 px-3 text-[10px]"
            >
              Fill Member Demo
            </button>
            <button
              type="button"
              onClick={() => fillDemo('ADMIN')}
              className="swiss-btn-ghost h-9 border-[var(--accent-olive)] px-3 text-[10px] text-[var(--accent-olive)]"
            >
              Fill Admin Demo
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-[var(--ink-secondary)]">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-medium text-[var(--ink-primary)] underline decoration-[var(--hairline-rule)] underline-offset-4 hover:decoration-[var(--ink-primary)]"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
};
