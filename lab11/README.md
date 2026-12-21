# Практическая работа №11 — Node.js + PostgreSQL

**Вариант 15: мини-магазин с корзиной.**

REST API управляет каталогом, категориями, корзинами и заказами. Реализованы CRUD для товаров, поиск и фильтрация, изменение количества в корзине, очистка, создание заказа с проверкой остатков и серверным расчётом стоимости, история заказов и детали заказа.

## Запуск через Docker

```bash
docker compose up --build
```

API: `http://localhost:3000/api/health` · пользователь для демонстрации: `userId=1`.

Остановить сервисы: `docker compose down`. Сбросить демонстрационную БД и повторно выполнить seed: `docker compose down -v` (удаляет локальный volume БД).

## Локальный запуск без Docker

1. Установить PostgreSQL 16 и создать БД `polka_store`.
2. Выполнить `psql -d polka_store -f sql/schema.sql` и `psql -d polka_store -f sql/seed.sql`.
3. Скопировать `.env.example` в `.env`, установить зависимости `npm install`.
4. Запустить `npm start`.

## Основные endpoints

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | `/api/products` | Каталог, `search`, `category` |
| GET | `/api/products/:id` | Карточка товара |
| POST | `/api/products` | Добавить товар |
| PUT | `/api/products/:id` | Изменить товар |
| DELETE | `/api/products/:id` | Удалить товар |
| GET | `/api/categories` | Категории |
| GET | `/api/cart/:userId` | Получить корзину |
| POST | `/api/cart/:userId/items` | Добавить позицию |
| PATCH | `/api/cart/:userId/items/:productId` | Изменить количество |
| DELETE | `/api/cart/:userId/items/:productId` | Удалить позицию |
| DELETE | `/api/cart/:userId` | Очистить корзину |
| POST | `/api/orders/:userId` | Оформить заказ |
| GET | `/api/orders/:userId` | История заказов |
| GET | `/api/orders/:userId/:orderId` | Детали заказа |

Проверка: `npm test`. HTTP-сценарии для VS Code REST Client — `api-tests.http`. Коллекция Postman — `postman/collection.json`.

Для локального запуска Node без Docker скопируйте `.env.example` в `.env`. `.env` и пароль БД не публикуются; в репозитории находится только `.env.example`.
