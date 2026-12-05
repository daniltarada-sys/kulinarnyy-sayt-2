import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError, type Dish } from '../api/client';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import { RecipeModal } from '../components/ui/RecipeModal';
import { imageFor, formatNumber, recipesCount } from '../utils/format';
import { toast } from '../store/toastStore';

export const MyRecipesPage = () => {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<Dish | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .myDishes()
      .then(setDishes)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Не удалось загрузить рецепты'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (dish: Dish) => {
    if (!window.confirm(`Удалить рецепт «${dish.name}»? Это действие необратимо.`)) return;

    setDeletingId(dish.id);
    try {
      await api.deleteDish(dish.id);
      setDishes((prev) => prev.filter((d) => d.id !== dish.id));
      toast.success('Рецепт удалён');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Не удалось удалить рецепт');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            Мои рецепты
          </h1>
          <p className="mt-2 text-ink-500">
            {loading ? 'Загружаем…' : `${recipesCount(dishes.length)} в вашей коллекции`}
          </p>
        </div>
        <Link to="/add-recipe">
          <Button>+ Новый рецепт</Button>
        </Link>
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
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-3xl" />
          ))}
        </div>
      ) : dishes.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-ink-200 bg-white px-6 py-20 text-center">
          <span className="text-4xl" aria-hidden="true">
            📖
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-ink-900">Пока пусто</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">
            Добавьте первый рецепт — он появится здесь и уйдёт на модерацию.
          </p>
          <Link to="/add-recipe" className="mt-6 inline-block">
            <Button>Добавить рецепт</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {dishes.map((dish) => (
            <article
              key={dish.id}
              className="flex flex-col gap-4 rounded-3xl border border-ink-100 bg-white p-4 shadow-soft transition-shadow hover:shadow-card sm:flex-row sm:items-center"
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
                  <span>{dish.ingredients.length} ингр.</span>
                </div>
              </div>

              <div className="flex shrink-0 gap-2">
                <Link to={`/edit-recipe/${dish.id}`}>
                  <Button size="sm" variant="outline">
                    Изменить
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="ghost"
                  isLoading={deletingId === dish.id}
                  onClick={() => void handleDelete(dish)}
                  className="text-red-600 hover:bg-red-50"
                >
                  Удалить
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <RecipeModal dish={active} onClose={() => setActive(null)} />
    </div>
  );
};
