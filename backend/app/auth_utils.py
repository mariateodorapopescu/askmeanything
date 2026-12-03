"""Decorator pentru rutele de administrare: cer token valid ȘI rolul „admin”."""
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
