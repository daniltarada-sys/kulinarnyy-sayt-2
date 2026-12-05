"""Необязательная интеграция с локальной LLM через Ollama.

Модуль не импортирует ollama на уровне пакета: если библиотека или сервер
недоступны, приложение продолжает работать и отвечает по экспертной базе.
"""

import logging

from ..config import AI_ENABLED, OLLAMA_HOST, OLLAMA_MODEL, OLLAMA_TIMEOUT

logger = logging.getLogger(__name__)

_SYSTEM_PROMPT = (
    "Ты — опытный кулинарный технолог. Отвечай по-русски, кратко и по делу. "
    "Не используй markdown-разметку, таблицы и эмодзи. "
    "Структура ответа: 2-4 замены списком, затем одна короткая рекомендация, "
    "как замена повлияет на вкус или текстуру."
)


def build_prompt(query: str, target: str | None, candidates: list[str]) -> str:
    parts = [f"Вопрос пользователя: {query.strip()}"]
    if target:
        parts.append(f"Заменяемый ингредиент: {target}")
    if candidates:
        parts.append("Возможные замены из нашей базы: " + ", ".join(candidates))
    parts.append("Предложи замену и объясни разницу во вкусе.")
    return "\n".join(parts)


def ask_llm(query: str, target: str | None, candidates: list[str]) -> str | None:
    """Возвращает ответ модели или None, если LLM недоступна."""
    if not AI_ENABLED:
        return None

    try:
        import ollama  # импорт внутри функции: пакет необязательный
    except ImportError:
        logger.info("Пакет ollama не установлен — используется экспертная база")
        return None

    try:
        client = ollama.Client(host=OLLAMA_HOST, timeout=OLLAMA_TIMEOUT)
        response = client.chat(
            model=OLLAMA_MODEL,
            messages=[
                {"role": "system", "content": _SYSTEM_PROMPT},
                {"role": "user", "content": build_prompt(query, target, candidates)},
            ],
            options={"temperature": 0.3},
        )
        content = (response.get("message") or {}).get("content", "")
        content = content.strip()
        return content or None
    except Exception as exc:  # сервер выключен, модель не скачана и т.п.
        logger.warning("LLM недоступна: %s", exc)
        return None


def llm_status() -> str:
    """Короткий статус для /api/health без сетевых запросов."""
    if not AI_ENABLED:
        return "disabled"
    try:
        import ollama  # noqa: F401
    except ImportError:
        return "package-missing"
    return "configured"
