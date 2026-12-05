"""Преобразование ORM-объектов в ответы API и расчёт КБЖУ."""

from typing import Any

from ..models import Dish, Ingredient


def ingredient_to_dict(ingredient: Ingredient) -> dict[str, Any]:
    return {
        "id": ingredient.id,
        "name": ingredient.name,
        "calories": ingredient.calories,
        "protein": ingredient.protein,
        "fat": ingredient.fat,
        "carbs": ingredient.carbs,
    }


def dish_nutrition(dish: Dish) -> dict[str, float]:
    """КБЖУ на 100 г готового блюда по сумме ингредиентов."""
    total_weight = 0.0
    calories = 0.0
    protein = 0.0
    fat = 0.0
    carbs = 0.0

    for item in dish.ingredients:
        ingredient = item.ingredient
        if ingredient is None or not item.grams:
            continue
        share = item.grams / 100.0
        total_weight += item.grams
        calories += ingredient.calories * share
        protein += ingredient.protein * share
        fat += ingredient.fat * share
        carbs += ingredient.carbs * share

    if total_weight <= 0:
        return {"calories": 0.0, "protein": 0.0, "fat": 0.0, "carbs": 0.0}

    factor = 100.0 / total_weight
    return {
        "calories": round(calories * factor, 1),
        "protein": round(protein * factor, 1),
        "fat": round(fat * factor, 1),
        "carbs": round(carbs * factor, 1),
    }


def dish_to_dict(dish: Dish) -> dict[str, Any]:
    """Полное представление рецепта.

    Раньше категория и автор терялись при сериализации — теперь возвращаются
    явно, вместе с рассчитанной пищевой ценностью.
    """
    return {
        "id": dish.id,
        "name": dish.name,
        "description": dish.description or "",
        "status": dish.status,
        "category": dish.category or "Другое",
        "image_url": dish.image_url,
        "recipe_text": dish.recipe_text or "",
        "author_id": dish.author_id,
        "author_email": dish.author.email if dish.author else None,
        "ingredients": [
            {
                "ingredient_id": item.ingredient_id,
                "name": item.ingredient.name if item.ingredient else "Продукт удалён",
                "grams": item.grams,
            }
            for item in dish.ingredients
        ],
        "nutrition": dish_nutrition(dish),
    }
