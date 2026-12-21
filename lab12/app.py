import os
from decimal import Decimal
from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv
import psycopg
from psycopg.rows import dict_row
from domain import positive_integer, validate_product_payload

load_dotenv()
app = Flask(__name__)
CORS(app)
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/polka_store")


def db():
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def clean(value):
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, dict):
        return {key: clean(item) for key, item in value.items()}
    if isinstance(value, list):
        return [clean(item) for item in value]
    return value


def fail(message, status=400):
    return jsonify({"error": message}), status


def ensure_cart(conn, user_id):
    user = conn.execute("SELECT id FROM users WHERE id=%s", (user_id,)).fetchone()
    if not user:
        raise LookupError("Пользователь не найден")
    row = conn.execute("INSERT INTO carts(user_id) VALUES(%s) ON CONFLICT(user_id) DO UPDATE SET user_id=EXCLUDED.user_id RETURNING id", (user_id,)).fetchone()
    return row["id"]


def cart_payload(conn, user_id):
    cart_id = ensure_cart(conn, user_id)
    rows = conn.execute("""SELECT p.id AS product_id,p.name,p.price,p.image_url,p.stock,ci.quantity,
        (p.price*ci.quantity)::numeric(12,2) AS line_total
        FROM cart_items ci JOIN products p ON p.id=ci.product_id
        WHERE ci.cart_id=%s ORDER BY ci.id""", (cart_id,)).fetchall()
    total = sum(float(row["line_total"]) for row in rows)
    return clean({"userId": user_id, "items": rows, "total": round(total, 2), "units": sum(row["quantity"] for row in rows)})


@app.get("/api/health")
def health():
    with db() as conn:
        conn.execute("SELECT 1")
    return jsonify({"status": "ok", "database": "connected"})


@app.get("/api/categories")
def categories():
    with db() as conn:
        rows = conn.execute("SELECT id,name FROM categories ORDER BY name").fetchall()
    return jsonify(rows)


@app.get("/api/products")
def products():
    search = request.args.get("search", "").strip()
    category = request.args.get("category", "").strip()
    with db() as conn:
        rows = conn.execute("""SELECT p.id,p.name,p.description,p.price,p.image_url,p.stock,
            c.id AS category_id,c.name AS category FROM products p JOIN categories c ON c.id=p.category_id
            WHERE (%s='' OR p.name ILIKE '%%'||%s||'%%' OR p.description ILIKE '%%'||%s||'%%')
            AND (%s='' OR c.name=%s) ORDER BY p.id""", (search, search, search, category, category)).fetchall()
    return jsonify(clean(rows))


@app.get("/api/products/<int:product_id>")
def product_detail(product_id):
    with db() as conn:
        row = conn.execute("SELECT p.*,c.name AS category FROM products p JOIN categories c ON c.id=p.category_id WHERE p.id=%s", (product_id,)).fetchone()
    if not row:
        return fail("Товар не найден", 404)
    return jsonify(clean(row))


def save_product(product_id=None):
    try:
        data = validate_product_payload(request.get_json(silent=True))
    except ValueError as error:
        return fail(str(error))
    with db() as conn:
        if product_id is None:
            row = conn.execute("""INSERT INTO products(name,description,price,image_url,stock,category_id)
                VALUES(%s,%s,%s,%s,%s,%s) RETURNING *""", (data["name"], data["description"], data["price"], data["imageUrl"], data["stock"], data["categoryId"])).fetchone()
        else:
            row = conn.execute("""UPDATE products SET name=%s,description=%s,price=%s,image_url=%s,stock=%s,
                category_id=%s,updated_at=NOW() WHERE id=%s RETURNING *""", (data["name"], data["description"], data["price"], data["imageUrl"], data["stock"], data["categoryId"], product_id)).fetchone()
    if not row:
        return fail("Товар не найден", 404)
    return jsonify(clean(row)), 201 if product_id is None else 200


@app.post("/api/products")
def create_product():
    return save_product()


@app.put("/api/products/<int:product_id>")
def update_product(product_id):
    return save_product(product_id)


@app.delete("/api/products/<int:product_id>")
def delete_product(product_id):
    with db() as conn:
        row = conn.execute("DELETE FROM products WHERE id=%s RETURNING id", (product_id,)).fetchone()
    if not row:
        return fail("Товар не найден", 404)
    return jsonify({"deleted": True, "id": product_id})


@app.get("/api/cart/<int:user_id>")
def get_cart(user_id):
    try:
        with db() as conn:
            result = cart_payload(conn, user_id)
        return jsonify(result)
    except LookupError as error:
        return fail(str(error), 404)


@app.post("/api/cart/<int:user_id>/items")
def add_cart_item(user_id):
    data = request.get_json(silent=True) or {}
    try:
        product_id = positive_integer(data.get("productId"), "productId")
        quantity = positive_integer(data.get("quantity", 1))
        with db() as conn:
            cart_id = ensure_cart(conn, user_id)
            product = conn.execute("SELECT id,stock FROM products WHERE id=%s", (product_id,)).fetchone()
            if not product:
                return fail("Товар не найден", 404)
            existing = conn.execute("SELECT quantity FROM cart_items WHERE cart_id=%s AND product_id=%s", (cart_id, product_id)).fetchone()
            if (existing["quantity"] if existing else 0) + quantity > product["stock"]:
                return fail("Недостаточно товара на складе", 409)
            conn.execute("""INSERT INTO cart_items(cart_id,product_id,quantity) VALUES(%s,%s,%s)
                ON CONFLICT(cart_id,product_id) DO UPDATE SET quantity=cart_items.quantity+EXCLUDED.quantity""", (cart_id, product_id, quantity))
            result = cart_payload(conn, user_id)
        return jsonify(result), 201
    except (ValueError, LookupError) as error:
        return fail(str(error), 404 if isinstance(error, LookupError) else 400)


@app.patch("/api/cart/<int:user_id>/items/<int:product_id>")
def update_cart_item(user_id, product_id):
    data = request.get_json(silent=True) or {}
    try:
        quantity = positive_integer(data.get("quantity"))
        with db() as conn:
            cart_id = ensure_cart(conn, user_id)
            product = conn.execute("SELECT stock FROM products WHERE id=%s", (product_id,)).fetchone()
            if not product:
                return fail("Товар не найден", 404)
            if quantity > product["stock"]:
                return fail("Недостаточно товара на складе", 409)
            row = conn.execute("UPDATE cart_items SET quantity=%s WHERE cart_id=%s AND product_id=%s RETURNING id", (quantity, cart_id, product_id)).fetchone()
            if not row:
                return fail("Позиция корзины не найдена", 404)
            result = cart_payload(conn, user_id)
        return jsonify(result)
    except (ValueError, LookupError) as error:
        return fail(str(error), 404 if isinstance(error, LookupError) else 400)


@app.delete("/api/cart/<int:user_id>/items/<int:product_id>")
def remove_cart_item(user_id, product_id):
    try:
        with db() as conn:
            cart_id = ensure_cart(conn, user_id)
            row = conn.execute("DELETE FROM cart_items WHERE cart_id=%s AND product_id=%s RETURNING id", (cart_id, product_id)).fetchone()
            if not row:
                return fail("Позиция корзины не найдена", 404)
            result = cart_payload(conn, user_id)
        return jsonify(result)
    except LookupError as error:
        return fail(str(error), 404)


@app.delete("/api/cart/<int:user_id>")
def clear_cart(user_id):
    try:
        with db() as conn:
            cart_id = ensure_cart(conn, user_id)
            conn.execute("DELETE FROM cart_items WHERE cart_id=%s", (cart_id,))
            result = cart_payload(conn, user_id)
        return jsonify(result)
    except LookupError as error:
        return fail(str(error), 404)


@app.post("/api/orders/<int:user_id>")
def create_order(user_id):
    try:
        with db() as conn:
            with conn.transaction():
                cart_id = ensure_cart(conn, user_id)
                items = conn.execute("""SELECT p.id,p.name,p.price,p.stock,ci.quantity FROM cart_items ci
                    JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=%s FOR UPDATE OF p""", (cart_id,)).fetchall()
                if not items:
                    return fail("Корзина пуста", 400)
                for item in items:
                    if item["quantity"] > item["stock"]:
                        return fail(f"Недостаточно товара «{item['name']}» на складе", 409)
                total = sum(float(item["price"]) * item["quantity"] for item in items)
                order = conn.execute("INSERT INTO orders(user_id,status,total) VALUES(%s,'created',%s) RETURNING *", (user_id, round(total, 2))).fetchone()
                for item in items:
                    conn.execute("INSERT INTO order_items(order_id,product_id,product_name,unit_price,quantity) VALUES(%s,%s,%s,%s,%s)", (order["id"], item["id"], item["name"], item["price"], item["quantity"]))
                    conn.execute("UPDATE products SET stock=stock-%s,updated_at=NOW() WHERE id=%s", (item["quantity"], item["id"]))
                conn.execute("DELETE FROM cart_items WHERE cart_id=%s", (cart_id,))
        return jsonify(clean({"order": order, "items": items, "total": round(total, 2)})), 201
    except LookupError as error:
        return fail(str(error), 404)


@app.get("/api/orders/<int:user_id>")
def order_history(user_id):
    with db() as conn:
        rows = conn.execute("SELECT id,status,total,created_at FROM orders WHERE user_id=%s ORDER BY created_at DESC", (user_id,)).fetchall()
    return jsonify(clean(rows))


@app.get("/api/orders/<int:user_id>/<int:order_id>")
def order_detail(user_id, order_id):
    with db() as conn:
        order = conn.execute("SELECT * FROM orders WHERE id=%s AND user_id=%s", (order_id, user_id)).fetchone()
        if not order:
            return fail("Заказ не найден", 404)
        items = conn.execute("SELECT product_name,unit_price,quantity,(unit_price*quantity)::numeric(12,2) AS line_total FROM order_items WHERE order_id=%s", (order_id,)).fetchall()
    return jsonify(clean({"order": order, "items": items}))


@app.errorhandler(404)
def not_found(_error):
    return fail("Маршрут не найден", 404)


@app.errorhandler(psycopg.IntegrityError)
def integrity_error(_error):
    return fail("Нарушено ограничение базы данных: проверьте ссылки, уникальность и допустимые значения", 400)


@app.errorhandler(Exception)
def server_error(error):
    app.logger.exception("Unhandled API error: %s", error)
    return fail("Внутренняя ошибка сервера", 500)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=os.getenv("FLASK_ENV") == "development")
