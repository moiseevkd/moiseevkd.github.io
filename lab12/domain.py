def positive_integer(value, field="quantity"):
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field} должен быть целым числом больше нуля")
    if parsed < 1 or str(parsed) != str(value).strip():
        raise ValueError(f"{field} должен быть целым числом больше нуля")
    return parsed


def validate_product_payload(data):
    if not isinstance(data, dict):
        raise ValueError("Ожидается JSON-объект")
    name = str(data.get("name", "")).strip()
    if not name:
        raise ValueError("Название товара обязательно")
    import math
    try:
        price = float(data.get("price"))
        stock_raw = data.get("stock", 0)
        category_raw = data.get("categoryId")
        stock = int(stock_raw)
        category_id = int(category_raw)
    except (TypeError, ValueError):
        raise ValueError("Цена, остаток и categoryId должны иметь числовой формат")
    if not math.isfinite(price) or price < 0:
        raise ValueError("Цена должна быть конечным числом не меньше нуля")
    if stock < 0 or str(stock) != str(stock_raw).strip():
        raise ValueError("Остаток должен быть целым неотрицательным числом")
    if category_id < 1 or str(category_id) != str(category_raw).strip():
        raise ValueError("Укажите корректный целочисленный идентификатор категории")
    return {"name": name, "description": str(data.get("description", "")), "price": price,
            "stock": stock, "categoryId": category_id, "imageUrl": str(data.get("imageUrl", ""))}


def calculate_total(items):
    return round(sum(float(item["price"]) * positive_integer(item["quantity"]) for item in items), 2)
