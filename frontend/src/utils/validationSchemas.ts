import { z } from 'zod';

// Регулярка вместо устаревшего .email(): одинаково работает в zod 3 и 4
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const emailField = z
  .string()
  .min(1, 'Email обязателен')
  .regex(emailPattern, 'Некорректный формат email');

const passwordField = z
  .string()
  .min(6, 'Пароль должен содержать минимум 6 символов')
  .max(72, 'Пароль слишком длинный');

export const loginSchema = z.object({
  email: emailField,
  password: passwordField,
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    email: emailField,
    password: passwordField,
    confirmPassword: z.string().min(1, 'Подтвердите пароль'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;

export const recipeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Название минимум 3 символа')
    .max(120, 'Название слишком длинное'),
  description: z.string().trim().max(400, 'Описание до 400 символов'),
  category: z.string().min(1, 'Выберите категорию'),
  image_url: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || /^https?:\/\/.+/i.test(value),
      'Ссылка должна начинаться с http:// или https://',
    ),
  recipe_text: z
    .string()
    .trim()
    .min(20, 'Опишите приготовление хотя бы в 20 символах')
    .max(5000, 'Слишком длинный текст рецепта'),
});

export type RecipeFormValues = z.infer<typeof recipeSchema>;

export interface IngredientRow {
  ingredient_id: number;
  grams: string;
}

/** Проверка ингредиентов вынесена отдельно: строки живут в локальном стейте. */
export function validateIngredients(rows: IngredientRow[]): string | null {
  const filled = rows.filter((r) => r.ingredient_id > 0);
  if (filled.length === 0) return 'Добавьте хотя бы один ингредиент';

  const ids = filled.map((r) => r.ingredient_id);
  if (new Set(ids).size !== ids.length) return 'Ингредиенты не должны повторяться';

  for (const row of filled) {
    const grams = Number(row.grams);
    if (!row.grams || Number.isNaN(grams)) return 'Укажите вес каждого ингредиента';
    if (grams <= 0) return 'Вес ингредиента должен быть больше нуля';
    if (grams > 10000) return 'Слишком большой вес ингредиента';
  }
  return null;
}
