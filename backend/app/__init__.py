# -*- coding: utf-8 -*-
"""Создаёт Flask-приложение и подключает маршруты."""

import os

from flask import Flask, abort, send_from_directory
from flask_cors import CORS

from .config import Config
from .db import close_db, init_db
from .routes import register_blueprints

# Пути, которые нельзя отдавать как статику (даже если попали в URL)
BLOCKED_PREFIXES = (
    "backend/",
    "database/",
    "server.py",
    "wsgi.py",
    "requirements.txt",
    "Procfile",
    "runtime.txt",
    ".git/",
    ".env",
)


def create_app(config_class=Config):
    app = Flask(
        __name__,
        static_folder=None,
    )
    app.config.from_object(config_class)
    CORS(app, supports_credentials=True)

    app.teardown_appcontext(close_db)
    register_blueprints(app)

    frontend = app.config["FRONTEND_DIR"]

    @app.route("/")
    def index():
        return send_from_directory(frontend, "index.html")

    @app.route("/<path:path>")
    def frontend_files(path):
        normalized = path.replace("\\", "/")
        lower = normalized.lower()
        if any(lower == p.rstrip("/").lower() or lower.startswith(p.lower()) for p in BLOCKED_PREFIXES):
            abort(404)
        # Прямые запросы к служебным именам
        base = os.path.basename(normalized).lower()
        if base in {"server.py", "wsgi.py", "kubik.db", "schema.sql"}:
            abort(404)
        full = os.path.join(frontend, normalized)
        if not os.path.isfile(full):
            abort(404)
        return send_from_directory(frontend, normalized)

    with app.app_context():
        init_db()

    return app
