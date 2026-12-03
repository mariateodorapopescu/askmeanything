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
    ("zece-idei-pentru-un-living-cald", "Zece idei pentru un living cald", "casa", ["living", "decor", "textile"]),
    ("paleta-de-culori-a-toamnei", "Paleta de culori a toamnei", "stil", ["culori", "toamnă", "stil"]),
    ("cum-alegi-plantele-de-interior", "Cum alegi plantele de interior", "casa", ["plante", "interior", "lumină"]),
    ("un-cos-din-sfoara-in-o-dupa-amiaza", "Un coș din sfoară, într-o după-amiază", "handmade", ["sfoară", "coș", "diy"]),
    ("garderoba-capsula-in-cinci-pasi", "Garderoba capsulă în cinci pași", "stil", ["garderobă", "capsulă", "haine"]),
    ("lumina-naturala-in-camere-mici", "Lumina naturală în camere mici", "casa", ["lumină", "camere mici", "decor"]),
    ("lumanari-din-ceara-de-soia", "Lumânări din ceară de soia", "handmade", ["lumânări", "ceară de soia", "diy"]),
    ("texturi-care-se-potrivesc", "Texturi care se potrivesc", "stil", ["texturi", "decor", "stil"]),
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
                "status": "published", "featured": i == 0, "author": "Autoarea", "reading_minutes": 4 + i % 4,
                "published_at": now - timedelta(days=6 * i), "updated_at": now,
            }, "$setOnInsert": {"views": 0, "clicks": 0}},
            upsert=True,
        )
    print(f"Gata: {len(POSTS)} articole în baza de date „{Config.MONGO_DB}”.")


if __name__ == "__main__":
    main()
