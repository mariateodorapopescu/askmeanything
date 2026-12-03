"""Pachetul aplicației Flask.

create_app() este o „fabrică de aplicații”: construiește și returnează
aplicația. Așa o putem crea de mai multe ori, de exemplu o dată pentru
server și o dată pentru teste (cu o bază de date falsă).
"""
from flask import Flask

from .config import Config
from .db import init_db
from .errors import init_error_handlers
from .extensions import cache, jwt, limiter
from .security import init_security_headers


def create_app(config_class=Config, mongo_client=None):
    app = Flask(__name__)
    app.config.from_object(config_class)

    if not app.config["JWT_SECRET_KEY"] or len(app.config["JWT_SECRET_KEY"]) < 32:
        raise RuntimeError("Setează JWT_SECRET în .env (cel puțin 32 de caractere aleatoare).")

    # În producție, cererile vin prin Nginx. ProxyFix citește adresa reală a vizitatorului
    # din antetul X-Forwarded-For (altfel toți ar părea că vin de la Nginx, iar limita de
    # cereri l-ar bloca pe toată lumea deodată).
    if app.config["TRUST_PROXY"]:
        from werkzeug.middleware.proxy_fix import ProxyFix

        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

    jwt.init_app(app)
    from .auth_utils import init_session_checks

    init_session_checks(jwt)
    limiter.init_app(app)
    cache.init_app(app)
    init_db(app, mongo_client)
    init_error_handlers(app)
    init_security_headers(app)

    # Fiecare grup de rute stă într-un „blueprint” separat (un fișier în routes/).
    from .routes.auth import bp as auth_bp
    from .routes.analytics import bp as analytics_bp
    from .routes.api_keys import bp as api_keys_bp
    from .routes.contact import bp as contact_bp
    from .routes.content import bp as content_bp
    from .routes.health import bp as health_bp
    from .routes.newsletter import bp as newsletter_bp
    from .routes.posts import bp as posts_bp
    from .routes.uploads import bp as uploads_bp

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(posts_bp, url_prefix="/api")
    app.register_blueprint(newsletter_bp, url_prefix="/api")
    app.register_blueprint(analytics_bp, url_prefix="/api")
    app.register_blueprint(api_keys_bp, url_prefix="/api")
    app.register_blueprint(content_bp, url_prefix="/api")
    app.register_blueprint(contact_bp, url_prefix="/api")
    app.register_blueprint(uploads_bp)  # are /api/admin/uploads și /uploads/...

    return app
