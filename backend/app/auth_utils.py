"""Cine are voie la rutele de administrare.

Două feluri de a dovedi că ești administratoarea:
  1. din browser: sesiunea din cookie (JWT) + antetul CSRF;
  2. din programe (curl, Postman, scripturi): o cheie API în antetul
     „Authorization: Bearer ama_...”. Cheia are drept fie doar de citire (GET),
     fie și de scriere. Fără cookie-uri, deci fără risc de CSRF.
"""
import hashlib
from datetime import datetime, timezone
from functools import wraps

from flask import abort, g, request
from flask_jwt_extended import get_jwt, verify_jwt_in_request

API_KEY_PREFIX = "ama_"
READ_METHODS = {"GET", "HEAD", "OPTIONS"}


def hash_key(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


def _check_api_key(key: str) -> None:
    from .db import get_db

    db = get_db()
    doc = db.api_keys.find_one({"hash": hash_key(key), "revoked_at": None})
    if not doc:
        abort(401, description="Cheie API greșită sau revocată.")
    owner = db.users.find_one({"_id": doc["user_id"]}, {"role": 1})
    if not owner or owner.get("role") != "admin":
        abort(403, description="Cheia nu mai aparține unui administrator.")
    if doc["scope"] == "read" and request.method not in READ_METHODS:
        abort(403, description="Cheia are doar drept de citire.")
    db.api_keys.update_one({"_id": doc["_id"]}, {"$set": {"last_used_at": datetime.now(timezone.utc)}})
    g.api_key = doc


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        if auth.startswith(f"Bearer {API_KEY_PREFIX}"):
            _check_api_key(auth.removeprefix("Bearer ").strip())
        else:
            verify_jwt_in_request()  # token valid + antet CSRF la cererile care schimbă ceva
            if get_jwt().get("role") != "admin":
                abort(403, description="Doar administratorul poate face asta.")
        return fn(*args, **kwargs)

    return wrapper


def session_admin_required(fn):
    """Doar din browser, cu sesiune (nu cu cheie API). Folosit la gestionarea cheilor:
    o cheie furată nu poate crea alte chei."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        if get_jwt().get("role") != "admin":
            abort(403, description="Doar administratorul poate face asta.")
        return fn(*args, **kwargs)

    return wrapper


def init_session_checks(jwt_manager) -> None:
    """La fiecare cerere cu token, verificăm că sesiunea mai e valabilă.

    Un token rămâne „revocat” dacă utilizatorul nu mai există sau dacă și-a schimbat
    parola după ce a primit token-ul (de ex. după o resetare de parolă).
    """
    from bson import ObjectId
    from bson.errors import InvalidId

    from .db import get_db

    @jwt_manager.token_in_blocklist_loader
    def _revoked(_header, payload) -> bool:
        try:
            user_id = ObjectId(payload["sub"])
        except (InvalidId, KeyError, TypeError):
            return True
        user = get_db().users.find_one({"_id": user_id}, {"password_changed_at": 1})
        if not user:
            return True
        changed = user.get("password_changed_at")
        if changed and changed.tzinfo is None:  # unele drivere întorc ora fără fus orar; e UTC
            changed = changed.replace(tzinfo=timezone.utc)
        return bool(changed and payload.get("iat", 0) < int(changed.timestamp()))
