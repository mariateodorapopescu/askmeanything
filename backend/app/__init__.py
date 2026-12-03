"""Pachetul aplicației Flask.

create_app() este o „fabrică de aplicații”: construiește și returnează
aplicația. Așa o putem crea de mai multe ori, de exemplu o dată pentru
server și o dată pentru teste (cu o bază de date falsă).
"""
from flask import Flask

from .config import Config
from .db import init_db
from .errors import init_error_handlers
from .extensions import jwt, limiter
from .security import init_security_headers


def create_app(config_class=Config, mongo_client=None):
    app = Flask(__name__)
    app.config.from_object(config_class)

    if not app.config["JWT_SECRET_KEY"] or len(app.config["JWT_SECRET_KEY"]) < 32:
        raise RuntimeError("Setează JWT_SECRET în .env (cel puțin 32 de caractere aleatoare).")

    jwt.init_app(app)
    limiter.init_app(app)
    init_db(app, mongo_client)
    init_error_handlers(app)
    init_security_headers(app)

    # Fiecare grup de rute stă într-un „blueprint” separat (un fișier în routes/).
    from .routes.auth import bp as auth_bp
    from .routes.health import bp as health_bp
    from .routes.posts import bp as posts_bp
    from .routes.uploads import bp as uploads_bp

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(posts_bp, url_prefix="/api")
    app.register_blueprint(uploads_bp)  # are /api/admin/uploads și /uploads/...

    return app
