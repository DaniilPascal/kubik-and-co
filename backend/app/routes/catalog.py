# -*- coding: utf-8 -*-
from flask import Blueprint, jsonify, request

from ..games_data import GAMES, get_game

bp = Blueprint("catalog", __name__)


@bp.get("/api/games")
def list_games():
    genre = (request.args.get("genre") or "").strip()
    games = GAMES
    if genre:
        games = [g for g in GAMES if g["genre"].lower() == genre.lower()]
    return jsonify({"ok": True, "games": games})


@bp.get("/api/games/<game_id>")
def game_detail(game_id):
    game = get_game(game_id)
    if not game:
        return jsonify({"ok": False, "error": "Игра не найдена"}), 404
    return jsonify({"ok": True, "game": game})
