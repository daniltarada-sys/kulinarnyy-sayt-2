import { useEffect, useMemo, useState } from 'react';
import { api, ApiError, CATEGORIES, type Dish, type DishPayload, type Ingredient } from '../../api/client';
import { recipeSchema, validateIngredients, type IngredientRow } from '../../utils/validationSchemas';
import { formatNumber, imageFor } from '../../utils/format';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { toast } from '../../store/toastStore';

interface RecipeFormProps {
  initial?: Dish;
  submitLabel: string;
  heading: string;
  subheading: string;
  onSubmit: (payload: DishPayload) => Promise<void>;
}

const emptyRow = (): IngredientRow => ({ ingredient_id: 0, grams: '' });

export const RecipeForm = ({
  initial,
  submitLabel,
  heading,
  subheading,
  onSubmit,
}: RecipeFormProps) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'Другое');
  const [imageUrl, setImageUrl] = useState(initial?.image_url ?? '');
  const [recipeText, setRecipeText] = useState(initial?.recipe_text ?? '');

  const [rows, setRows] = useState<IngredientRow[]>(
    initial && initial.ingredients.length > 0
      ? initial.ingredients.map((i) => ({ ingredient_id: i.ingredient_id, grams: String(i.grams) }))
      : [emptyRow()],
  );

  const [catalog, setCatalog] = useState<Ingredient[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ingredientError, setIngredientError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .ingredients()
      .then((list) => {
        if (!cancelled) setCatalog(list);
      })
      .catch((e) => {
        if (!cancelled) {
          setCatalogError(
            e instanceof ApiError ? e.message : 'Не удалось загрузить список ингредиентов',
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const byId = useMemo(() => new Map(catalog.map((item) => [item.id, item])), [catalog]);

  // Живой предпросмотр КБЖУ, чтобы автор видел результат до сохранения
  const preview = useMemo(() => {
    let totalWeight = 0;
    let calories = 0;
    let protein = 0;
    let fat = 0;
    let carbs = 0;

    for (const row of rows) {
      const grams = Number(row.grams);
      const item = byId.get(row.ingredient_id);
      if (!item || !grams || Number.isNaN(grams)) continue;
      totalWeight += grams;
      calories += (item.calories * grams) / 100;
      protein += (item.protein * grams) / 100;
      fat += (item.fat * grams) / 100;
      carbs += (item.carbs * grams) / 100;
    }

    if (totalWeight === 0) return null;
    return {
      weight: totalWeight,
      calories: (calories / totalWeight) * 100,
      protein: (protein / totalWeight) * 100,
      fat: (fat / totalWeight) * 100,
      carbs: (carbs / totalWeight) * 100,
    };
  }, [rows, byId]);

  const updateRow = (index: number, patch: Partial<IngredientRow>) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const parsed = recipeSchema.safeParse({
      name,
      description,
      category,
      image_url: imageUrl,
      recipe_text: recipeText,
    });

    const fieldErrors: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
    }

    const ingredientsProblem = validateIngredients(rows);
    setErrors(fieldErrors);
    setIngredientError(ingredientsProblem);

    if (!parsed.success || ingredientsProblem) {
      toast.error('Проверьте выделенные поля формы');
      return;
    }

    const payload: DishPayload = {
      name: parsed.data.name,
      description: parsed.data.description,
      category: parsed.data.category as DishPayload['category'],
      image_url: parsed.data.image_url || null,
      recipe_text: parsed.data.recipe_text,
      ingredients: rows
        .filter((row) => row.ingredient_id > 0)
        .map((row) => ({ ingredient_id: row.ingredient_id, grams: Number(row.grams) })),
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header className="mb-8">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
          {heading}
        </h1>
        <p className="mt-2 text-ink-500">{subheading}</p>
      </header>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_22rem]" noValidate>
        <div className="space-y-6">
          <section className="card-surface p-6 sm:p-7">
            <h2 className="mb-1 font-display text-lg font-bold text-ink-900">Основное</h2>
            <p className="mb-5 text-sm text-ink-500">Название и краткое описание блюда.</p>

            <Input
              label="Название рецепта"
              placeholder="Например: Паста карбонара"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              maxLength={120}
            />

            <Textarea
              label="Краткое описание"
              placeholder="Пара слов о блюде, его вкусе и поводе приготовить"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              error={errors.description}
              maxLength={400}
              hint={`${description.length}/400 символов`}
            />
          </section>

          <section className="card-surface p-6 sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-ink-900">Ингредиенты</h2>
                <p className="mt-1 text-sm text-ink-500">
                  Укажите вес каждого продукта — КБЖУ рассчитается автоматически.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setRows((prev) => [...prev, emptyRow()])}
              >
                + Добавить
              </Button>
            </div>

            {catalogError && (
              <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {catalogError}
              </p>
            )}

            <div className="space-y-3">
              {rows.map((row, index) => (
                <div key={index} className="flex flex-col gap-2 sm:flex-row sm:items-start">
                  <div className="flex-1">
                    <select
                      aria-label={`Ингредиент ${index + 1}`}
                      value={row.ingredient_id || ''}
                      onChange={(e) => updateRow(index, { ingredient_id: Number(e.target.value) })}
                      className="field-base appearance-none"
                    >
                      <option value="">Выберите ингредиент</option>
                      {catalog.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <div className="relative w-32">
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        inputMode="numeric"
                        aria-label={`Вес ингредиента ${index + 1}, граммы`}
                        placeholder="Вес"
                        value={row.grams}
                        onChange={(e) => updateRow(index, { grams: e.target.value })}
                        className="field-base pr-9"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink-400">
                        г
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                      disabled={rows.length === 1}
                      aria-label={`Удалить ингредиент ${index + 1}`}
                      className="flex h-[50px] w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink-200 text-ink-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {ingredientError && (
              <p role="alert" className="mt-3 text-sm font-medium text-red-500">
                {ingredientError}
              </p>
            )}
          </section>

          <section className="card-surface p-6 sm:p-7">
            <h2 className="mb-1 font-display text-lg font-bold text-ink-900">Приготовление</h2>
            <p className="mb-5 text-sm text-ink-500">
              Разделяйте шаги пустой строкой — они оформятся нумерованным списком.
            </p>

            <Textarea
              label="Пошаговый рецепт"
              placeholder={'Обжарьте лук до золотистого цвета.\n\nДобавьте фарш и тушите 10 минут.'}
              rows={9}
              value={recipeText}
              onChange={(e) => setRecipeText(e.target.value)}
              error={errors.recipe_text}
              hint={`${recipeText.length} символов`}
            />
          </section>
        </div>

        {/* Боковая колонка */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section className="card-surface p-6">
            <Select
              label="Категория"
              options={CATEGORIES}
              value={category}
              onChange={(e) => setCategory(e.target.value as DishPayload['category'])}
              error={errors.category}
            />

            <Input
              label="Ссылка на фото"
              placeholder="https://…"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              error={errors.image_url}
              hint="Необязательно: подставим картинку по умолчанию"
            />

            <div className="overflow-hidden rounded-2xl border border-ink-100">
              <img
                src={imageFor(imageUrl, initial?.id ?? 3)}
                alt="Предпросмотр блюда"
                className="h-40 w-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/images/5.jpg';
                }}
              />
            </div>
          </section>

          <section className="card-surface p-6">
            <h3 className="font-display text-base font-bold text-ink-900">Пищевая ценность</h3>
            <p className="mt-1 text-xs text-ink-400">На 100 г, рассчитывается автоматически</p>

            {preview ? (
              <>
                <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-xl bg-brand-50 p-2.5">
                    <div className="font-display text-lg font-extrabold text-brand-600">
                      {formatNumber(preview.calories)}
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-ink-400">ккал</div>
                  </div>
                  <div className="rounded-xl bg-ink-50 p-2.5">
                    <div className="font-display text-lg font-extrabold text-ink-900">
                      {formatNumber(preview.weight)} г
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-ink-400">вес</div>
                  </div>
                  <div className="rounded-xl bg-ink-50 p-2.5">
                    <div className="text-sm font-bold text-ink-800">
                      {formatNumber(preview.protein, 1)} г
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-ink-400">белки</div>
                  </div>
                  <div className="rounded-xl bg-ink-50 p-2.5">
                    <div className="text-sm font-bold text-ink-800">
                      {formatNumber(preview.fat, 1)} г
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-ink-400">жиры</div>
                  </div>
                  <div className="col-span-2 rounded-xl bg-ink-50 p-2.5">
                    <div className="text-sm font-bold text-ink-800">
                      {formatNumber(preview.carbs, 1)} г
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-ink-400">углеводы</div>
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-4 rounded-xl bg-ink-50 p-3 text-xs text-ink-400">
                Добавьте ингредиенты с весом, чтобы увидеть расчёт.
              </p>
            )}
          </section>

          <Button type="submit" fullWidth size="lg" isLoading={submitting}>
            {submitLabel}
          </Button>
        </aside>
      </form>
    </div>
  );
};
