import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../ui/Button';

interface RequireAuthProps {
  children: ReactNode;
  adminOnly?: boolean;
}

/** Защита маршрутов: раньше формы открывались без входа и падали с 401. */
export const RequireAuth = ({ children, adminOnly = false }: RequireAuthProps) => {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const location = useLocation();

  if (!initialized) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (adminOnly && user.role !== 'Admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Доступ ограничен</h1>
        <p className="mt-2 text-ink-500">Эта страница доступна только администраторам.</p>
        <Link to="/" className="mt-6 inline-block">
          <Button>На главную</Button>
        </Link>
      </div>
    );
  }

  return <>{children}</>;
};
