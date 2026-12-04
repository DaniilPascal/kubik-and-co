# -*- coding: utf-8 -*-
"""
Точка входа для хостинга (Gunicorn / Render) и локального запуска.
"""
from app import create_app

app = create_app()
application = app

if __name__ == "__main__":
    import os

    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "1") == "1"
    print("Откройте сайт: http://127.0.0.1:%s/" % port)
    app.run(host="0.0.0.0", port=port, debug=debug)
