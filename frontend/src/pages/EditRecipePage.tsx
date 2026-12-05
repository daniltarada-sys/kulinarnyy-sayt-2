import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, type Dish, type DishPayload } from '../api/client';
import { RecipeForm } from '../components/recipe/RecipeForm';
import { Button } from '../components/ui/Button';
import { toast } from '../store/toastStore';
import { useAuthStore } from '../store/authStore';

export const EditRecipePage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [dish, setDish] = useState<Dish | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dishId = Number(id);
    if (!dishId || Number.isNaN(dishId)) {
      setError('Некорректный идентификатор рецепта');
      return;
    }

    let cancelled = false;
    // Загружаем конкретный рецепт вместо выгрузки всех своих рецептов
    api
      .dish(dishId)
      .then((data) => {
        if (cancelled) return;
        setDish(data);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof ApiError ? e.message : 'Рецепт не найден');
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSubmit = async (payload: DishPayload) => {
    if (!dish) return;
    try {
      await api.updateDish(dish.id, payload);
      toast.success('Изменения сохранены и отправлены на модерацию');
      navigate('/my-recipes');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Не удалось сохранить изменения');
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Рецепт недоступен</h1>
        <p className="mt-2 text-ink-500">{error}</p>
        <Link to="/my-recipes" className="mt-6 inline-block">
          <Button variant="outline">К моим рецептам</Button>
        </Link>
      </div>
    );
  }

  if (!dish) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="skeleton mb-6 h-10 w-64 rounded-xl" />
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="skeleton h-96 rounded-3xl" />
          <div className="skeleton h-72 rounded-3xl" />
        </div>
      </div>
    );
  }

  const isOwner = user?.id === dish.author_id;
  const isAdmin = user?.role === 'Admin';

  if (!isOwner && !isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Нет доступа</h1>
        <p className="mt-2 text-ink-500">Редактировать рецепт может только его автор.</p>
        <Link to="/" className="mt-6 inline-block">
          <Button variant="outline">На главную</Button>
        </Link>
      </div>
    );
  }

  return (
    <RecipeForm
      initial={dish}
      heading="Редактирование рецепта"
      subheading="После сохранения рецепт снова уйдёт на проверку модератору."
      submitLabel="Сохранить изменения"
      onSubmit={handleSubmit}
    />
  );
};
