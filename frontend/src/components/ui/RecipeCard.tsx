import React from 'react';
import type { Dish } from '../../api/client';
import { imageFor, formatNumber } from '../../utils/format';
import { Badge } from './Badge';

interface RecipeCardProps {
  dish: Dish;
  onView: (dish: Dish) => void;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({ dish, onView }) => {
  const [imgSrc, setImgSrc] = React.useState(() => imageFor(dish.image_url, dish.id));

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-ink-100 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card">
      <button
        type="button"
        onClick={() => onView(dish)}
        className="relative block h-52 w-full overflow-hidden bg-ink-100 text-left"
        aria-label={`Открыть рецепт «${dish.name}»`}
      >
        <img
          src={imgSrc}
          alt={dish.name}
          loading="lazy"
          onError={() => setImgSrc('/images/5.jpg')}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute inset-0 bg-gradient-to-t from-ink-900/45 via-transparent to-transparent opacity-70" />

        <span className="absolute left-4 top-4">
          <Badge tone="neutral" className="bg-white/95 text-ink-700 backdrop-blur">
            {dish.category}
          </Badge>
        </span>

        <span className="absolute bottom-3 left-4 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-ink-800 shadow-sm backdrop-blur">
          <span aria-hidden="true">🔥</span>
          {formatNumber(dish.nutrition.calories)} ккал
          <span className="font-normal text-ink-400">/ 100 г</span>
        </span>
      </button>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-bold leading-snug text-ink-900 transition-colors group-hover:text-brand-600">
          {dish.name}
        </h3>

        {dish.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-500">
            {dish.description}
          </p>
        )}

        <div className="mt-4 flex items-center gap-4 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1">
            <span aria-hidden="true">🥩</span> {formatNumber(dish.nutrition.protein, 1)} г
          </span>
          <span className="inline-flex items-center gap-1">
            <span aria-hidden="true">🧈</span> {formatNumber(dish.nutrition.fat, 1)} г
          </span>
          <span className="inline-flex items-center gap-1">
            <span aria-hidden="true">🌾</span> {formatNumber(dish.nutrition.carbs, 1)} г
          </span>
        </div>

        <button
          type="button"
          onClick={() => onView(dish)}
          className="mt-5 w-full rounded-xl border-2 border-ink-200 py-2.5 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700"
        >
          Смотреть рецепт
        </button>
      </div>
    </article>
  );
};
