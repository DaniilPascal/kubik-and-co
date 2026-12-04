# -*- coding: utf-8 -*-
from .admin import bp as admin_bp
from .auth import bp as auth_bp
from .catalog import bp as catalog_bp
from .orders import bp as orders_bp


def register_blueprints(app):
    app.register_blueprint(auth_bp)
    app.register_blueprint(catalog_bp)
    app.register_blueprint(orders_bp)
    app.register_blueprint(admin_bp)
