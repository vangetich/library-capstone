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
      navigate('/catalog', { replace: true });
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
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-primary)]">
            <BookOpen strokeWidth={1.25} className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-3xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Join AthenaLib to borrow books and reserve study spaces
          </p>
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

          <button
            type="submit"
            disabled={submitting}
            className="athena-btn-primary h-11 w-full"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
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
