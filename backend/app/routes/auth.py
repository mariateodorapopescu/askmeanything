"""Autentificarea: login, reîmprospătarea sesiunii, logout.

Parolele nu se păstrează niciodată în clar: în baza de date stă doar un „hash”
(o amprentă) făcut cu scrypt, din care parola nu se poate recupera.
"""
from flask import Blueprint, jsonify
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    get_jwt_identity,
    jwt_required,
    set_access_cookies,
    set_refresh_cookies,
    unset_jwt_cookies,
)
from werkzeug.security import check_password_hash

from ..db import get_db
from ..extensions import limiter
from ..schemas import LoginIn
from ..security import json_body

bp = Blueprint("auth", __name__)

# Un hash fals, folosit când emailul nu există: verificarea durează la fel de mult,
# deci un atacator nu poate afla din timpul de răspuns ce emailuri există.
_DUMMY_HASH = "scrypt:32768:8:1$abcdefghijklmnop$" + "0" * 128


@bp.post("/login")
@limiter.limit("5 per minute; 20 per hour")  # oprește încercările repetate de ghicit parola
def login():
    data = LoginIn.model_validate(json_body())
    user = get_db().users.find_one({"email": data.email.lower()})
    password_ok = check_password_hash(user["password_hash"] if user else _DUMMY_HASH, data.password)
    if not user or not password_ok:
        return jsonify(eroare="Email sau parolă greșită."), 401  # același mesaj în ambele cazuri

    identity = str(user["_id"])
    claims = {"role": user.get("role", "reader")}
    response = jsonify(email=user["email"], role=claims["role"])
    set_access_cookies(response, create_access_token(identity, additional_claims=claims))
    set_refresh_cookies(response, create_refresh_token(identity, additional_claims=claims))
    return response


@bp.post("/refresh")
@jwt_required(refresh=True)
def refresh():
    """Dă un token de acces nou (cel vechi expiră după 15 minute)."""
    from flask_jwt_extended import get_jwt

    response = jsonify(ok=True)
    set_access_cookies(response, create_access_token(get_jwt_identity(), additional_claims={"role": get_jwt()["role"]}))
    return response


@bp.post("/logout")
def logout():
    response = jsonify(ok=True)
    unset_jwt_cookies(response)
    return response


@bp.get("/me")
@jwt_required()
def me():
    from flask_jwt_extended import get_jwt

    return jsonify(id=get_jwt_identity(), role=get_jwt()["role"])
