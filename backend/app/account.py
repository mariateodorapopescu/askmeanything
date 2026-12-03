"""Conturi: creare cu confirmare pe email și resetarea parolei.

Linkurile din emailuri conțin un token aleator (un cod lung, imposibil de ghicit).
În baza de date ținem doar amprenta lui (sha256), cu o dată de expirare, și îl
folosim o singură dată. Mongo șterge singur token-urile expirate (index TTL).
"""
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from flask import current_app, render_template
from werkzeug.security import generate_password_hash

from .db import get_db
from .mailer import send_email

VERIFY_VALID_FOR = timedelta(hours=48)
RESET_VALID_FOR = timedelta(hours=1)  # scurt: un link de resetare e o cheie de la cont


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _site() -> str:
    return current_app.config["SITE_URL"].rstrip("/")


def _new_token(user_id, purpose: str, valid_for: timedelta) -> str:
    token = secrets.token_urlsafe(32)
    db = get_db()
    # Un singur link valabil o dată: cererile noi le anulează pe cele vechi.
    db.tokens.delete_many({"user_id": user_id, "purpose": purpose})
    db.tokens.insert_one({"hash": _hash(token), "user_id": user_id, "purpose": purpose, "expires_at": _now() + valid_for})
    return token


def _use_token(token: str, purpose: str):
    """Întoarce id-ul utilizatorului și șterge token-ul (deci merge o singură dată)."""
    doc = get_db().tokens.find_one_and_delete({"hash": _hash(token), "purpose": purpose, "expires_at": {"$gt": _now()}})
    return doc["user_id"] if doc else None


def _send(to: str, template: str, subject: str, **context) -> None:
    context.setdefault("links", {})["site"] = _site()
    send_email(to, subject, render_template(f"email/{template}.html", **context), render_template(f"email/{template}.txt", **context))


def register(email: str, password: str, name: str) -> None:
    db = get_db()
    existing = db.users.find_one({"email": email})
    if existing:
        # Nu spunem pe site că adresa are deja cont (ar afla oricine cine e înscris).
        # În schimb, îi scriem proprietarei adresei.
        _send(email, "account_exists", "Ai deja un cont pe Ask Me Anything", links={"login": f"{_site()}/autentificare", "reset": f"{_site()}/resetare-parola"})
        return
    user_id = db.users.insert_one({
        "email": email,
        "name": name,
        "password_hash": generate_password_hash(password),
        "role": "reader",
        "verified": False,
        "created_at": _now(),
    }).inserted_id
    token = _new_token(user_id, "verify", VERIFY_VALID_FOR)
    _send(email, "verify_account", "Confirmă-ți contul pe Ask Me Anything", name=name,
          links={"verify": f"{_site()}/cont/confirmare?token={token}"})


def verify(token: str) -> bool:
    user_id = _use_token(token, "verify")
    if not user_id:
        return False
    get_db().users.update_one({"_id": user_id}, {"$set": {"verified": True, "verified_at": _now()}})
    return True


def request_reset(email: str) -> None:
    user = get_db().users.find_one({"email": email})
    if not user:
        return  # același răspuns pe site; nu trimitem nimic
    token = _new_token(user["_id"], "reset", RESET_VALID_FOR)
    _send(email, "reset_password", "Resetează-ți parola", name=user.get("name", ""),
          links={"reset": f"{_site()}/resetare-parola/noua?token={token}"})


def reset_password(token: str, password: str) -> bool:
    user_id = _use_token(token, "reset")
    if not user_id:
        return False
    db = get_db()
    # password_changed_at: sesiunile deschise înainte de schimbare nu mai sunt valabile
    # (vezi verificarea din extensions.py). Dacă altcineva era logat cu parola veche, e scos afară.
    user = db.users.find_one_and_update(
        {"_id": user_id},
        {"$set": {"password_hash": generate_password_hash(password), "password_changed_at": _now(), "verified": True}},
    )
    if user:
        _send(user["email"], "password_changed", "Parola ta a fost schimbată", name=user.get("name", ""),
              links={"reset": f"{_site()}/resetare-parola"})
    return bool(user)
