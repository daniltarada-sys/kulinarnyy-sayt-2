/**
 * Цветовые темы категорий.
 *
 * База остаётся оранжевой (brand), но каждая категория получает свой оттенок,
 * чтобы лента не выглядела однотонной.
 *
 * Важно: все классы записаны полными строками и лежат в файлах, которые
 * сканирует Tailwind. Собирать их через replace() или split() нельзя —
 * такие строки не попадают в сборочный CSS.
 */

export interface CategoryTheme {
  /** Бейдж категории на фотографии */
  badge: string;
  /** Активный фильтр-чип */
  chip: string;
  /** Цвет заголовка карточки при наведении */
  titleHover: string;
  /** Заливка кнопки «Смотреть рецепт» при наведении */
  buttonHover: string;
  /** Градиентная полоска сверху карточки */
  bar: string;
  /** Точка-маркер в фильтре категорий */
  dot: string;
  /** Цветная тень карточки при наведении */
  glow: string;
}

const THEMES: Record<string, CategoryTheme> = {
  Завтраки: {
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
    chip: 'bg-amber-500 text-white shadow-lg shadow-amber-500/30',
    titleHover: 'group-hover:text-amber-600',
    buttonHover: 'hover:border-amber-500 hover:bg-amber-500',
    bar: 'from-amber-300 via-orange-400 to-amber-500',
    dot: 'bg-amber-400',
    glow: 'group-hover:shadow-[0_18px_40px_-24px_rgba(245,158,11,0.55)]',
  },
  Салаты: {
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
    chip: 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30',
    titleHover: 'group-hover:text-emerald-600',
    buttonHover: 'hover:border-emerald-500 hover:bg-emerald-500',
    bar: 'from-emerald-300 via-lime-400 to-emerald-500',
    dot: 'bg-emerald-400',
    glow: 'group-hover:shadow-[0_18px_40px_-24px_rgba(16,185,129,0.55)]',
  },
  Супы: {
    badge: 'bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200',
    chip: 'bg-orange-500 text-white shadow-lg shadow-orange-500/30',
    titleHover: 'group-hover:text-orange-600',
    buttonHover: 'hover:border-orange-500 hover:bg-orange-500',
    bar: 'from-orange-300 via-amber-400 to-orange-500',
    dot: 'bg-orange-400',
    glow: 'group-hover:shadow-[0_18px_40px_-24px_rgba(249,115,22,0.55)]',
  },
  Горячее: {
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
    chip: 'bg-rose-500 text-white shadow-lg shadow-rose-500/30',
    titleHover: 'group-hover:text-rose-600',
    buttonHover: 'hover:border-rose-500 hover:bg-rose-500',
    bar: 'from-rose-300 via-red-400 to-rose-500',
    dot: 'bg-rose-400',
    glow: 'group-hover:shadow-[0_18px_40px_-24px_rgba(244,63,94,0.5)]',
  },
  Гарниры: {
    badge: 'bg-lime-50 text-lime-700 ring-1 ring-inset ring-lime-200',
    chip: 'bg-lime-500 text-white shadow-lg shadow-lime-500/30',
    titleHover: 'group-hover:text-lime-700',
    buttonHover: 'hover:border-lime-500 hover:bg-lime-500',
    bar: 'from-lime-300 via-green-400 to-lime-500',
    dot: 'bg-lime-500',
    glow: 'group-hover:shadow-[0_18px_40px_-24px_rgba(132,204,22,0.5)]',
  },
  Выпечка: {
    badge: 'bg-yellow-50 text-yellow-700 ring-1 ring-inset ring-yellow-200',
    chip: 'bg-yellow-500 text-white shadow-lg shadow-yellow-500/30',
    titleHover: 'group-hover:text-yellow-700',
    buttonHover: 'hover:border-yellow-500 hover:bg-yellow-500',
    bar: 'from-yellow-300 via-amber-400 to-yellow-500',
    dot: 'bg-yellow-400',
    glow: 'group-hover:shadow-[0_18px_40px_-24px_rgba(234,179,8,0.5)]',
  },
  Десерты: {
    badge: 'bg-pink-50 text-pink-700 ring-1 ring-inset ring-pink-200',
    chip: 'bg-pink-500 text-white shadow-lg shadow-pink-500/30',
    titleHover: 'group-hover:text-pink-600',
    buttonHover: 'hover:border-pink-500 hover:bg-pink-500',
    bar: 'from-pink-300 via-fuchsia-400 to-pink-500',
    dot: 'bg-pink-400',
    glow: 'group-hover:shadow-[0_18px_40px_-24px_rgba(236,72,153,0.5)]',
  },
  Другое: {
    badge: 'bg-slate-50 text-slate-700 ring-1 ring-inset ring-slate-200',
    chip: 'bg-slate-600 text-white shadow-lg shadow-slate-500/30',
    titleHover: 'group-hover:text-slate-700',
    buttonHover: 'hover:border-slate-600 hover:bg-slate-600',
    bar: 'from-slate-300 via-slate-400 to-slate-500',
    dot: 'bg-slate-400',
    glow: 'group-hover:shadow-[0_18px_40px_-24px_rgba(100,116,139,0.45)]',
  },
};

/** Тема по названию категории с безопасным значением по умолчанию. */
export function categoryTheme(category: string | null | undefined): CategoryTheme {
  if (!category) return THEMES['Другое'];
  return THEMES[category] ?? THEMES['Другое'];
}

/** Цвета макронутриентов: белки — роза, жиры — янтарь, углеводы — изумруд. */
export const MACRO_COLORS = {
  protein: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-100',
  fat: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100',
  carbs: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100',
} as const;
