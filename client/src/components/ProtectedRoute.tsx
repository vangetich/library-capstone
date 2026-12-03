import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute: React.FC = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="animate-pulse border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-6 py-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
          Verifying Ledger Session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

export const AdminRoute: React.FC = () => {
  const { user, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="animate-pulse border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-6 py-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
          Verifying Ledger Session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/catalog" replace />;
  }

  return <Outlet />;
};