"""Pachetul aplicației Flask.

create_app() este o „fabrică de aplicații”: construiește și returnează
aplicația. Așa o putem crea de mai multe ori, de exemplu o dată pentru
server și o dată pentru teste.
"""
from flask import Flask

from .config import Config


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Fiecare grup de rute stă într-un „blueprint” separat (un fișier în routes/).
    from .routes.health import bp as health_bp

    app.register_blueprint(health_bp, url_prefix="/api")

    return app
