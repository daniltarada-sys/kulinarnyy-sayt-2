# Бэкенд кулинарного сайта (v2)

FastAPI + SQLAlchemy + SQLite. Версия 2 — переработанная: модульная структура,
валидация входных данных, рабочий refresh-токен и опциональная LLM.

## Структура

```
backend/
├── app/
│   ├── config.py          настройки из переменных окружения
│   ├── database.py        подключение к БД и сессии
│   ├── models.py          ORM-модели (Role, User, Ingredient, Dish, DishIngredient)
│   ├── schemas.py         Pydantic-схемы и валидация
│   ├── security.py        bcrypt + JWT
│   ├── deps.py            текущий пользователь, проверка прав
│   ├── routers/           auth, ingredients, dishes, admin, chat
│   ├── services/          сериализация, КБЖУ, замены, LLM, векторный поиск
│   └── main.py            сборка приложения
├── seed.py                наполнение базы демо-данными
├── requirements.txt       основные зависимости
└── requirements-ai.txt    необязательные: ollama, faiss, sentence-transformers
```

## Запуск

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
copy .env.example .env         # и задайте SECRET_KEY
python seed.py                 # демо-данные и админ
uvicorn app.main:app --reload
```

Документация API: http://localhost:8000/api/docs
Проверка живости: http://localhost:8000/api/health

## Эндпоинты

| Метод | Путь | Доступ | Назначение |
|---|---|---|---|
| POST | `/api/auth/register` | все | регистрация |
| POST | `/api/auth/login` | все | вход, выдаёт пару токенов |
| POST | `/api/auth/refresh` | все | обновление access-токена |
| GET | `/api/auth/me` | вход | текущий пользователь |
| GET | `/api/ingredients` | все | справочник с поиском |
| GET | `/api/dishes` | все | лента опубликованных, пагинация |
| GET | `/api/dishes/my` | вход | рецепты автора |
| GET | `/api/dishes/{id}` | все | рецепт (неопубликованный — только автору) |
| POST | `/api/dishes` | вход | создать рецепт (уходит на модерацию) |
| PUT | `/api/dishes/{id}` | автор/админ | изменить рецепт |
| DELETE | `/api/dishes/{id}` | автор/админ | удалить рецепт |
| POST | `/api/dishes/search-by-ingredients` | все | поиск по набору продуктов |
| GET | `/api/admin/dishes?status=` | админ | список для модерации |
| POST | `/api/admin/dishes/{id}/approve` | админ | опубликовать |
| POST | `/api/admin/dishes/{id}/reject` | админ | отклонить |
| POST | `/api/admin/ingredients` | админ | добавить продукт |
| PUT | `/api/admin/ingredients/{id}` | админ | изменить продукт |
| DELETE | `/api/admin/ingredients/{id}` | админ | удалить продукт |
| POST | `/api/chat/suggest` | вход | подсказка по замене |

## Что изменилось по сравнению с v1

- Категория рецепта теперь сохраняется и возвращается в ответе (раньше терялась).
- `ollama`, `faiss`, `sentence-transformers` больше не обязательны: импорт ленивый,
  приложение стартует без них.
- Секретный ключ и CORS — из переменных окружения, а не из кода.
- Убран устаревший `@app.on_event`, сессии БД закрываются через `get_db`.
- Устранены N+1 запросы: связи загружаются через `selectinload`.
- Пагинация возвращает `total`, фильтр по категории работает в SQL.
- `/api/chat/suggest` требует авторизации, блокирующий вызов LLM уходит в пул потоков,
  при недоступной модели ответ строится по экспертной базе (`source: expert`).
- Понятные ошибки: 400 на несуществующие ингредиенты, 403 на чужие рецепты, 409 на дубли.

## Тесты

```bash
pip install -r requirements-dev.txt
pytest
```
