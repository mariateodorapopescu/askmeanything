"""Conexiunea la MongoDB și indexurile.

MongoClient ține un „pool” de conexiuni refolosite (implicit până la 100),
deci îl creăm o singură dată, la pornire, nu la fiecare cerere.
"""
from flask import Flask, current_app
from pymongo import ASCENDING, DESCENDING, TEXT, MongoClient
from pymongo.database import Database


def init_db(app: Flask, client: MongoClient | None = None) -> None:
    if client is None:
        client = MongoClient(app.config["MONGO_URI"], serverSelectionTimeoutMS=5000, tz_aware=True)
    app.extensions["mongo_client"] = client
    ensure_indexes(client[app.config["MONGO_DB"]])


def get_db() -> Database:
    return current_app.extensions["mongo_client"][current_app.config["MONGO_DB"]]


def ensure_indexes(db: Database) -> None:
    """Indexurile fac căutările rapide chiar și cu mii de articole.

    Fără index, Mongo citește TOATE documentele ca să găsească unul.
    Cu index, sare direct la el (ca indexul de la finalul unei cărți).
    """
    posts = db.posts
    posts.create_index("slug", unique=True)  # adresa articolului e unică
    # Lista publică: articolele publicate, cele mai noi primele.
    posts.create_index([("status", ASCENDING), ("published_at", DESCENDING)])
    posts.create_index([("status", ASCENDING), ("category", ASCENDING), ("published_at", DESCENDING)])
    posts.create_index("keywords")
    # Căutarea după cuvinte. Mongo nu are reguli pentru română, deci „none”.
    posts.create_index(
        [("title", TEXT), ("excerpt", TEXT), ("keywords", TEXT), ("content", TEXT)],
        weights={"title": 10, "keywords": 6, "excerpt": 3, "content": 1},
        default_language="none",
        name="posts_text",
    )
    db.users.create_index("email", unique=True)
    # Token-urile din emailuri (confirmare cont, resetare parolă). „expireAfterSeconds=0”:
    # Mongo șterge singur documentul când trece data din expires_at (index TTL).
    db.tokens.create_index("hash", unique=True)
    db.tokens.create_index("expires_at", expireAfterSeconds=0)
    # Statisticile: căutăm după tip și dată; Mongo șterge singur ce e mai vechi de 400 de zile.
    db.events.create_index([("type", ASCENDING), ("ts", DESCENDING)])
    db.events.create_index("expires_at", expireAfterSeconds=0)
    db.api_keys.create_index("hash", unique=True)
    db.content.create_index("key", unique=True)
    db.subscribers.create_index("email", unique=True)
    db.subscribers.create_index("token_hash")
    db.subscribers.create_index("status")
    db.messages.create_index([("status", ASCENDING), ("created_at", DESCENDING)])
