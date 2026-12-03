"""Pune în MongoDB articolele de test (aceleași ca în frontend/src/app/core/mock/posts.mock.ts).

Rulează:  .venv/bin/python scripts/seed.py
Articolele cu aceeași adresă (slug) sunt înlocuite, nu dublate.
"""
import os
import sys
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pymongo import MongoClient  # noqa: E402

from app.config import Config  # noqa: E402
from app.db import ensure_indexes  # noqa: E402

CONTENT = (
    "Acesta este un paragraf temporar. Aici va sta textul tău adevărat, scris de tine.\n\n"
    "Un articol bun începe cu o întrebare simplă și răspunde la ea pas cu pas.\n\n"
    "Încheie cu ceva ce cititorul poate face chiar azi."
)
POSTS = [
    ("primele-voastre-intrebari", "Primele voastre întrebări, primele mele răspunsuri", "qa", ["întrebări", "ask me anything", "despre mine"]),
    ("uso-laborator-1-primii-pasi-in-linux", "USO, laboratorul 1: primii pași în Linux", "school", ["uso", "linux", "laborator"]),
    ("cum-am-ajuns-sa-predau-laboratoare", "Cum am ajuns să predau laboratoare", "storytime", ["facultate", "predare", "poli"]),
    ("primul-tau-site-cu-react-si-vite", "Primul tău site cu React și Vite", "tutoriale", ["react", "vite", "web"]),
    ("mps-cum-incepi-proiectul", "MPS: cum începi proiectul de echipă", "school", ["mps", "proiect", "laborator"]),
    ("citate-pentru-sesiune", "Citatele care m-au ținut motivată în sesiune", "quotes", ["motivație", "sesiune", "citate"]),
    ("uso-laborator-2-comenzi-in-shell", "USO, laboratorul 2: comenzi în shell", "school", ["uso", "shell", "laborator"]),
    ("de-ce-am-inceput-un-blog", "De ce am început un blog", "blog", ["blog", "început", "scris"]),
]


def main() -> None:
    db = MongoClient(Config.MONGO_URI)[Config.MONGO_DB]
    ensure_indexes(db)
    now = datetime(2026, 11, 28, tzinfo=timezone.utc)
    for i, (slug, title, category, keywords) in enumerate(POSTS):
        db.posts.update_one(
            {"slug": slug},
            {"$set": {
                "slug": slug, "title": title, "category": category, "keywords": keywords,
                "excerpt": "Un rezumat scurt, de una-două fraze, care îl convinge pe cititor să deschidă articolul.",
                "content": CONTENT, "image": f"/images/post-{i + 1}.svg", "image_alt": title,
                "status": "published", "featured": i == 0, "author": "PMT", "reading_minutes": 4 + i % 4,
                "published_at": now - timedelta(days=6 * i), "updated_at": now,
                "newsletter_at": now,  # articolele de test nu se trimit abonaților
            }, "$setOnInsert": {"views": 0, "clicks": 0}},
            upsert=True,
        )
    print(f"Gata: {len(POSTS)} articole în baza de date „{Config.MONGO_DB}”.")


if __name__ == "__main__":
    main()
