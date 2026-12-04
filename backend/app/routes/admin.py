# -*- coding: utf-8 -*-
from flask import Blueprint, current_app, jsonify

from ..auth import require_admin
from ..db import get_db

bp = Blueprint("admin", __name__)


@bp.get("/api/users")
@require_admin
def list_users():
    rows = get_db().execute(
        "SELECT id, name, email, is_admin, created_at FROM users ORDER BY id"
    ).fetchall()
    return jsonify({"ok": True, "users": [dict(r) for r in rows]})


@bp.get("/api/users/<int:user_id>")
@require_admin
def get_user(user_id):
    row = get_db().execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not row:
        return jsonify({"ok": False, "error": "Пользователь не найден"}), 404
    from ..auth import user_to_dict

    return jsonify({"ok": True, "user": user_to_dict(row)})


@bp.get("/api/db-status")
@require_admin
def db_status():
    db = get_db()
    users_count = db.execute("SELECT COUNT(*) AS c FROM users").fetchone()["c"]
    orders_count = db.execute("SELECT COUNT(*) AS c FROM orders").fetchone()["c"]
    tables = db.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    ).fetchall()
    return jsonify(
        {
            "ok": True,
            "db": "SQLite",
            "path": current_app.config["DATABASE"],
            "tables": [t["name"] for t in tables],
            "users": users_count,
            "orders": orders_count,
        }
    )
