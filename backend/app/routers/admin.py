"""Админ-панель: модерация рецептов и управление справочником."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..deps import require_admin
from ..models import Dish, DishIngredient, Ingredient, User
from ..schemas import DishOut, IngredientIn, IngredientOut
from ..services.serializers import dish_to_dict, ingredient_to_dict

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])

VALID_STATUSES = {"pending", "approved", "rejected"}


def _load_dish(db: Session, dish_id: int) -> Dish | None:
    return (
        db.query(Dish)
        .options(
            selectinload(Dish.ingredients).selectinload(DishIngredient.ingredient),
            selectinload(Dish.author),
        )
        .filter(Dish.id == dish_id)
        .first()
    )


@router.get("/dishes", response_model=list[DishOut])
def list_all_dishes(
    status_filter: str | None = Query(default=None, alias="status", max_length=20),
    db: Session = Depends(get_db),
) -> list[dict]:
    query = db.query(Dish).options(
        selectinload(Dish.ingredients).selectinload(DishIngredient.ingredient),
        selectinload(Dish.author),
    )

    if status_filter:
        if status_filter not in VALID_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Недопустимый статус: {status_filter}",
            )
        query = query.filter(Dish.status == status_filter)

    items = query.order_by(Dish.id.desc()).all()
    return [dish_to_dict(dish) for dish in items]


def _set_status(db: Session, dish_id: int, new_status: str) -> dict:
    dish = _load_dish(db, dish_id)
    if dish is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Рецепт не найден")

    dish.status = new_status
    db.commit()

    updated = _load_dish(db, dish_id)
    if updated is None:
        raise HTTPException(status_code=500, detail="Не удалось обновить рецепт")
    return dish_to_dict(updated)


@router.post("/dishes/{dish_id}/approve", response_model=DishOut)
def approve_dish(dish_id: int, db: Session = Depends(get_db)) -> dict:
    return _set_status(db, dish_id, "approved")


@router.post("/dishes/{dish_id}/reject", response_model=DishOut)
def reject_dish(dish_id: int, db: Session = Depends(get_db)) -> dict:
    return _set_status(db, dish_id, "rejected")


@router.delete("/dishes/{dish_id}")
def delete_dish(dish_id: int, db: Session = Depends(get_db)) -> dict:
    dish = db.query(Dish).filter(Dish.id == dish_id).first()
    if dish is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Рецепт не найден")

    db.delete(dish)
    db.commit()
    return {"deleted": dish_id}


# ---------- Справочник ингредиентов ----------
@router.post("/ingredients", response_model=IngredientOut, status_code=status.HTTP_201_CREATED)
def create_ingredient(payload: IngredientIn, db: Session = Depends(get_db)) -> dict:
    exists = db.query(Ingredient).filter(Ingredient.name.ilike(payload.name)).first()
    if exists:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Такой ингредиент уже есть в справочнике",
        )

    ingredient = Ingredient(**payload.model_dump())
    db.add(ingredient)
    db.commit()
    db.refresh(ingredient)
    return ingredient_to_dict(ingredient)


@router.put("/ingredients/{ingredient_id}", response_model=IngredientOut)
def update_ingredient(
    ingredient_id: int,
    payload: IngredientIn,
    db: Session = Depends(get_db),
) -> dict:
    ingredient = db.query(Ingredient).filter(Ingredient.id == ingredient_id).first()
    if ingredient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ингредиент не найден")

    for field, value in payload.model_dump().items():
        setattr(ingredient, field, value)

    db.commit()
    db.refresh(ingredient)
    return ingredient_to_dict(ingredient)


@router.delete("/ingredients/{ingredient_id}")
def delete_ingredient(ingredient_id: int, db: Session = Depends(get_db)) -> dict:
    ingredient = db.query(Ingredient).filter(Ingredient.id == ingredient_id).first()
    if ingredient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ингредиент не найден")

    used = db.query(DishIngredient).filter(DishIngredient.ingredient_id == ingredient_id).count()
    if used:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Ингредиент используется в {used} рецептах и не может быть удалён",
        )

    db.delete(ingredient)
    db.commit()
    return {"deleted": ingredient_id}
