"""Настройки приложения.

Все значения читаются из переменных окружения, чтобы секретный ключ и адреса
не были зашиты в код. Значения по умолчанию рассчитаны на локальную разработку.
"""

import os
import warnings
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

DATABASE_PATH = Path(os.getenv("DATABASE_PATH", BASE_DIR / "culinary.db"))
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATABASE_PATH}")

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-me-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "14"))

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
    ).split(",")
    if origin.strip()
]

# --- LLM (необязательный компонент) ---
AI_ENABLED = os.getenv("AI_ENABLED", "true").lower() in {"1", "true", "yes"}
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")
OLLAMA_TIMEOUT = float(os.getenv("OLLAMA_TIMEOUT", "25"))

# --- Ограничения API ---
MAX_PAGE_SIZE = int(os.getenv("MAX_PAGE_SIZE", "60"))

if SECRET_KEY == "dev-secret-change-me-in-production":
    warnings.warn(
        "SECRET_KEY не задан: используется значение для разработки. "
        "Перед публикацией задайте переменную окружения SECRET_KEY.",
        stacklevel=2,
    )
