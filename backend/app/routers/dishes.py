"""Рецепты: публичная лента, CRUD для автора, поиск по ингредиентам."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, selectinload

from ..config import MAX_PAGE_SIZE
from ..database import get_db
from ..deps import get_current_user
from ..models import Dish, DishIngredient, Ingredient, User
from ..schemas import (
    DishIn,
    DishOut,
    PaginatedDishes,
    SearchIn,
    SearchResult,
)
from ..services.serializers import dish_to_dict

router = APIRouter(prefix="/dishes", tags=["dishes"])


def _with_relations(db: Session):
    """Жадная загрузка связей, чтобы не было N+1 запросов."""
    return db.query(Dish).options(
        selectinload(Dish.ingredients).selectinload(DishIngredient.ingredient),
        selectinload(Dish.author),
    )


def _load_dish(db: Session, dish_id: int) -> Dish | None:
    return _with_relations(db).filter(Dish.id == dish_id).first()


def _check_ingredients_exist(db: Session, ids: list[int]) -> None:
    found = {row[0] for row in db.query(Ingredient.id).filter(Ingredient.id.in_(ids)).all()}
    missing = sorted(set(ids) - found)
    if missing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ингредиенты не найдены: {', '.join(map(str, missing))}",
        )


@router.get("", response_model=PaginatedDishes)
def list_dishes(
    limit: int = Query(default=12, ge=1, le=MAX_PAGE_SIZE),
    offset: int = Query(default=0, ge=0),
    search: str | None = Query(default=None, max_length=100),
    category: str | None = Query(default=None, max_length=50),
    db: Session = Depends(get_db),
) -> dict:
    query = _with_relations(db).filter(Dish.status == "approved")

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(or_(Dish.name.ilike(pattern), Dish.description.ilike(pattern)))

    if category and category not in {"Все", ""}:
        query = query.filter(Dish.category == category)

    total = query.count()
    items = query.order_by(Dish.id.desc()).offset(offset).limit(limit).all()

    return {
        "items": [dish_to_dict(dish) for dish in items],
        "total": total,
        "limit": limit,
        "offset": offset,
    }


@router.get("/my", response_model=list[DishOut])
def my_dishes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    items = _with_relations(db).filter(Dish.author_id == current_user.id).order_by(Dish.id.desc()).all()
    return [dish_to_dict(dish) for dish in items]


@router.post("/search-by-ingredients", response_model=SearchResult)
def search_by_ingredients(payload: SearchIn, db: Session = Depends(get_db)) -> dict:
    wanted = set(payload.ingredient_ids)
    dishes = _with_relations(db).filter(Dish.status == "approved").all()

    exact: list[dict] = []
    partial: list[dict] = []

    for dish in dishes:
        dish_ids = {item.ingredient_id for item in dish.ingredients}
        matched = len(wanted & dish_ids)
        if matched == 0:
            continue

        missing = len(wanted - dish_ids)
        if missing == 0:
            exact.append(dish_to_dict(dish))
        elif missing <= payload.max_missing:
            partial.append(dish_to_dict(dish))

    # Больше совпадений — выше в списке
    partial.sort(key=lambda item: len(item["ingredients"]), reverse=True)
    return {"exact_matches": exact, "partial_matches": partial}


@router.get("/{dish_id}", response_model=DishOut)
def get_dish(
    dish_id: int,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user),
) -> dict:
    dish = _load_dish(db, dish_id)
    if dish is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Рецепт не найден")

    is_owner = current_user is not None and dish.author_id == current_user.id
    is_admin = current_user is not None and current_user.role.name == "Admin"

    if dish.status != "approved" and not (is_owner or is_admin):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Рецепт не найден")

    return dish_to_dict(dish)


@router.post("", response_model=DishOut, status_code=status.HTTP_201_CREATED)
def create_dish(
    payload: DishIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    _check_ingredients_exist(db, [item.ingredient_id for item in payload.ingredients])

    dish = Dish(
        name=payload.name,
        description=payload.description,
        category=payload.category,
        image_url=payload.image_url,
        recipe_text=payload.recipe_text,
        author_id=current_user.id,
        status="pending",  # новый рецепт проходит модерацию
    )
    dish.ingredients = [
        DishIngredient(ingredient_id=item.ingredient_id, grams=item.grams)
        for item in payload.ingredients
    ]

    db.add(dish)
    db.commit()

    created = _load_dish(db, dish.id)
    if created is None:
        raise HTTPException(status_code=500, detail="Не удалось создать рецепт")
    return dish_to_dict(created)


@router.put("/{dish_id}", response_model=DishOut)
def update_dish(
    dish_id: int,
    payload: DishIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    dish = _load_dish(db, dish_id)
    if dish is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Рецепт не найден")

    is_admin = current_user.role.name == "Admin"
    if dish.author_id != current_user.id and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Редактировать рецепт может только его автор",
        )

    _check_ingredients_exist(db, [item.ingredient_id for item in payload.ingredients])

    dish.name = payload.name
    dish.description = payload.description
    dish.category = payload.category
    dish.image_url = payload.image_url
    dish.recipe_text = payload.recipe_text

    # Правки автора снова уходят на модерацию, администратор публикует сразу
    if not is_admin:
        dish.status = "pending"

    dish.ingredients = [
        DishIngredient(ingredient_id=item.ingredient_id, grams=item.grams)
        for item in payload.ingredients
    ]

    db.commit()

    updated = _load_dish(db, dish_id)
    if updated is None:
        raise HTTPException(status_code=500, detail="Не удалось обновить рецепт")
    return dish_to_dict(updated)


@router.delete("/{dish_id}")
def delete_dish(
    dish_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    dish = db.query(Dish).filter(Dish.id == dish_id).first()
    if dish is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Рецепт не найден")

    if dish.author_id != current_user.id and current_user.role.name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Удалить рецепт может только его автор",
        )

    db.delete(dish)
    db.commit()
    return {"deleted": dish_id}
