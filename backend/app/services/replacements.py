"""Экспертные правила замены ингредиентов.

Работают без LLM и без интернета: если модель недоступна, пользователь всё
равно получает осмысленный ответ.

Поиск продукта и замен идёт по основам слов, а не по точным подстрокам:
иначе вопрос «чем заменить яйца» не находил продукт «Яйцо куриное».
"""

import re
from collections.abc import Iterable

_WORD_RE = re.compile(r"[а-яёa-z0-9]+")

# Слова вопроса, которые не являются продуктами
_STOPWORDS = frozenset(
    {
        "чем",
        "что",
        "вместо",
        "заменить",
        "замена",
        "замену",
        "можно",
        "нужно",
        "как",
        "для",
        "при",
        "это",
        "есть",
        "без",
        "или",
        "если",
        "очень",
        "блюдо",
        "блюда",
        "рецепт",
        "рецепте",
        "готовить",
        "готовке",
    }
)

# Окончания, которые отбрасываем, чтобы «яйца» и «яйцо» дали одну основу
_ENDINGS = tuple(
    sorted(
        {
            "ами",
            "ями",
            "ыми",
            "ими",
            "ого",
            "его",
            "ому",
            "ему",
            "ов",
            "ев",
            "ей",
            "ой",
            "ый",
            "ий",
            "ая",
            "яя",
            "ое",
            "ее",
            "ые",
            "ие",
            "ия",
            "ию",
            "ам",
            "ям",
            "ах",
            "ях",
            "ом",
            "ем",
            "ую",
            "юю",
            "а",
            "я",
            "ы",
            "и",
            "е",
            "о",
            "у",
            "ю",
            "ь",
            "й",
        },
        key=len,
        reverse=True,
    )
)

# В выпечке и десертах мясо, рыба, овощи и бобовые — неудачная замена
_BAKING_KEYWORDS = (
    "блин",
    "выпечк",
    "торт",
    "печен",
    "кекс",
    "яйц",
    "молок",
    "тест",
    "омлет",
    "запеканк",
)

_BAKING_FORBIDDEN = (
    "чечевиц",
    "горох",
    "фасол",
    "нут",
    "капуст",
    "огурц",
    "помидор",
    "перц",
    "баклажан",
    "кабачк",
    "мяс",
    "курин",
    "говядин",
    "свинин",
    "рыб",
    "лук",
    "чеснок",
    "шпрот",
    "сардин",
)

# Ключ — продукт, который заменяем. Значение — допустимые замены по вкусу и текстуре.
EXPERT_RULES: dict[str, list[str]] = {
    # Жидкости и молочные продукты
    "молоко": ["кефир", "вода", "сливки", "сметана", "йогурт"],
    "кефир": ["молоко", "йогурт", "сметана", "вода"],
    "сметана": ["йогурт", "кефир", "майонез", "сливки", "молоко"],
    "йогурт": ["кефир", "сметана", "молоко"],
    "сливки": ["молоко", "сметана", "кокосовое молоко"],
    "вода": ["молоко", "бульон", "кефир"],
    "майонез": ["сметана", "йогурт", "горчица", "масло оливковое"],
    # Яйца и связующие
    "яйцо": ["яйцо перепелиное", "семена льна", "семена чиа", "тофу", "банан", "авокадо"],
    "яичный белок": ["яйцо перепелиное", "аквафаба", "семена льна"],
    "яичный желток": ["яйцо перепелиное", "сметана", "масло сливочное"],
    # Жиры
    "масло сливочное": [
        "масло растительное",
        "подсолнечное масло",
        "маргарин",
        "масло кокосовое",
        "масло топленое",
    ],
    "масло растительное": ["масло оливковое", "масло сливочное", "масло кокосовое"],
    "масло оливковое": ["масло растительное", "масло кокосовое"],
    "маргарин": ["масло сливочное", "масло растительное"],
    # Мука, крупы, крахмал
    "мука пшеничная": ["мука овсяная", "мука рисовая", "мука кукурузная", "крахмал"],
    "мука": ["мука овсяная", "мука рисовая", "мука кукурузная", "крахмал", "манка"],
    "крахмал": ["мука пшеничная", "мука кукурузная", "мука рисовая", "желатин"],
    "манка": ["мука пшеничная", "мука овсяная"],
    "рис": ["гречка", "булгур", "крупа перловая", "макароны"],
    "гречка": ["рис", "крупа перловая", "булгур"],
    "макароны": ["рис", "гречка", "спагетти", "лапша"],
    "овсяные хлопья": ["мука овсяная", "отруби пшеничные"],
    # Сахар и сладости
    "сахар": ["мед", "сироп топинамбура", "фруктоза", "сахар коричневый", "стевия"],
    "мед": ["сахар", "сироп топинамбура", "фруктоза"],
    "шоколад": ["какао-порошок", "мед", "изюм"],
    # Мясо, рыба, белок
    "куриная грудка": ["индейка филе", "бедро куриное", "фарш куриный", "тофу", "рыба"],
    "фарш говяжий": ["фарш куриный", "фарш свиной", "индейка филе", "чечевица", "грибы"],
    "мясо": ["грибы", "соевый текстурат", "баклажан", "тофу", "фасоль красная"],
    "говядина": ["свинина", "баранина", "индейка филе", "куриная грудка"],
    "свинина": ["говядина", "баранина", "куриная грудка", "индейка филе"],
    "рыба": ["куриная грудка", "тофу", "креветки", "кальмар"],
    "креветки": ["кальмар", "рыба", "мидии", "куриная грудка"],
    # Овощи
    "картофель": ["батат", "тыква", "кабачок", "морковь", "макароны"],
    "лук репчатый": ["лук зеленый", "лук порей", "чеснок", "шампиньоны"],
    "морковь": ["тыква", "кабачок", "свекла", "болгарский перец"],
    "помидор": ["томатная паста", "болгарский перец", "кабачок"],
    "капуста белокочанная": ["капуста пекинская", "кабачок", "брокколи"],
    "брокколи": ["капуста цветная", "капуста белокочанная", "стручковая фасоль"],
    "шампиньоны": ["вешенки", "лук репчатый", "кабачок"],
    "чеснок": ["лук репчатый", "имбирь", "лук зеленый"],
    "зелень": ["петрушка", "укроп", "шпинат", "руккола"],
    "кинза": ["петрушка", "укроп", "базилик"],
    "петрушка": ["укроп", "кинза", "базилик"],
    "укроп": ["петрушка", "кинза", "зелень"],
    "базилик": ["петрушка", "кинза", "орегано"],
    # Фрукты и ягоды
    "яблоко": ["груша", "банан", "слива"],
    "банан": ["яблоко", "груша", "тыква", "мед"],
    "лимон": ["лайм", "уксус яблочный", "апельсин"],
    "апельсин": ["мандарин", "лимон", "грейпфрут"],
    "клубника": ["малина", "смородина черная", "вишня", "голубика"],
    # Специи и соусы
    "соль": ["соевый соус", "морская соль"],
    "уксус": ["лимон", "уксус яблочный", "уксус бальзамический"],
    "соевый соус": ["соль", "томатная паста", "бульон"],
    "томатная паста": ["кетчуп", "помидор"],
    "кетчуп": ["томатная паста", "соевый соус"],
}


def _normalize(text: str) -> str:
    return text.lower().replace("ё", "е")


def _stem(word: str) -> str:
    """Грубая основа слова: отбрасываем типичное окончание."""
    for ending in _ENDINGS:
        if word.endswith(ending) and len(word) - len(ending) >= 3:
            return word[: -len(ending)]
    return word


def _stems(text: str) -> set[str]:
    result: set[str] = set()
    for word in _WORD_RE.findall(_normalize(text)):
        if len(word) < 3 or word in _STOPWORDS:
            continue
        result.add(_stem(word))
    return result


def _same_root(left: str, right: str) -> bool:
    """Совпадают ли основы: «яйц» и «яйц», «семен» и «семен».

    Короткие основы сравниваем только на равенство, иначе «мак» совпал бы
    с «макаронами», а «масл» — с «маслинами».
    """
    if not left or not right:
        return False
    if left == right:
        return True
    if min(len(left), len(right)) < 4:
        return False
    return left.startswith(right) or right.startswith(left)


def _all_stems_match(rule_stems: set[str], name_stems: set[str]) -> bool:
    if not rule_stems:
        return False
    return all(any(_same_root(r, n) for n in name_stems) for r in rule_stems)


def _score_name(name_stems: set[str], query_stems: set[str]) -> int:
    return sum(1 for n in name_stems if any(_same_root(n, q) for q in query_stems))


def _detect_target(query_stems: set[str], catalog: list[str]) -> tuple[str | None, bool]:
    """Ищет продукт и признак полного совпадения.

    Полное совпадение — когда все слова названия есть в вопросе
    («сливочное масло» для «что вместо сливочного масла»).
    Если совпало лишь часть слов, название может оказаться частным случаем
    («Мука ржаная» на вопрос про муку), поэтому такие варианты считаем
    запасными.
    """
    best_full: str | None = None
    best_partial: tuple[tuple[int, int], str] | None = None

    for name in catalog:
        if not name:
            continue
        name_stems = _stems(name)
        if not name_stems:
            continue
        score = _score_name(name_stems, query_stems)
        if score == 0:
            continue

        # Полное совпадение требует точного равенства основ: иначе «Маслины»
        # (основа «маслин») считались бы полным совпадением с «маслом».
        exact = sum(1 for stem in name_stems if stem in query_stems)

        if exact == len(name_stems):
            # Полное совпадение: берём самое короткое (общее) название
            if best_full is None or len(name) < len(best_full):
                best_full = name
        else:
            key = (score, -len(name))
            if best_partial is None or key > best_partial[0]:
                best_partial = (key, name)

    if best_full is not None:
        return best_full, True
    if best_partial is not None:
        return best_partial[1], False
    return None, False


def detect_target(query: str, catalog: Iterable[str]) -> str | None:
    """Находит продукт, о котором спрашивает пользователь.

    Сравниваем основы слов, поэтому «яйца» находит «Яйцо куриное».
    """
    name, _ = _detect_target(_stems(query), [n for n in catalog if n])
    return name


def _rules_for(target: str) -> list[str]:
    target_stems = _stems(target)
    substitutes: list[str] = []
    for key, values in EXPERT_RULES.items():
        if _all_stems_match(_stems(key), target_stems):
            substitutes.extend(values)
    return substitutes


def _find_names_by_rule(rule: str, catalog: list[str], exclude: str | None) -> list[str]:
    """Названия из справочника, подходящие под правило замены.

    Возвращаем по одному варианту на правило — самое короткое название:
    иначе «Макароны» и «Макароны твердых сортов» дублировали друг друга.
    """
    rule_stems = _stems(rule)
    if not rule_stems:
        return []

    matches: list[str] = []
    for name in catalog:
        if not name or (exclude and name == exclude):
            continue
        if _all_stems_match(rule_stems, _stems(name)):
            matches.append(name)

    if not matches:
        return []
    return [min(matches, key=len)]


def _is_baking(query_stems: set[str]) -> bool:
    return any(_same_root(stem, keyword) for stem in query_stems for keyword in _BAKING_KEYWORDS)


def _is_forbidden_in_baking(name: str) -> bool:
    """Проверка запрета без ложных срабатываний.

    Сравниваем только в одну сторону: основа названия должна начинаться с
    запрещённой основы. Иначе «масл» из «Масло кокосовое» совпало бы с
    «маслинами» и масло выпало бы из подсказок.
    """
    name_stems = _stems(name)
    return any(
        stem == bad or stem.startswith(bad)
        for stem in name_stems
        for bad in _BAKING_FORBIDDEN
    )


def get_smart_replacements(
    query: str,
    catalog: Iterable[str],
) -> tuple[str | None, list[str]]:
    """Возвращает (что заменяем, список замен из справочника)."""
    catalog_list = [name for name in catalog if name]
    query_stems = _stems(query)

    target, is_full_match = _detect_target(query_stems, catalog_list)

    # Частный случай вместо общего продукта («Мука ржаная» на вопрос про муку)
    # или продукта нет в справочнике — ищем подходящее правило напрямую.
    if target is None or not is_full_match:
        for key in EXPERT_RULES:
            if _all_stems_match(_stems(key), query_stems):
                target = key.capitalize()
                break

    if target is None:
        return None, []

    substitutes = _rules_for(target)
    if not substitutes:
        return target, []

    is_baking = _is_baking(query_stems)

    found: list[str] = []
    # Одинаковые по смыслу варианты («Кефир» и «Кефир 1%») схлопываем
    seen: set[frozenset[str]] = set()

    for rule in substitutes:
        for name in _find_names_by_rule(rule, catalog_list, exclude=target):
            if name in found:
                continue
            if is_baking and _is_forbidden_in_baking(name):
                continue

            signature = frozenset(_stems(name))
            if signature in seen:
                continue
            seen.add(signature)
            found.append(name)

    return target, found[:6]
