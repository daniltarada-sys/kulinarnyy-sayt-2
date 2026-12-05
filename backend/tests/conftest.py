"""Общие фикстуры для тестов API.

Тестовая база создаётся во временном файле, поэтому рабочие данные не затрагиваются.
"""

import os
import tempfile
from pathlib import Path

os.environ["SECRET_KEY"] = "test-secret-key"
os.environ["AI_ENABLED"] = "false"
os.environ["DATABASE_PATH"] = str(Path(tempfile.gettempdir()) / "culinary_test.db")

# Чистим файл до импорта приложения, чтобы тесты были независимы от прошлых прогонов
_db_file = Path(os.environ["DATABASE_PATH"])
if _db_file.exists():
    _db_file.unlink()

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Ingredient, Role, User  # noqa: E402
from app.security import get_password_hash  # noqa: E402

ADMIN_EMAIL = "admin@test.ru"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="session")
def client():
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        admin_role = Role(name="Admin")
        user_role = Role(name="User")
        db.add_all([admin_role, user_role])
        db.flush()

        db.add(
            User(
                email=ADMIN_EMAIL,
                hashed_password=get_password_hash(ADMIN_PASSWORD),
                role_id=admin_role.id,
            )
        )

        db.add_all(
            [
                Ingredient(name="Молоко", calories=60, protein=3.2, fat=3.6, carbs=4.7),
                Ingredient(name="Мука пшеничная", calories=342, protein=10.3, fat=1.1, carbs=70),
                Ingredient(name="Яйцо", calories=157, protein=12.7, fat=11.5, carbs=0.7),
                Ingredient(name="Кефир", calories=40, protein=3.0, fat=1.0, carbs=4.0),
            ]
        )
        db.commit()

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def auth_headers(client):
    email = "user@test.ru"
    password = "secret123"
    client.post("/api/auth/register", json={"email": email, "password": password})
    response = client.post("/api/auth/login", json={"email": email, "password": password})
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_headers(client):
    response = client.post(
        "/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
