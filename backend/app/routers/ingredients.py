"""Справочник ингредиентов."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Ingredient
from ..schemas import IngredientOut
from ..services.serializers import ingredient_to_dict

router = APIRouter(prefix="/ingredients", tags=["ingredients"])


@router.get("", response_model=list[IngredientOut])
def list_ingredients(
    search: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=500, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[dict]:
    # Фильтрация выполняется в SQL, а не перебором всех строк в Python
    query = db.query(Ingredient)
    if search and search.strip():
        query = query.filter(Ingredient.name.ilike(f"%{search.strip()}%"))

    items = query.order_by(Ingredient.name).limit(limit).all()
    return [ingredient_to_dict(item) for item in items]
