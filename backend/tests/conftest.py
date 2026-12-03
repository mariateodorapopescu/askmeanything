"""Pregătirea testelor: o aplicație cu o bază MongoDB falsă (mongomock), în memorie."""
import io

import mongomock
import pytest
from PIL import Image
from werkzeug.security import generate_password_hash

from app import create_app
from app.config import TestConfig
from app.extensions import cache, limiter

ADMIN = {"email": "admin@exemplu.ro", "password": "o-parola-lunga-de-test"}


@pytest.fixture
def app(tmp_path):
    class Cfg(TestConfig):
        UPLOAD_FOLDER = str(tmp_path)

    client = mongomock.MongoClient()
    app = create_app(Cfg, mongo_client=client)
    db = client[Cfg.MONGO_DB]
    db.users.insert_one({"email": ADMIN["email"], "password_hash": generate_password_hash(ADMIN["password"]), "role": "admin"})
    limiter.reset()
    with app.app_context():
        cache.clear()
    return app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def db(app):
    return app.extensions["mongo_client"][app.config["MONGO_DB"]]


def csrf(client) -> dict:
    """Antetul CSRF, citit din cookie-ul pus la login (așa face și frontend-ul)."""
    cookie = client.get_cookie("csrf_access_token")
    return {"X-CSRF-TOKEN": cookie.value} if cookie else {}


@pytest.fixture
def admin(client):
    res = client.post("/api/auth/login", json=ADMIN)
    assert res.status_code == 200
    return client


def post_payload(**overrides) -> dict:
    data = {
        "title": "Coroniță de toamnă",
        "slug": "coronita-de-toamna",
        "category": "handmade",
        "excerpt": "Un proiect simplu.",
        "content": "Primul paragraf, destul de lung pentru validare.",
        "keywords": ["Toamnă", "diy", "diy"],
        "status": "published",
    }
    data.update(overrides)
    return data


def png_bytes(width=2000, height=1500) -> io.BytesIO:
    buf = io.BytesIO()
    Image.new("RGB", (width, height), (176, 130, 105)).save(buf, "PNG")
    buf.seek(0)
    return buf
