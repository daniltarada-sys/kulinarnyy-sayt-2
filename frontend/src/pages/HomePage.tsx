import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, ApiError, CATEGORIES, type Dish } from '../api/client';
import { RecipeCard } from '../components/ui/RecipeCard';
import { RecipeModal } from '../components/ui/RecipeModal';
import { AIChatBox } from '../components/ui/AIChatBox';
import { Button } from '../components/ui/Button';
import { recipesCount } from '../utils/format';
import { categoryTheme } from '../utils/categoryTheme';

const PAGE_SIZE = 12;

const SkeletonCard = () => (
  <div className="overflow-hidden rounded-3xl border border-ink-100 bg-white">
    <div className="skeleton h-52 w-full" />
    <div className="space-y-3 p-5">
      <div className="skeleton h-5 w-3/4 rounded" />
      <div className="skeleton h-4 w-full rounded" />
      <div className="skeleton h-4 w-2/3 rounded" />
      <div className="skeleton h-10 w-full rounded-xl" />
    </div>
  </div>
);

export const HomePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? 'Все';

  const [dishes, setDishes] = useState<Dish[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDish, setActiveDish] = useState<Dish | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .dishes({ limit: PAGE_SIZE, offset: 0, search: query || undefined, category })
      .then((res) => {
        if (cancelled) return;
        setDishes(res.items);
        setTotal(res.total);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(
          e instanceof ApiError ? e.message : 'Не удалось загрузить рецепты. Попробуйте позже.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, category]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    try {
      const res = await api.dishes({
        limit: PAGE_SIZE,
        offset: dishes.length,
        search: query || undefined,
        category,
      });
      setDishes((prev) => [...prev, ...res.items]);
      setTotal(res.total);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Не удалось загрузить ещё рецепты');
    } finally {
      setLoadingMore(false);
    }
  }, [dishes.length, query, category]);

  const setCategory = (next: string) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'Все') params.delete('category');
    else params.set('category', next);
    setSearchParams(params);
  };

  const closeModal = useCallback(() => setActiveDish(null), []);
  const isFiltered = Boolean(query) || category !== 'Все';

  return (
    <>
      {/* Hero */}
      {!isFiltered && (
        <section className="relative overflow-hidden bg-hero-glow">
          {/* Цветные пятна: убирают монотонность фона */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 top-6 h-72 w-72 animate-float rounded-full bg-brand-200/40 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64 animate-float rounded-full bg-emerald-200/40 blur-3xl [animation-delay:-2.5s]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-1/3 top-1/2 h-56 w-56 animate-float rounded-full bg-amber-200/40 blur-3xl [animation-delay:-4s]"
          />
          <div className="mx-auto max-w-7xl px-4 pb-12 pt-14 sm:px-6 sm:pb-16 sm:pt-20 lg:px-8">
            <div className="max-w-2xl animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-brand-700 backdrop-blur">
                <span aria-hidden="true">🍽</span>
                {recipesCount(total)}
              </span>

              <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink-900 text-balance sm:text-5xl lg:text-6xl">
                Рецепты, которые
                <span className="relative ml-2 inline-block text-brand-500">
                  хочется готовить
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 200 12"
                    className="absolute -bottom-1 left-0 h-2.5 w-full text-brand-300"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M2 8c40-6 90-7 196-3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-600 sm:text-lg">
                Пошаговые инструкции, расчёт КБЖУ на 100 грамм и умный помощник, который подскажет,
                чем заменить ингредиент.
              </p>

              {/* Цветные акценты вместо однотонного текста */}
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-100">
                  <span aria-hidden="true">🥩</span> Белки
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-100">
                  <span aria-hidden="true">🧈</span> Жиры
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100">
                  <span aria-hidden="true">🌾</span> Углеводы
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-100">
                  <span aria-hidden="true">🔥</span> Ккал на 100 г
                </span>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#recipes">
                  <Button size="lg">Смотреть рецепты</Button>
                </a>
                <a href="#assistant">
                  <Button size="lg" variant="outline">
                    Спросить помощника
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pt-12" id="assistant">
          <AIChatBox />
        </div>

        <section id="recipes" className="scroll-mt-24 pb-20">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="section-title">
                {query ? `Поиск: «${query}»` : 'Все рецепты'}
              </h2>
              <p className="mt-1.5 text-sm text-ink-500">
                {loading ? 'Загружаем подборку…' : `${recipesCount(total)} в базе`}
              </p>
            </div>
            {isFiltered && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSearchParams(new URLSearchParams())}
              >
                Сбросить фильтры
              </Button>
            )}
          </div>

          {/* Категории */}
          <div className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {(['Все', ...CATEGORIES] as const).map((item) => {
              const active = category === item;
              const theme = categoryTheme(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  aria-pressed={active}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                    active
                      ? item === 'Все'
                        ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-lg shadow-brand-500/30'
                        : theme.chip
                      : 'border border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:text-ink-900'
                  }`}
                >
                  {item !== 'Все' && (
                    <span
                      aria-hidden="true"
                      className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                        active ? 'bg-white/80' : theme.dot
                      }`}
                    />
                  )}
                  {item}
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mb-8 flex flex-col items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium text-red-700">{error}</p>
              <Button size="sm" variant="outline" onClick={() => setSearchParams(searchParams)}>
                Повторить
              </Button>
            </div>
          )}

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : dishes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-ink-200 bg-white px-6 py-20 text-center">
              <span className="text-4xl" aria-hidden="true">
                🍲
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-ink-900">
                Ничего не нашлось
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">
                Попробуйте изменить запрос или выбрать другую категорию.
              </p>
              <Button
                variant="outline"
                className="mt-6"
                onClick={() => setSearchParams(new URLSearchParams())}
              >
                Показать все рецепты
              </Button>
            </div>
          ) : (
            <>
              <div className="stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {dishes.map((dish) => (
                  <RecipeCard key={dish.id} dish={dish} onView={setActiveDish} />
                ))}
              </div>

              {dishes.length < total && (
                <div className="mt-10 flex justify-center">
                  <Button variant="outline" isLoading={loadingMore} onClick={() => void loadMore()}>
                    Показать ещё
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <RecipeModal dish={activeDish} onClose={closeModal} />
    </>
  );
};
