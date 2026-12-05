import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { registerSchema } from '../utils/validationSchemas';
import { toast } from '../store/toastStore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const RegisterPage = () => {
  const navigate = useNavigate();
  const register = useAuthStore((s) => s.register);
  const login = useAuthStore((s) => s.login);
  const user = useAuthStore((s) => s.user);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    const parsed = registerSchema.safeParse({ email, password, confirmPassword });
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
      await register(parsed.data.email, parsed.data.password);
      // Сразу входим, чтобы не заставлять пользователя вводить пароль ещё раз
      await login(parsed.data.email, parsed.data.password);
      toast.success('Аккаунт создан. Добро пожаловать!');
      navigate('/');
    } catch (e) {
      setSubmitError(
        e instanceof ApiError ? e.message : 'Не удалось создать аккаунт. Попробуйте ещё раз.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
      <div className="mx-auto w-full max-w-md animate-fade-up">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
          Создать аккаунт
        </h1>
        <p className="mt-2 text-ink-500">
          Публикуйте свои рецепты и получайте подсказки по ингредиентам.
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
            autoComplete="new-password"
            placeholder="Минимум 6 символов"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />

          <Input
            label="Повторите пароль"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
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
            Зарегистрироваться
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          Уже есть аккаунт?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Войти
          </Link>
        </p>
      </div>

      <div className="relative hidden overflow-hidden rounded-4xl lg:block">
        <img
          src="/images/3.jpg"
          alt=""
          aria-hidden="true"
          className="h-[520px] w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/35 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-9 text-white">
          <p className="font-display text-2xl font-extrabold leading-snug">
            Ваши рецепты — в одном месте
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/80">
            <li>• Автоматический расчёт калорий и БЖУ</li>
            <li>• Модерация перед публикацией</li>
            <li>• Помощник по замене ингредиентов</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
