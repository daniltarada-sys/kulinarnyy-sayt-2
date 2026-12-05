import { useEffect, useRef, useState } from 'react';
import type { Dish } from '../../api/client';
import { formatNumber, imageFor, splitSteps } from '../../utils/format';
import { Badge } from './Badge';
import { Button } from './Button';

interface RecipeModalProps {
  dish: Dish | null;
  onClose: () => void;
}

export const RecipeModal = ({ dish, onClose }: RecipeModalProps) => {
  const [imgSrc, setImgSrc] = useState('');
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!dish) return;

    // Запоминаем предыдущее значение, чтобы не ломать прокрутку других модалок
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setImgSrc(imageFor(dish.image_url, dish.id));
    closeButtonRef.current?.focus();

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [dish, onClose]);

  if (!dish) return null;

  const steps = splitSteps(dish.recipe_text);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={dish.name}
    >
      <div
        className="absolute inset-0 animate-fade-in bg-ink-900/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative flex max-h-[92vh] w-full max-w-3xl animate-scale-in flex-col overflow-hidden rounded-4xl bg-white shadow-2xl">
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Закрыть рецепт"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-lg text-ink-600 shadow-sm backdrop-blur transition-colors hover:bg-white hover:text-ink-900"
        >
          ✕
        </button>

        <div className="relative h-56 shrink-0 overflow-hidden bg-ink-100 sm:h-72">
          <img
            src={imgSrc}
            alt={dish.name}
            onError={() => setImgSrc('/images/5.jpg')}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-ink-900/10 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5">
            <Badge tone="brand" className="mb-2 bg-white/95 text-brand-700">
              {dish.category}
            </Badge>
            <h2 className="font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
              {dish.name}
            </h2>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
          {dish.description && (
            <p className="mb-6 text-[15px] leading-relaxed text-ink-600">{dish.description}</p>
          )}

          <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Ккал', value: formatNumber(dish.nutrition.calories), accent: true },
              { label: 'Белки', value: `${formatNumber(dish.nutrition.protein, 1)} г` },
              { label: 'Жиры', value: `${formatNumber(dish.nutrition.fat, 1)} г` },
              { label: 'Углеводы', value: `${formatNumber(dish.nutrition.carbs, 1)} г` },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-2xl p-3 text-center ${
                  item.accent ? 'bg-brand-50 ring-1 ring-brand-100' : 'bg-ink-50'
                }`}
              >
                <div
                  className={`font-display text-xl font-extrabold ${
                    item.accent ? 'text-brand-600' : 'text-ink-900'
                  }`}
                >
                  {item.value}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
          <p className="-mt-5 mb-8 text-right text-xs text-ink-400">Пищевая ценность на 100 г</p>

          <div className="grid gap-8 md:grid-cols-2">
            <section>
              <h3 className="mb-3 font-display text-lg font-bold text-ink-900">Ингредиенты</h3>
              <ul className="divide-y divide-ink-100">
                {dish.ingredients.length === 0 && (
                  <li className="py-2 text-sm text-ink-400">Ингредиенты не указаны</li>
                )}
                {dish.ingredients.map((ing) => (
                  <li
                    key={ing.ingredient_id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <span className="text-ink-700">{ing.name}</span>
                    <span className="font-semibold text-ink-900">{ing.grams} г</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="mb-3 font-display text-lg font-bold text-ink-900">Приготовление</h3>
              {steps.length === 0 ? (
                <p className="text-sm text-ink-400">Рецепт пока не добавлен.</p>
              ) : (
                <ol className="space-y-3">
                  {steps.map((step, index) => (
                    <li key={index} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-600">
                        {index + 1}
                      </span>
                      <span className="text-sm leading-relaxed text-ink-600">{step}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          {dish.author_email && (
            <p className="mt-8 border-t border-ink-100 pt-4 text-xs text-ink-400">
              Автор рецепта: {dish.author_email}
            </p>
          )}
        </div>

        <div className="flex justify-end border-t border-ink-100 bg-white px-5 py-4 sm:px-8">
          <Button onClick={onClose} variant="ghost">
            Закрыть
          </Button>
        </div>
      </div>
    </div>
  );
};
