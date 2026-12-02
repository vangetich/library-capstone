import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { FormField, Input, extractFieldErrors } from '../components/ui/FormControls';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const nextErrors: { name?: string; email?: string; password?: string } = {};
    if (name.trim().length < 2) nextErrors.name = 'Name must be at least 2 characters.';
    if (!email.trim()) nextErrors.email = 'Please enter a valid email address.';
    if (password.length < 6) nextErrors.password = 'Password must be at least 6 characters.';

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);

    try {
      await register(name, email, password);
      toast.success('Account created!');
      navigate('/catalog');
    } catch (err: any) {
      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) setFieldErrors(serverFields);
      setError(err.response?.data?.message || 'Failed to create account. Please try again.');
    } finally {
      setSubmitting(false);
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
            Create your account
          </h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
            Join AthenaLib to borrow books and reserve study spaces
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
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

          <button
            type="submit"
            disabled={submitting}
            className="athena-btn-primary h-11 w-full rounded-xl"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted dark:text-stone-400">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-bronze-dark hover:text-bronze dark:text-bronze-light"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
