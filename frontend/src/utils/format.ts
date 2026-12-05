/** Небольшие помощники форматирования, чтобы не дублировать логику в страницах. */

export function formatNumber(value: number, digits = 0): string {
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** 1 рецепт / 2 рецепта / 5 рецептов */
export function plural(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

export function recipesCount(count: number): string {
  return `${count} ${plural(count, 'рецепт', 'рецепта', 'рецептов')}`;
}

/** Разбиваем текст рецепта на шаги: по пустым строкам и нумерованным пунктам. */
export function splitSteps(text: string): string[] {
  if (!text.trim()) return [];
  return text
    .split(/\n{2,}|\r\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => chunk.replace(/^\s*(шаг\s*\d+[.:)]?|\d+[.)])\s*/i, '').trim())
    .filter(Boolean);
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'На модерации';
    case 'approved':
      return 'Опубликовано';
    case 'rejected':
      return 'Отклонено';
    default:
      return status;
  }
}

export const FALLBACK_IMAGE = '/images/5.jpg';

/** Локальная заглушка, если рецепт добавлен без картинки. */
export function imageFor(url: string | null | undefined, seed = 1): string {
  if (url && url.trim() !== '') return url;
  const index = (Math.abs(seed) % 10) + 1;
  return `/images/${index}.jpg`;
}
