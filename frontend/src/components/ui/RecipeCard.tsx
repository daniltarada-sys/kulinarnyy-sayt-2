import React from 'react';
import type { Dish } from '../../api/client';
import { imageFor, formatNumber } from '../../utils/format';
import { categoryTheme, MACRO_COLORS } from '../../utils/categoryTheme';

interface RecipeCardProps {
  dish: Dish;
  onView: (dish: Dish) => void;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({ dish, onView }) => {
  const [imgSrc, setImgSrc] = React.useState(() => imageFor(dish.image_url, dish.id));
  const theme = categoryTheme(dish.category);

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-3xl border border-ink-100 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card ${theme.glow}`}
    >
      {/* Цветная полоска категории — оживляет ленту */}
      <span
        aria-hidden="true"
        className={`block h-1 w-full bg-gradient-to-r ${theme.bar} opacity-80 transition-opacity duration-300 group-hover:opacity-100`}
      />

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

        <span
          className={`absolute left-4 top-4 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur ${theme.badge}`}
        >
          {dish.category}
        </span>

        <span className="absolute bottom-3 left-4 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-ink-800 shadow-sm backdrop-blur">
          <span aria-hidden="true">🔥</span>
          {formatNumber(dish.nutrition.calories)} ккал
          <span className="font-normal text-ink-400">/ 100 г</span>
        </span>
      </button>

      {/* flex-1 + mt-auto на кнопке: одинаковая позиция независимо от длины текста */}
      <div className="flex flex-1 flex-col p-5">
        <h3
          className={`line-clamp-2 min-h-[3.25rem] font-display text-lg font-bold leading-snug text-ink-900 transition-colors ${theme.titleHover}`}
        >
          {dish.name}
        </h3>

        <p className="mt-2 line-clamp-2 min-h-[2.6rem] text-sm leading-relaxed text-ink-500">
          {dish.description || ''}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${MACRO_COLORS.protein}`}
            title="Белки"
          >
            <span aria-hidden="true">🥩</span> {formatNumber(dish.nutrition.protein, 1)}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${MACRO_COLORS.fat}`}
            title="Жиры"
          >
            <span aria-hidden="true">🧈</span> {formatNumber(dish.nutrition.fat, 1)}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${MACRO_COLORS.carbs}`}
            title="Углеводы"
          >
            <span aria-hidden="true">🌾</span> {formatNumber(dish.nutrition.carbs, 1)}
          </span>
          <span className="text-[11px] font-medium text-ink-400">г / 100 г</span>
        </div>

        <div className="mt-auto pt-5">
          <button
            type="button"
            onClick={() => onView(dish)}
            className={`w-full rounded-xl border-2 border-ink-200 py-2.5 text-sm font-semibold text-ink-700 transition-all duration-200 hover:text-white hover:shadow-md ${theme.buttonHover}`}
          >
            Смотреть рецепт
          </button>
        </div>
      </div>
    </article>
  );
};
