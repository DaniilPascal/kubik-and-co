# -*- coding: utf-8 -*-
from flask import Blueprint, jsonify, request

from ..auth import current_user_id, require_login
from ..db import get_db
from ..games_data import get_game

bp = Blueprint("orders", __name__)


@bp.post("/api/orders")
@require_login
def create_order():
    data = request.get_json(silent=True) or {}
    user_id = current_user_id()
    game_id = (data.get("game_id") or "").strip()
    customer = (data.get("customer") or "").strip()
    phone = (data.get("phone") or "").strip()
    delivery = (data.get("delivery") or "").strip()

    try:
        qty = int(data.get("qty") or 0)
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "Некорректное количество"}), 400

    if len(customer) < 2:
        return jsonify({"ok": False, "error": "Укажите имя получателя"}), 400
    if len(phone) < 10:
        return jsonify({"ok": False, "error": "Введите корректный телефон"}), 400
    if qty < 1 or qty > 10:
        return jsonify({"ok": False, "error": "Количество должно быть от 1 до 10"}), 400

    game = get_game(game_id)
    if not game:
        return jsonify({"ok": False, "error": "Игра не найдена"}), 404

    # total из клиента игнорируется; цена только из каталога на сервере
    product = game["title"]
    total = int(game["price"]) * qty

    db = get_db()
    cur = db.execute(
        """
        INSERT INTO orders (user_id, product, qty, total, customer, phone, delivery)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (user_id, product, qty, total, customer, phone, delivery),
    )
    db.commit()
    row = db.execute("SELECT * FROM orders WHERE id = ?", (cur.lastrowid,)).fetchone()
    return jsonify({"ok": True, "order": dict(row)}), 201


@bp.get("/api/orders")
@require_login
def list_orders():
    from ..auth import is_admin_session

    # Список заказов для БД — только администратор (401 без админ-сессии)
    if not is_admin_session():
        return jsonify({"ok": False, "error": "Нужна сессия администратора"}), 401

    db = get_db()
    rows = db.execute(
        """
        SELECT o.*, u.email AS user_email, u.name AS user_name
        FROM orders o
        JOIN users u ON u.id = o.user_id
        ORDER BY o.id DESC
        """
    ).fetchall()
    return jsonify({"ok": True, "orders": [dict(r) for r in rows]})
