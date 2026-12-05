"""Векторный поиск похожих ингредиентов (опционально).

Требует faiss и sentence-transformers — они вынесены в requirements-ai.txt.
Импорт ленивый, поэтому без этих пакетов приложение запускается нормально.
"""

import logging

logger = logging.getLogger(__name__)

_model = None
_index = None
_names: list[str] = []


def _load_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer

        _model = SentenceTransformer("all-MiniLM-L6-v2")
    return _model


def build_vector_index(names: list[str]) -> bool:
    """Строит индекс FAISS по названиям ингредиентов. Возвращает успех."""
    global _index, _names

    try:
        import faiss
        import numpy as np
    except ImportError:
        logger.info("faiss/numpy не установлены — векторный поиск отключён")
        return False

    if not names:
        return False

    try:
        model = _load_model()
        embeddings = model.encode(names, convert_to_numpy=True).astype("float32")
        faiss.normalize_L2(embeddings)
        _index = faiss.IndexFlatIP(embeddings.shape[1])
        _index.add(embeddings)
        _names = list(names)
        logger.info("Векторный индекс построен: %s записей", len(_names))
        return True
    except Exception as exc:
        logger.warning("Не удалось построить векторный индекс: %s", exc)
        _index = None
        return False


def search_similar_ingredients(query: str, top_k: int = 5) -> list[dict[str, object]]:
    if _index is None:
        return []

    try:
        import faiss

        model = _load_model()
        vector = model.encode([query], convert_to_numpy=True).astype("float32")
        faiss.normalize_L2(vector)
        distances, indices = _index.search(vector, top_k)
    except Exception as exc:
        logger.warning("Ошибка векторного поиска: %s", exc)
        return []

    results: list[dict[str, object]] = []
    for position, index in enumerate(indices[0]):
        if 0 <= index < len(_names):
            results.append({"name": _names[index], "score": float(distances[0][position])})
    return results
