# -*- coding: utf-8 -*-
import os

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
FRONTEND_DIR = os.path.join(ROOT_DIR, "frontend")
DATABASE_DIR = os.path.join(BACKEND_DIR, "database")
DB_PATH = os.path.join(DATABASE_DIR, "kubik.db")
SCHEMA_PATH = os.path.join(DATABASE_DIR, "schema.sql")


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "kubik-and-co-variant-28")
    DATABASE = DB_PATH
    FRONTEND_DIR = FRONTEND_DIR
    SCHEMA_PATH = SCHEMA_PATH
