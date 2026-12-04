# -*- coding: utf-8 -*-
"""Сессия и проверка прав администратора."""

import hashlib
from functools import wraps

from flask import jsonify, session


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def user_to_dict(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "is_admin": int(row["is_admin"]) if "is_admin" in row.keys() else 0,
        "created_at": row["created_at"],
    }


def login_user(row):
    session.clear()
    session["user_id"] = row["id"]
    session["is_admin"] = int(row["is_admin"] or 0) == 1
    session["name"] = row["name"]
    session["email"] = row["email"]
    session.permanent = True


def logout_user():
    session.clear()


def current_user_id():
    return session.get("user_id")


def is_admin_session():
    return bool(session.get("is_admin"))


def require_login(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not current_user_id():
            return jsonify({"ok": False, "error": "Нужна авторизация"}), 401
        return view(*args, **kwargs)

    return wrapped


def require_admin(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not current_user_id():
            return jsonify({"ok": False, "error": "Нужна авторизация"}), 401
        if not is_admin_session():
            return jsonify({"ok": False, "error": "Только для администратора"}), 403
        return view(*args, **kwargs)

    return wrapped
