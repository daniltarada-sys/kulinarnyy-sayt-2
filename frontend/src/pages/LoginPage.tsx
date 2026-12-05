import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { loginSchema } from '../utils/validationSchemas';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((s) => s.login);
  const user = useAuthStore((s) => s.user);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  if (user) return <Navigate to={from} replace />;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      navigate(from, { replace: true });
    } catch (e) {
      setSubmitError(
        e instanceof ApiError ? e.message : 'Не удалось войти. Проверьте данные и попробуйте снова.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
      <div className="mx-auto w-full max-w-md animate-fade-up">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
          С возвращением
        </h1>
        <p className="mt-2 text-ink-500">
          Войдите, чтобы добавлять рецепты и управлять своими публикациями.
        </p>

        <form onSubmit={handleSubmit} className="mt-8" noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />

          <Input
            label="Пароль"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />

          {submitError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {submitError}
            </div>
          )}

          <Button type="submit" fullWidth size="lg" isLoading={submitting}>
            Войти
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          Нет аккаунта?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Зарегистрироваться
          </Link>
        </p>
      </div>

      {/* Декоративная панель: скрыта на мобильных */}
      <div className="relative hidden overflow-hidden rounded-4xl lg:block">
        <img
          src="/images/1.jpg"
          alt=""
          aria-hidden="true"
          className="h-[520px] w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/35 to-transparent" />
        <blockquote className="absolute bottom-0 left-0 right-0 p-9 text-white">
          <p className="font-display text-2xl font-extrabold leading-snug">
            «Готовить дома — это не про время, а про удовольствие»
          </p>
          <footer className="mt-3 text-sm text-white/70">Подборка рецептов на каждый день</footer>
        </blockquote>
      </div>
    </div>
  );
};
