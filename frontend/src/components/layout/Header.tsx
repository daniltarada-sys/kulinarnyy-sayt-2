import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../store/authStore';
import { useHideOnScroll } from '../../hooks/useHideOnScroll';

export const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');

  // Прячем шапку при прокрутке вниз, возвращаем при прокрутке вверх
  const { hidden, scrolled } = useHideOnScroll();
  const shouldHide = hidden && !menuOpen;

  // Закрываем мобильное меню при переходе между страницами
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  // Держим строку поиска в синхроне с URL
  useEffect(() => {
    if (location.pathname === '/') {
      const q = new URLSearchParams(location.search).get('q') ?? '';
      setSearch(q);
    }
  }, [location.pathname, location.search]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const value = search.trim();
    navigate(value ? `/?q=${encodeURIComponent(value)}` : '/');
    setMenuOpen(false);
  };

  const isAdmin = user?.role === 'Admin';
  const initials = user?.email.slice(0, 1).toUpperCase() ?? '';

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `relative text-sm font-semibold transition-colors ${
      isActive ? 'text-brand-600' : 'text-ink-600 hover:text-brand-700'
    } after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:w-full after:rounded-full after:bg-brand-500 after:transition-transform after:duration-300 after:origin-left ${
      isActive ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100'
    }`;

  return (
    <header
      className={[
        // Тёплый кремовый фон вместо белого: шапка продолжает палитру сайта
        'sticky top-0 z-50 border-b bg-cream-100/90 backdrop-blur-xl',
        // Плавный сдвиг вверх/вниз вместо резкого исчезновения
        'transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
        'will-change-transform',
        shouldHide ? '-translate-y-full' : 'translate-y-0',
        scrolled
          ? 'border-brand-200 shadow-[0_12px_34px_-20px_rgba(255,90,31,0.4)]'
          : 'border-brand-100',
      ].join(' ')}
    >
      {/* Мягкий тёплый градиент поверх кремового фона */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-100/60 via-cream-50/40 to-amber-100/60"
      />
      {/* Цветная линия-акцент внизу шапки */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-brand-500 via-amber-400 to-emerald-400 opacity-80"
      />
      <div className="relative mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:h-20 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 transition-opacity hover:opacity-80"
          aria-label="Кулинар — на главную"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-fade text-lg shadow-glow">
            🍳
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-ink-900">
            Кулинар
          </span>
        </Link>

        {/* Поиск на десктопе */}
        <form onSubmit={submitSearch} className="hidden flex-1 md:block md:max-w-md">
          <div className="relative">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Найти рецепт…"
              aria-label="Поиск рецептов"
              className="w-full rounded-full border border-brand-200/70 bg-white/80 py-2.5 pl-10 pr-4 text-sm text-ink-900 shadow-sm outline-none transition-colors placeholder:text-ink-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-500/15"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
            </span>
          </div>
        </form>

        <nav className="ml-auto hidden items-center gap-7 lg:flex">
          <NavLink to="/" end className={navItemClass}>
            Главная
          </NavLink>
          {user && !isAdmin && (
            <>
              <NavLink to="/add-recipe" className={navItemClass}>
                Добавить
              </NavLink>
              <NavLink to="/my-recipes" className={navItemClass}>
                Мои рецепты
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navItemClass}>
              Админка
            </NavLink>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-3 lg:ml-0">
          {user ? (
            <>
              <div className="hidden items-center gap-2.5 sm:flex">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-sm font-bold text-white shadow-sm ring-2 ring-white/80"
                >
                  {initials}
                </span>
                <span className="hidden max-w-[11rem] truncate text-sm text-ink-600 xl:block">
                  {user.email}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                Выйти
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden text-sm font-semibold text-brand-700 transition-colors hover:text-brand-600 sm:block"
              >
                Войти
              </Link>
              <Link to="/register" className="hidden sm:block">
                <Button size="sm">Регистрация</Button>
              </Link>
            </>
          )}

          {/* Кнопка мобильного меню */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-200 bg-white/70 text-brand-700 transition-colors hover:bg-brand-50 lg:hidden"
          >
            <span className="relative block h-4 w-5">
              <span
                className={`absolute left-0 h-0.5 w-5 rounded bg-current transition-all ${
                  menuOpen ? 'top-1.5 rotate-45' : 'top-0'
                }`}
              />
              <span
                className={`absolute left-0 top-1.5 h-0.5 w-5 rounded bg-current transition-opacity ${
                  menuOpen ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <span
                className={`absolute left-0 h-0.5 w-5 rounded bg-current transition-all ${
                  menuOpen ? 'top-1.5 -rotate-45' : 'top-3'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Мобильная панель */}
      {menuOpen && (
        <div className="animate-fade-in border-t border-brand-100 bg-cream-50 lg:hidden">
          <div className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:px-6">
            <form onSubmit={submitSearch}>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Найти рецепт…"
                aria-label="Поиск рецептов"
                className="field-base"
              />
            </form>

            <nav className="flex flex-col divide-y divide-ink-100">
              <NavLink to="/" end className="py-3 text-sm font-medium text-ink-700">
                Главная
              </NavLink>
              {user && !isAdmin && (
                <>
                  <NavLink to="/add-recipe" className="py-3 text-sm font-medium text-ink-700">
                    Добавить рецепт
                  </NavLink>
                  <NavLink to="/my-recipes" className="py-3 text-sm font-medium text-ink-700">
                    Мои рецепты
                  </NavLink>
                </>
              )}
              {isAdmin && (
                <NavLink to="/admin" className="py-3 text-sm font-medium text-ink-700">
                  Админка
                </NavLink>
              )}
            </nav>

            {!user && (
              <div className="flex gap-3 pb-2">
                <Link to="/login" className="flex-1">
                  <Button variant="outline" fullWidth size="sm">
                    Войти
                  </Button>
                </Link>
                <Link to="/register" className="flex-1">
                  <Button fullWidth size="sm">
                    Регистрация
                  </Button>
                </Link>
              </div>
            )}

            {user && (
              <p className="truncate pb-2 text-xs text-ink-400">{user.email}</p>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
