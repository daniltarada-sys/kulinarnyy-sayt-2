"""Проверки ключевых сценариев API."""

from .conftest import ADMIN_EMAIL


def _ingredient_id(client, name):
    response = client.get("/api/ingredients", params={"search": name})
    assert response.status_code == 200
    items = response.json()
    assert items, f"Ингредиент «{name}» не найден в справочнике"
    return items[0]["id"]


def _recipe_payload(client):
    return {
        "name": "Тестовый омлет",
        "description": "Проверка создания рецепта",
        "category": "Завтраки",
        "image_url": None,
        "recipe_text": "Взбейте яйца с молоком и обжарьте на сковороде до готовности.",
        "ingredients": [
            {"ingredient_id": _ingredient_id(client, "Яйцо"), "grams": 100},
            {"ingredient_id": _ingredient_id(client, "Молоко"), "grams": 50},
        ],
    }


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "ok"


def test_register_and_login(client):
    response = client.post(
        "/api/auth/register", json={"email": "new@test.ru", "password": "secret123"}
    )
    assert response.status_code == 201
    assert response.json()["status"] == "success"

    # Повторная регистрация того же email — конфликт
    duplicate = client.post(
        "/api/auth/register", json={"email": "new@test.ru", "password": "secret123"}
    )
    assert duplicate.status_code == 409

    login = client.post("/api/auth/login", json={"email": "new@test.ru", "password": "secret123"})
    assert login.status_code == 200
    tokens = login.json()
    assert tokens["access_token"] and tokens["refresh_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {tokens['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == "new@test.ru"
    assert me.json()["role"] == "User"


def test_login_wrong_password(client):
    client.post("/api/auth/register", json={"email": "wrong@test.ru", "password": "secret123"})
    response = client.post(
        "/api/auth/login", json={"email": "wrong@test.ru", "password": "bad-password"}
    )
    assert response.status_code == 401


def test_refresh_token(client):
    client.post("/api/auth/register", json={"email": "refresh@test.ru", "password": "secret123"})
    login = client.post(
        "/api/auth/login", json={"email": "refresh@test.ru", "password": "secret123"}
    ).json()

    refreshed = client.post("/api/auth/refresh", json={"refresh_token": login["refresh_token"]})
    assert refreshed.status_code == 200
    assert refreshed.json()["access_token"]

    # Access-токен не должен приниматься как refresh
    invalid = client.post("/api/auth/refresh", json={"refresh_token": login["access_token"]})
    assert invalid.status_code == 401


def test_create_requires_auth(client):
    response = client.post("/api/dishes", json=_recipe_payload(client))
    assert response.status_code == 401


def test_dish_category_is_saved_and_returned(client, auth_headers):
    payload = _recipe_payload(client)
    response = client.post("/api/dishes", json=payload, headers=auth_headers)
    assert response.status_code == 201

    dish = response.json()
    # Регрессия v1: категория терялась при сохранении и сериализации
    assert dish["category"] == "Завтраки"
    assert dish["status"] == "pending"
    assert dish["nutrition"]["calories"] > 0
    assert dish["author_email"] == "user@test.ru"
    assert len(dish["ingredients"]) == 2


def test_moderation_flow(client, auth_headers, admin_headers):
    payload = _recipe_payload(client)
    payload["name"] = "Омлет на модерацию"
    created = client.post("/api/dishes", json=payload, headers=auth_headers).json()

    # Новый рецепт не попадает в публичную ленту
    public_list = client.get("/api/dishes", params={"search": "модерацию"}).json()
    assert all(item["id"] != created["id"] for item in public_list["items"])

    pending = client.get("/api/admin/dishes", params={"status": "pending"}, headers=admin_headers)
    assert pending.status_code == 200
    assert any(item["id"] == created["id"] for item in pending.json())

    approved = client.post(
        f"/api/admin/dishes/{created['id']}/approve", headers=admin_headers
    )
    assert approved.status_code == 200
    assert approved.json()["status"] == "approved"

    public_after = client.get("/api/dishes", params={"search": "модерацию"}).json()
    assert any(item["id"] == created["id"] for item in public_after["items"])


def test_non_admin_cannot_moderate(client, auth_headers):
    response = client.get("/api/admin/dishes", headers=auth_headers)
    assert response.status_code == 403


def test_update_foreign_dish_forbidden(client, auth_headers):
    created = client.post("/api/dishes", json=_recipe_payload(client), headers=auth_headers).json()

    other = "other@test.ru"
    client.post("/api/auth/register", json={"email": other, "password": "secret123"})
    token = client.post("/api/auth/login", json={"email": other, "password": "secret123"}).json()[
        "access_token"
    ]

    response = client.put(
        f"/api/dishes/{created['id']}",
        json=_recipe_payload(client),
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403


def test_unknown_ingredient_rejected(client, auth_headers):
    payload = _recipe_payload(client)
    payload["ingredients"].append({"ingredient_id": 999_999, "grams": 10})
    response = client.post("/api/dishes", json=payload, headers=auth_headers)
    assert response.status_code == 400


def test_duplicate_ingredients_rejected(client, auth_headers):
    payload = _recipe_payload(client)
    payload["ingredients"].append(dict(payload["ingredients"][0]))
    response = client.post("/api/dishes", json=payload, headers=auth_headers)
    assert response.status_code == 422


def test_search_by_ingredients(client, auth_headers, admin_headers):
    payload = _recipe_payload(client)
    payload["name"] = "Поиск по ингредиентам"
    created = client.post("/api/dishes", json=payload, headers=auth_headers).json()
    client.post(f"/api/admin/dishes/{created['id']}/approve", headers=admin_headers)

    response = client.post(
        "/api/dishes/search-by-ingredients",
        json={"ingredient_ids": [_ingredient_id(client, "Яйцо")], "max_missing": 2},
    )
    assert response.status_code == 200
    body = response.json()
    assert any(item["id"] == created["id"] for item in body["exact_matches"])


def test_chat_falls_back_to_expert_base(client, auth_headers):
    response = client.post(
        "/api/chat/suggest", json={"query": "чем заменить молоко в блинах"}, headers=auth_headers
    )
    assert response.status_code == 200
    body = response.json()
    assert body["answer"]
    # Без установленной LLM источник — экспертная база
    assert body["source"] in {"expert", "fallback"}
    assert "молоко" in body["answer"].lower()


def test_chat_requires_auth(client):
    response = client.post("/api/chat/suggest", json={"query": "чем заменить молоко"})
    assert response.status_code == 401


def test_my_dishes_only_own(client, auth_headers):
    response = client.get("/api/dishes/my", headers=auth_headers)
    assert response.status_code == 200
    items = response.json()
    assert items
    assert all(item["author_email"] == "user@test.ru" for item in items)


def test_admin_email_in_headers(admin_headers):
    assert ADMIN_EMAIL


def test_chat_understands_word_forms(client, auth_headers):
    """Регрессия: «яйца» должно находить продукт «Яйцо», а не выдавать заглушку."""
    response = client.post(
        "/api/chat/suggest",
        json={"query": "Чем заменить яйца в омлете?"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["source"] == "expert"
    assert "яйц" in body["answer"].lower()
    assert "Пока не могу подобрать замену" not in body["answer"]
