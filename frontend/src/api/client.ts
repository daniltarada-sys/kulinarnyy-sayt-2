// src/api/client.ts
const BASE_URL = '/api';

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY);
  },
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
}

export const CATEGORIES = [
  'Завтраки',
  'Салаты',
  'Супы',
  'Горячее',
  'Гарниры',
  'Выпечка',
  'Десерты',
  'Другое',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type DishStatus = 'pending' | 'approved' | 'rejected';

/** Достаём человекочитаемое сообщение из ответа FastAPI. */
function extractDetail(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === 'string') return detail;
  // FastAPI на ошибках валидации отдаёт массив объектов
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (item && typeof item === 'object' && 'msg' in item) {
          return String((item as { msg: unknown }).msg);
        }
        return null;
      })
      .filter((m): m is string => Boolean(m));
    if (messages.length) return messages.join('. ');
  }
  return fallback;
}

// Обновление токена должно быть единственным на всё приложение,
// иначе параллельные 401 устроят гонку из refresh-запросов.
let refreshInFlight: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const refreshToken = tokenStore.refresh;
  if (!refreshToken) return false;

  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(`${BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
        if (!res.ok) return false;
        const data = (await res.json()) as TokenResponse;
        tokenStore.set(data.access_token, data.refresh_token);
        return true;
      } catch {
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();
  }

  return refreshInFlight;
}

async function request<T>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
  const { body, auth = false, headers, ...rest } = options;

  const finalHeaders: Record<string, string> = {
    ...(headers as Record<string, string> | undefined),
  };

  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';

  if (auth && tokenStore.access) {
    finalHeaders.Authorization = `Bearer ${tokenStore.access}`;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Не удалось связаться с сервером. Проверьте, запущен ли бэкенд.');
  }

  // Истёк access-токен — один раз пробуем обновиться и повторяем запрос.
  if (res.status === 401 && auth && !retried) {
    const refreshed = await refreshTokens();
    if (refreshed) return request<T>(path, options, true);
    tokenStore.clear();
  }

  if (!res.ok) {
    let detail = `Ошибка запроса (${res.status})`;
    try {
      detail = extractDetail(await res.json(), detail);
    } catch {
      /* тело не JSON — оставляем сообщение по умолчанию */
    }
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// ---------- Типы ----------
export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UserOut {
  id: number;
  email: string;
  role: string;
}

export interface Ingredient {
  id: number;
  name: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface DishIngredient {
  ingredient_id: number;
  name: string;
  grams: number;
}

export interface Nutrition {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface Dish {
  id: number;
  name: string;
  description: string;
  status: DishStatus;
  category: Category;
  image_url: string | null;
  recipe_text: string;
  author_id: number | null;
  author_email: string | null;
  ingredients: DishIngredient[];
  nutrition: Nutrition;
}

export interface DishPayload {
  name: string;
  description: string;
  category: Category;
  image_url?: string | null;
  recipe_text: string;
  ingredients: { ingredient_id: number; grams: number }[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ChatAnswer {
  answer: string;
  source: 'llm' | 'expert' | 'fallback';
  suggestions: string[];
}

// ---------- API ----------
export const api = {
  // AUTH
  register: (email: string, password: string) =>
    request<{ status: string; message: string; user_id: number }>('/auth/register', {
      method: 'POST',
      body: { email, password },
    }),

  login: (email: string, password: string) =>
    request<TokenResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  me: () => request<UserOut>('/auth/me', { auth: true }),

  // INGREDIENTS
  ingredients: (search?: string) => {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    return request<Ingredient[]>(`/ingredients${q}`);
  },

  // DISHES
  dishes: (params: { limit?: number; offset?: number; search?: string; category?: string } = {}) => {
    const { limit = 12, offset = 0, search, category } = params;
    const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (search) query.set('search', search);
    if (category && category !== 'Все') query.set('category', category);
    return request<Paginated<Dish>>(`/dishes?${query.toString()}`);
  },

  dish: (id: number) => request<Dish>(`/dishes/${id}`),

  createDish: (payload: DishPayload) =>
    request<Dish>('/dishes', { method: 'POST', body: payload, auth: true }),

  myDishes: () => request<Dish[]>('/dishes/my', { auth: true }),

  updateDish: (id: number, payload: DishPayload) =>
    request<Dish>(`/dishes/${id}`, { method: 'PUT', body: payload, auth: true }),

  deleteDish: (id: number) =>
    request<{ deleted: number }>(`/dishes/${id}`, { method: 'DELETE', auth: true }),

  searchByIngredients: (ingredientIds: number[], maxMissing = 2) =>
    request<{ exact_matches: Dish[]; partial_matches: Dish[] }>(
      '/dishes/search-by-ingredients',
      {
        method: 'POST',
        body: { ingredient_ids: ingredientIds, max_missing: maxMissing },
      },
    ),

  // ADMIN
  adminGetDishes: (status?: DishStatus) => {
    const q = status ? `?status=${status}` : '';
    return request<Dish[]>(`/admin/dishes${q}`, { auth: true });
  },

  adminApproveDish: (id: number) =>
    request<Dish>(`/admin/dishes/${id}/approve`, { method: 'POST', auth: true }),

  adminRejectDish: (id: number) =>
    request<Dish>(`/admin/dishes/${id}/reject`, { method: 'POST', auth: true }),

  adminDeleteDish: (id: number) =>
    request<{ deleted: number }>(`/admin/dishes/${id}`, { method: 'DELETE', auth: true }),

  // AI CHAT
  chatSuggest: (query: string) =>
    request<ChatAnswer>('/chat/suggest', { method: 'POST', body: { query }, auth: true }),
};
