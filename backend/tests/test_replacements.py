"""Тесты подбора замен: словоформы, ложные совпадения, дубли."""

from app.services.replacements import get_smart_replacements

# Справочник, близкий к реальному: с частными вариантами и «ловушками»
CATALOG = [
    "Яйцо куриное",
    "Яйцо перепелиное",
    "Семена льна",
    "Семена чиа",
    "Банан",
    "Авокадо",
    "Молоко",
    "Молоко 3.2%",
    "Кефир",
    "Кефир 1%",
    "Сметана",
    "Сметана 15%",
    "Йогурт греческий",
    "Сливочное масло",
    "Подсолнечное масло",
    "Масло кокосовое",
    "Маслины",
    "Маргарин",
    "Мука пшеничная",
    "Мука овсяная",
    "Крахмал",
    "Мак",
    "Макароны",
    "Рис",
    "Гречка",
    "Сахар",
    "Мед",
    "Петрушка",
    "Укроп",
]


def test_egg_question_finds_product():
    """«яйца» должно находить яйцо — именно этот вопрос ломался."""
    target, substitutes = get_smart_replacements("Чем заменить яйца в омлете?", CATALOG)

    assert target == "Яйцо"
    assert "Яйцо перепелиное" in substitutes
    assert "Семена льна" in substitutes


def test_egg_question_returns_no_animal_or_vegetable_for_baking():
    _, substitutes = get_smart_replacements("чем заменить яйца в выпечке", CATALOG)

    assert substitutes
    assert not any("Маслины" == name for name in substitutes)


def test_butter_is_not_confused_with_olives():
    """«Маслины» совпадали с «маслом» по основе и перебивали продукт."""
    target, substitutes = get_smart_replacements(
        "что вместо сливочного масла в выпечке", CATALOG
    )

    assert target == "Сливочное масло"
    assert "Маслины" not in substitutes
    assert "Подсолнечное масло" in substitutes


def test_macaroni_is_not_matched_by_poppy_seed():
    """Короткая основа «мак» совпадала с «макаронами»."""
    _, substitutes = get_smart_replacements("чем заменить рис", CATALOG)

    assert "Мак" not in substitutes
    assert "Макароны" in substitutes


def test_general_product_preferred_over_specific_variant():
    target, _ = get_smart_replacements("чем заменить муку", CATALOG)

    assert target == "Мука"


def test_similar_variants_are_not_duplicated():
    _, substitutes = get_smart_replacements("чем заменить молоко в блинах", CATALOG)

    assert "Кефир" in substitutes
    assert "Кефир 1%" not in substitutes
    assert "Сметана" in substitutes
    assert "Сметана 15%" not in substitutes


def test_product_absent_from_catalog_uses_rules():
    target, substitutes = get_smart_replacements("чем заменить кинзу", CATALOG)

    assert target == "Кинза"
    assert "Петрушка" in substitutes


def test_unknown_product_returns_nothing():
    target, substitutes = get_smart_replacements("чем заменить нарзан", CATALOG)

    assert target is None
    assert substitutes == []
