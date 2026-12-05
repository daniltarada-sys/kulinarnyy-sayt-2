"""Pydantic-схемы: валидация входящих данных и форма ответов API."""

from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator

Category = Literal[
    "Завтраки",
    "Салаты",
    "Супы",
    "Горячее",
    "Гарниры",
    "Выпечка",
    "Десерты",
    "Другое",
]

CATEGORIES: tuple[str, ...] = (
    "Завтраки",
    "Салаты",
    "Супы",
    "Горячее",
    "Гарниры",
    "Выпечка",
    "Десерты",
    "Другое",
)

DishStatus = Literal["pending", "approved", "rejected"]


# ---------- Auth ----------
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=10)


class UserOut(BaseModel):
    id: int
    email: EmailStr
    role: str


class RegisterResult(BaseModel):
    status: str
    message: str
    user_id: int


# ---------- Ingredients ----------
class IngredientIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    calories: float = Field(ge=0, le=10000)
    protein: float = Field(ge=0, le=1000)
    fat: float = Field(ge=0, le=1000)
    carbs: float = Field(ge=0, le=1000)

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Название не может быть пустым")
        return cleaned


class IngredientOut(BaseModel):
    id: int
    name: str
    calories: float
    protein: float
    fat: float
    carbs: float


# ---------- Dishes ----------
class DishIngredientIn(BaseModel):
    ingredient_id: int = Field(gt=0)
    grams: float = Field(gt=0, le=10000)


class DishIn(BaseModel):
    name: str = Field(min_length=3, max_length=200)
    description: str = Field(default="", max_length=2000)
    category: Category = "Другое"
    image_url: str | None = Field(default=None, max_length=500)
    recipe_text: str = Field(default="", max_length=5000)
    ingredients: list[DishIngredientIn] = Field(min_length=1, max_length=60)

    @field_validator("name", "description", "recipe_text")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return value.strip()

    @field_validator("image_url")
    @classmethod
    def check_image_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not cleaned.lower().startswith(("http://", "https://")):
            raise ValueError("Ссылка на изображение должна начинаться с http:// или https://")
        return cleaned

    @field_validator("ingredients")
    @classmethod
    def unique_ingredients(cls, value: list[DishIngredientIn]) -> list[DishIngredientIn]:
        ids = [item.ingredient_id for item in value]
        if len(ids) != len(set(ids)):
            raise ValueError("Ингредиенты не должны повторяться")
        return value


class DishIngredientOut(BaseModel):
    ingredient_id: int
    name: str
    grams: float


class NutritionOut(BaseModel):
    calories: float
    protein: float
    fat: float
    carbs: float


class DishOut(BaseModel):
    id: int
    name: str
    description: str
    status: DishStatus
    category: str
    image_url: str | None
    recipe_text: str
    author_id: int | None
    author_email: str | None
    ingredients: list[DishIngredientOut]
    nutrition: NutritionOut


class PaginatedDishes(BaseModel):
    items: list[DishOut]
    total: int
    limit: int
    offset: int


class SearchIn(BaseModel):
    ingredient_ids: list[int] = Field(min_length=1, max_length=40)
    max_missing: int = Field(default=2, ge=0, le=10)


class SearchResult(BaseModel):
    exact_matches: list[DishOut]
    partial_matches: list[DishOut]


# ---------- Chat ----------
class ChatQuery(BaseModel):
    query: str = Field(min_length=2, max_length=300)


class ChatAnswer(BaseModel):
    answer: str
    source: Literal["llm", "expert", "fallback"]
    suggestions: list[str] = Field(default_factory=list)
