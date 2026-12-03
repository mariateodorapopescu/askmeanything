"""Autentificarea: login, sesiune, logout, cont nou, resetare parolă.

  POST /api/auth/register   {email, password, name}  → email de confirmare
  POST /api/auth/verify     {token}                  → contul e confirmat
  POST /api/auth/forgot     {email}                  → email cu link de resetare (valabil 1 oră)
  POST /api/auth/reset      {token, password}        → parolă nouă; sesiunile vechi se închid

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

from .. import account
from ..db import get_db
from ..extensions import limiter
from ..schemas import EmailIn, LoginIn, NewPasswordIn, RegisterIn, TokenIn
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
    if user.get("verified") is False:
        return jsonify(eroare="Confirmă-ți întâi contul, din emailul primit la înregistrare."), 403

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


# ── Cont nou și resetarea parolei ──
# Răspunsurile sunt aceleași indiferent dacă adresa are sau nu cont, ca nimeni să nu
# poată afla din site cine e înscris.

@bp.post("/register")
@limiter.limit("3 per minute; 10 per hour")
def register():
    data = RegisterIn.model_validate(json_body())
    account.register(data.email, data.password, data.name)
    return jsonify(message="Ți-am trimis un email. Apasă linkul din el ca să-ți confirmi contul."), 202


@bp.post("/verify")
@limiter.limit("10 per minute")
def verify():
    data = TokenIn.model_validate(json_body())
    if not account.verify(data.token):
        return jsonify(eroare="Linkul nu mai este valabil. Încearcă să intri în cont sau creează-l din nou."), 400
    return jsonify(message="Contul e confirmat. Acum poți intra în cont.")


@bp.post("/forgot")
@limiter.limit("3 per minute; 10 per hour")
def forgot():
    data = EmailIn.model_validate(json_body())
    account.request_reset(data.email)
    return jsonify(message="Dacă adresa are un cont, primești un email cu un link de resetare, valabil o oră."), 202


@bp.post("/reset")
@limiter.limit("5 per minute")
def reset():
    data = NewPasswordIn.model_validate(json_body())
    if not account.reset_password(data.token, data.password):
        return jsonify(eroare="Linkul a expirat sau a fost deja folosit. Cere unul nou."), 400
    response = jsonify(message="Parola e schimbată. Intră în cont cu parola nouă.")
    unset_jwt_cookies(response)
    return response
