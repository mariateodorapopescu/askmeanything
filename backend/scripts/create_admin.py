"""Creează (sau schimbă parola) contului de administrator.

Rulează:  .venv/bin/python scripts/create_admin.py
Parola o scrii în terminal (nu se vede și nu se salvează nicăieri în clar).
"""
import getpass
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pymongo import MongoClient  # noqa: E402
from werkzeug.security import generate_password_hash  # noqa: E402

from app.config import Config  # noqa: E402


def main() -> None:
    email = input("Email: ").strip().lower()
    password = getpass.getpass("Parolă (minim 12 caractere): ")
    if len(password) < 12:
        sys.exit("Parola e prea scurtă.")
    if password != getpass.getpass("Repetă parola: "):
        sys.exit("Parolele nu se potrivesc.")

    db = MongoClient(Config.MONGO_URI)[Config.MONGO_DB]
    db.users.update_one(
        {"email": email},
        {"$set": {"email": email, "password_hash": generate_password_hash(password), "role": "admin"}},
        upsert=True,
    )
    print(f"Gata: {email} e administrator.")


if __name__ == "__main__":
    main()
