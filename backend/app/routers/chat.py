"""Кулинарный помощник: LLM с откатом на экспертную базу."""

import logging

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from ..database import get_db
from ..deps import get_current_user
from ..models import Ingredient, User
from ..schemas import ChatAnswer, ChatQuery
from ..services.ai import ask_llm
from ..services.replacements import get_smart_replacements

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["chat"])

FALLBACK_ANSWER = (
    "Пока не могу подобрать замену для этого продукта.\n\n"
    "Попробуйте назвать конкретный ингредиент — например, «чем заменить молоко в блинах». "
    "А если продукта нет в подсказке, ориентируйтесь на правило: жидкости меняйте на жидкости, "
    "жиры — на жиры, а яйца в выпечке — на банан, лён или аквафабу."
)


def _expert_answer(target: str | None, candidates: list[str]) -> str:
    if not target:
        return FALLBACK_ANSWER

    if not candidates:
        return (
            f"В нашей базе пока нет готовых замен для «{target}».\n\n"
            "Подскажите, для какого блюда нужна замена, — так можно точнее подобрать вариант."
        )

    lines = [f"Вот чем можно заменить «{target}»:", ""]
    lines.extend(f"- {name}" for name in candidates)
    lines.append("")
    lines.append(
        "Начните с замены в равном объёме, затем попробуйте блюдо: "
        "вкус и текстура могут отличаться, поэтому количество лучше подгонять постепенно."
    )
    return "\n".join(lines)


@router.post("/suggest", response_model=ChatAnswer)
async def suggest(
    payload: ChatQuery,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatAnswer:
    catalog = [row[0] for row in db.query(Ingredient.name).all()]
    target, candidates = get_smart_replacements(payload.query, catalog)

    # Сетевой вызов модели — блокирующий, поэтому уводим его в пул потоков
    answer = await run_in_threadpool(ask_llm, payload.query, target, candidates)

    if answer:
        return ChatAnswer(answer=answer, source="llm", suggestions=candidates)

    # Продукт распознан — отвечаем про него даже без готовых замен,
    # общая заглушка здесь только запутала бы пользователя.
    if target:
        return ChatAnswer(
            answer=_expert_answer(target, candidates),
            source="expert",
            suggestions=candidates,
        )

    return ChatAnswer(answer=FALLBACK_ANSWER, source="fallback", suggestions=[])
