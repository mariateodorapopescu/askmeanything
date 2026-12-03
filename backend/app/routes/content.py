"""Textele paginilor, schimbate de tine din „Pagini” sau din „Editează pagina”.

  GET /api/content           toate textele schimbate (cheie → text); restul vin implicit din site
  PUT /api/admin/content     {values: [{key, value}]}; text gol = revino la textul implicit

Textele sunt simple (fără HTML): site-ul le afișează ca text, deci nu pot strecura cod.
"""
from datetime import datetime, timezone

from flask import Blueprint, jsonify

from ..auth_utils import admin_required
from ..db import get_db
from ..extensions import cache
from ..schemas import ContentIn
from ..security import json_body
from .posts import _cached

bp = Blueprint("content", __name__)
CACHE_KEY = "content:all"


def _all() -> dict[str, str]:
    return {d["key"]: d["value"] for d in get_db().content.find({}, {"_id": 0, "key": 1, "value": 1})}


@bp.get("/content")
def get_content():
    body = cache.get(CACHE_KEY)
    if body is None:
        body = _all()
        cache.set(CACHE_KEY, body, timeout=300)
    return _cached(jsonify(body), 60)


@bp.put("/admin/content")
@admin_required
def save_content():
    data = ContentIn.model_validate(json_body())
    db = get_db()
    now = datetime.now(timezone.utc)
    for item in data.values:
        key, value = item.key, item.value
        if value.strip():
            db.content.update_one({"key": key}, {"$set": {"key": key, "value": value.strip(), "updated_at": now}}, upsert=True)
        else:
            db.content.delete_one({"key": key})  # gol = înapoi la textul implicit
    cache.delete(CACHE_KEY)
    return jsonify(_all())
