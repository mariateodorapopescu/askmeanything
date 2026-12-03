"""Decorator pentru rutele de administrare: cer token valid ȘI rolul „admin”."""
from datetime import timezone
from functools import wraps

from flask import abort
from flask_jwt_extended import get_jwt, verify_jwt_in_request


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()  # token valid + antet CSRF la cererile care schimbă ceva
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
