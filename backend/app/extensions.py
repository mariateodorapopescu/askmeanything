"""Extensiile Flask, create o singură dată și legate de aplicație în create_app()."""
from flask_jwt_extended import JWTManager
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

jwt = JWTManager()

# Limitează câte cereri poate face o adresă IP. Regula implicită e largă;
# rutele sensibile (login) au limite mult mai mici.
limiter = Limiter(key_func=get_remote_address, default_limits=["300 per minute"])
