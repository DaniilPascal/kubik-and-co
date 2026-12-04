# -*- coding: utf-8 -*-
"""Подключение к SQLite и создание таблиц."""

import os
import sqlite3

from flask import current_app, g

from .auth import hash_password


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(current_app.config["DATABASE"])
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


def close_db(_exc=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    db_path = current_app.config["DATABASE"]
    schema_path = current_app.config["SCHEMA_PATH"]
    os.makedirs(os.path.dirname(db_path), exist_ok=True)

    with open(schema_path, "r", encoding="utf-8") as f:
        schema = f.read()

    conn = sqlite3.connect(db_path)
    try:
        conn.executescript(schema)
        cols = [r[1] for r in conn.execute("PRAGMA table_info(users)").fetchall()]
        if "is_admin" not in cols:
            conn.execute(
                "ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0"
            )

        admin_email = "admin@kubik.ru"
        admin_pass = hash_password("123456")
        existing = conn.execute(
            "SELECT id FROM users WHERE email = ? OR name = ?",
            (admin_email, "Admin"),
        ).fetchone()
        if existing:
            conn.execute(
                "UPDATE users SET name = ?, password = ?, is_admin = 1 WHERE id = ?",
                ("Admin", admin_pass, existing[0]),
            )
        else:
            conn.execute(
                "INSERT INTO users (name, email, password, is_admin) VALUES (?, ?, ?, 1)",
                ("Admin", admin_email, admin_pass),
            )
        conn.commit()
    finally:
        conn.close()
