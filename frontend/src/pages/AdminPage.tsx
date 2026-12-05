import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, type Dish, type DishStatus } from '../api/client';
import { Button } from '../components/ui/Button';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { RecipeModal } from '../components/ui/RecipeModal';
import { imageFor, formatNumber, recipesCount } from '../utils/format';
import { toast } from '../store/toastStore';

type Tab = 'all' | DishStatus;

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'Все' },
  { key: 'pending', label: 'На модерации' },
  { key: 'approved', label: 'Опубликованные' },
  { key: 'rejected', label: 'Отклонённые' },
];

export const AdminPage = () => {
  const [tab, setTab] = useState<Tab>('pending');
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [active, setActive] = useState<Dish | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .adminGetDishes(tab === 'all' ? undefined : tab)
      .then(setDishes)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Не удалось загрузить рецепты'))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const dish of dishes) {
      if (dish.status in counts) counts[dish.status as DishStatus] += 1;
    }
    return counts;
  }, [dishes]);

  const runAction = async (
    dish: Dish,
    action: 'approve' | 'reject' | 'delete',
    successMessage: string,
  ) => {
    if (action === 'delete' && !window.confirm(`Удалить рецепт «${dish.name}»?`)) return;

    setBusyId(dish.id);
    try {
      if (action === 'approve') await api.adminApproveDish(dish.id);
      else if (action === 'reject') await api.adminRejectDish(dish.id);
      else await api.adminDeleteDish(dish.id);

      toast.success(successMessage);
      // Обновляем список, чтобы статусы не расходились с сервером
      load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Действие не выполнено');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header className="mb-8">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
          Панель модератора
        </h1>
        <p className="mt-2 text-ink-500">
          Проверяйте новые рецепты и управляйте публикациями.
        </p>
      </header>

      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          { label: 'На модерации', value: stats.pending, tone: 'warning' as const },
          { label: 'Опубликовано', value: stats.approved, tone: 'success' as const },
          { label: 'Отклонено', value: stats.rejected, tone: 'danger' as const },
        ].map((item) => (
          <div key={item.label} className="card-surface p-4 text-center sm:p-5">
            <div className="font-display text-2xl font-extrabold text-ink-900">{item.value}</div>
            <div className="mt-1 text-xs font-semibold text-ink-400">{item.label}</div>
            <div className="mt-3 flex justify-center">
              <Badge tone={item.tone}>{item.tone === 'warning' ? 'ожидают' : 'готово'}</Badge>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            aria-pressed={tab === item.key}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              tab === item.key
                ? 'bg-ink-900 text-white'
                : 'border border-ink-200 bg-white text-ink-600 hover:text-ink-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-red-100 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <Button size="sm" variant="outline" onClick={load}>
            Повторить
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-3xl" />
          ))}
        </div>
      ) : dishes.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-ink-200 bg-white px-6 py-20 text-center">
          <span className="text-4xl" aria-hidden="true">
            ✅
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-ink-900">Здесь пусто</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">
            В этой категории нет рецептов — всё проверено.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-500">{recipesCount(dishes.length)}</p>
          <div className="space-y-3">
            {dishes.map((dish) => (
              <article
                key={dish.id}
                className="flex flex-col gap-4 rounded-3xl border border-ink-100 bg-white p-4 shadow-soft sm:flex-row sm:items-center"
              >
                <button
                  type="button"
                  onClick={() => setActive(dish)}
                  className="h-24 w-full shrink-0 overflow-hidden rounded-2xl bg-ink-100 sm:w-32"
                  aria-label={`Открыть «${dish.name}»`}
                >
                  <img
                    src={imageFor(dish.image_url, dish.id)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold text-ink-900">{dish.name}</h2>
                    <StatusBadge status={dish.status} />
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-ink-500">
                    {dish.description || 'Без описания'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-400">
                    <span>{dish.category}</span>
                    <span>{formatNumber(dish.nutrition.calories)} ккал / 100 г</span>
                    <span>{dish.author_email ?? 'автор неизвестен'}</span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {dish.status !== 'approved' && (
                    <Button
                      size="sm"
                      isLoading={busyId === dish.id}
                      onClick={() => void runAction(dish, 'approve', 'Рецепт опубликован')}
                    >
                      Одобрить
                    </Button>
                  )}
                  {dish.status !== 'rejected' && (
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={busyId === dish.id}
                      onClick={() => void runAction(dish, 'reject', 'Рецепт отклонён')}
                    >
                      Отклонить
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => void runAction(dish, 'delete', 'Рецепт удалён')}
                  >
                    Удалить
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <RecipeModal dish={active} onClose={() => setActive(null)} />
    </div>
  );
};
