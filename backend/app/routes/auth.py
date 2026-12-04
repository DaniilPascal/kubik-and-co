# -*- coding: utf-8 -*-
import sqlite3

from flask import Blueprint, jsonify, request

from ..auth import (
    current_user_id,
    hash_password,
    is_admin_session,
    login_user,
    logout_user,
    user_to_dict,
)
from ..db import get_db

bp = Blueprint("auth", __name__)


@bp.post("/api/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if len(name) < 2:
        return jsonify({"ok": False, "error": "Укажите имя (минимум 2 символа)"}), 400
    if "@" not in email or "." not in email:
        return jsonify({"ok": False, "error": "Введите корректный email"}), 400
    if len(password) < 4:
        return jsonify({"ok": False, "error": "Пароль короче 4 символов"}), 400

    db = get_db()
    try:
        cur = db.execute(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            (name, email, hash_password(password)),
        )
        db.commit()
        row = db.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,)).fetchone()
        login_user(row)
        return jsonify({"ok": True, "user": user_to_dict(row)}), 201
    except sqlite3.IntegrityError:
        return jsonify({"ok": False, "error": "Такой email уже зарегистрирован"}), 409


@bp.post("/api/login")
def login():
    data = request.get_json(silent=True) or {}
    login_value = (data.get("email") or "").strip()
    password = data.get("password") or ""

    if not login_value or not password:
        return jsonify({"ok": False, "error": "Заполните email и пароль"}), 400

    login_l = login_value.lower()
    row = get_db().execute(
        """
        SELECT * FROM users
        WHERE (lower(email) = ? OR lower(name) = ?) AND password = ?
        """,
        (login_l, login_l, hash_password(password)),
    ).fetchone()

    if not row:
        return jsonify({"ok": False, "error": "Неверный email или пароль"}), 401

    login_user(row)
    return jsonify({"ok": True, "user": user_to_dict(row)})


@bp.post("/api/logout")
def logout():
    logout_user()
    return jsonify({"ok": True})


@bp.get("/api/me")
def me():
    user_id = current_user_id()
    if not user_id:
        return jsonify({"ok": False, "user": None}), 401
    row = get_db().execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not row:
        logout_user()
        return jsonify({"ok": False, "user": None}), 401
    return jsonify(
        {
            "ok": True,
            "user": user_to_dict(row),
            "is_admin": is_admin_session(),
        }
    )
