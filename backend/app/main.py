"""Точка входа FastAPI-приложения."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from .config import CORS_ORIGINS
from .database import engine, init_db
from .routers import admin, auth, chat, dishes, ingredients
from .services.ai import llm_status

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    logger.info("База данных готова, приложение запущено")
    yield
    engine.dispose()


app = FastAPI(
    title="Кулинарный сайт API",
    description="Рецепты, КБЖУ и подсказки по замене ингредиентов.",
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(ingredients.router, prefix="/api")
app.include_router(dishes.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(chat.router, prefix="/api")


@app.get("/api/health", tags=["system"])
def health() -> dict:
    """Проверка живости: доступ к БД и статус LLM."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        database = "ok"
    except Exception as exc:  # pragma: no cover - диагностика
        logger.error("Проверка БД не прошла: %s", exc)
        database = "error"

    return {
        "status": "ok" if database == "ok" else "degraded",
        "database": database,
        "llm": llm_status(),
    }
