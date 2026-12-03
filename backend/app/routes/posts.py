"""API-ul articolelor.

Public (oricine):
  GET  /api/posts               lista paginată (fără textul întreg, ca să fie mică)
  GET  /api/posts/<slug>        un articol publicat, cu textul transformat în HTML curat
  POST /api/posts/<slug>/view   +1 vizualizare
  POST /api/posts/<slug>/click  +1 click din liste
Administrare (doar admin, cu token și antet CSRF):
  GET    /api/admin/posts       toate articolele, inclusiv ciornele, cu statistici
  POST   /api/admin/posts       articol nou
  PUT    /api/admin/posts/<slug>  editare
  PATCH  /api/admin/posts/<slug>/status  publică sau retrage (înapoi la ciornă)
  DELETE /api/admin/posts/<slug>  ștergere
"""
import re
from datetime import datetime, timezone

from flask import Blueprint, abort, jsonify, request
from pymongo import ASCENDING, DESCENDING, ReturnDocument
from pymongo.errors import DuplicateKeyError

from .. import newsletter
from ..auth_utils import admin_required
from ..db import get_db
from ..extensions import cache, limiter
from ..schemas import SLUG_PATTERN, ListQuery, PostIn, StatusIn
from ..security import json_body, render_markdown

bp = Blueprint("posts", __name__)

# Ce câmpuri trimitem în listă. Textul întreg (content) lipsește: o listă cu
# 6 articole lungi ar cântări megabytes; așa are câțiva KB.
LIST_FIELDS = {
    "_id": 0, "slug": 1, "title": 1, "excerpt": 1, "image": 1, "image_alt": 1, "category": 1,
    "published_at": 1, "reading_minutes": 1, "author": 1, "featured": 1, "keywords": 1,
}
SORTS = {
    "noi": [("published_at", DESCENDING)],
    "vechi": [("published_at", ASCENDING)],
    "az": [("title", ASCENDING)],
    "za": [("title", DESCENDING)],
}


def _check_slug(slug: str) -> str:
    if not re.fullmatch(SLUG_PATTERN, slug) or len(slug) > 120:
        abort(404)
    return slug


def _public(doc: dict) -> dict:
    """Pregătește un document pentru JSON (datele devin text ISO)."""
    doc.pop("_id", None)
    if isinstance(doc.get("published_at"), datetime):
        doc["published_at"] = doc["published_at"].date().isoformat()
    if isinstance(doc.get("updated_at"), datetime):
        doc["updated_at"] = doc["updated_at"].isoformat()
    return doc


# ── Cache pe server ──
# Fiecare cheie de cache conține un „număr de versiune”. Când editezi, adaugi sau ștergi
# un articol, mărim versiunea: toate răspunsurile vechi devin inutile dintr-odată,
# fără să le căutăm și ștergem pe rând.

def _version() -> int:
    return cache.get("posts_version") or 1


def _bump_version() -> None:
    cache.set("posts_version", _version() + 1, timeout=0)  # timeout=0: nu expiră


def _cached(response, seconds: int):
    """Cache în două trepte:
    - browserul cititorului întreabă de fiecare dată (no-cache), dar cu ETag: dacă nimic nu
      s-a schimbat, serverul răspunde scurt „304, ai deja varianta asta”, fără date. Așa un
      articol retras sau editat dispare imediat de pe site, nu după câteva minute;
    - un CDN sau Nginx din față (s-maxage) poate ține răspunsul `seconds` secunde."""
    response.cache_control.public = True
    response.cache_control.no_cache = True
    response.cache_control.s_maxage = seconds
    response.headers["Vary"] = "Accept-Encoding"
    response.add_etag()
    return response.make_conditional(request)


@bp.get("/posts")
def list_posts():
    q = ListQuery.model_validate(request.args.to_dict())
    key = f"list:{_version()}:{q.model_dump_json()}"
    body = cache.get(key)
    if body is None:
        body = _load_list(q)
        cache.set(key, body, timeout=60)
    return _cached(jsonify(body), 60)


def _load_list(q: ListQuery) -> dict:
    query: dict = {"status": "published"}
    if q.categorie:
        query["category"] = q.categorie
    if q.cauta:
        query["$text"] = {"$search": q.cauta}  # folosește indexul de text, nu citește tot

    posts = get_db().posts
    total = posts.count_documents(query)
    cursor = (
        posts.find(query, LIST_FIELDS)
        .sort(SORTS[q.sortare])
        .skip((q.pagina - 1) * q.pe_pagina)
        .limit(q.pe_pagina)
    )
    return {
        "articole": [_public(d) for d in cursor],
        "total": total,
        "pagina": q.pagina,
        "pagini": max(1, -(-total // q.pe_pagina)),
    }


@bp.get("/posts/<slug>")
def get_post(slug: str):
    key = f"post:{_version()}:{_check_slug(slug)}"
    body = cache.get(key)
    if body is None:
        doc = get_db().posts.find_one({"slug": slug, "status": "published"}, {"views": 0, "clicks": 0})
        if not doc:
            abort(404, description="Articolul nu există.")
        doc["content_html"] = render_markdown(doc["content"])  # Markdown → HTML o singură dată, nu la fiecare cititor
        body = _public(doc)
        cache.set(key, body, timeout=300)
    return _cached(jsonify(body), 300)


@bp.post("/posts/<slug>/view")
@limiter.limit("30 per minute")
def record_view(slug: str):
    # $inc mărește numărul direct în baza de date, „atomic”: chiar dacă 1.000 de
    # cititori deschid articolul în aceeași secundă, nu se pierde nicio vizualizare.
    get_db().posts.update_one({"slug": _check_slug(slug), "status": "published"}, {"$inc": {"views": 1}})
    return ("", 204)


@bp.post("/posts/<slug>/click")
@limiter.limit("60 per minute")
def record_click(slug: str):
    get_db().posts.update_one({"slug": _check_slug(slug), "status": "published"}, {"$inc": {"clicks": 1}})
    return ("", 204)


# ── Administrare ──

@bp.get("/admin/posts")
@admin_required
def admin_list():
    docs = get_db().posts.find({}, {**LIST_FIELDS, "status": 1, "views": 1, "clicks": 1}).sort("published_at", DESCENDING)
    return jsonify([_public(d) for d in docs])


@bp.get("/admin/posts/<slug>")
@admin_required
def admin_get(slug: str):
    doc = get_db().posts.find_one({"slug": _check_slug(slug)})
    if not doc:
        abort(404, description="Articolul nu există.")
    # Și varianta HTML, curățată exact ca pe site: pentru previzualizarea din editor.
    doc["content_html"] = render_markdown(doc.get("content", ""))
    return jsonify(_public(doc))


def _announce_if_new(doc: dict) -> None:
    """La prima publicare, trimite articolul abonaților. O singură dată per articol.

    find_one_and_update cu „newsletter_at lipsește” e atomic: chiar dacă apeși
    „Publică” de două ori repede, doar una dintre cereri câștigă și trimite emailurile.
    """
    if doc.get("status") != "published":
        return
    claimed = get_db().posts.find_one_and_update(
        {"slug": doc["slug"], "status": "published", "newsletter_at": {"$exists": False}},
        {"$set": {"newsletter_at": datetime.now(timezone.utc)}},
    )
    if claimed:
        newsletter.notify_new_post(dict(doc))  # o copie: firul separat nu trebuie să vadă schimbările de după


def _to_document(data: PostIn) -> dict:
    words = len(data.content.split())
    return {
        **data.model_dump(),
        "reading_minutes": max(1, round(words / 200)),
        "updated_at": datetime.now(timezone.utc),
    }


@bp.post("/admin/posts")
@admin_required
def admin_create():
    data = PostIn.model_validate(json_body())
    doc = {
        **_to_document(data),
        "published_at": datetime.now(timezone.utc),
        "author": "PMT",
        "views": 0,
        "clicks": 0,
    }
    try:
        get_db().posts.insert_one(doc)
    except DuplicateKeyError:
        abort(409, description="Mai există un articol cu adresa asta.")
    _bump_version()
    _announce_if_new(doc)
    return jsonify(_public(doc)), 201


@bp.put("/admin/posts/<slug>")
@admin_required
def admin_update(slug: str):
    data = PostIn.model_validate(json_body())
    try:
        doc = get_db().posts.find_one_and_update(
            {"slug": _check_slug(slug)},
            {"$set": _to_document(data)},  # $set: views, clicks și data publicării rămân neatinse
            return_document=ReturnDocument.AFTER,
        )
    except DuplicateKeyError:
        abort(409, description="Mai există un articol cu adresa asta.")
    if not doc:
        abort(404, description="Articolul nu există.")
    _bump_version()
    _announce_if_new(doc)  # o ciornă trecută acum pe „publicat” se anunță și ea
    return jsonify(_public(doc))


@bp.patch("/admin/posts/<slug>/status")
@admin_required
def admin_set_status(slug: str):
    """Publică sau retrage un articol dintr-un click, fără să trimiți tot textul din nou."""
    data = StatusIn.model_validate(json_body())
    doc = get_db().posts.find_one_and_update(
        {"slug": _check_slug(slug)},
        {"$set": {"status": data.status, "updated_at": datetime.now(timezone.utc)}},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        abort(404, description="Articolul nu există.")
    _bump_version()
    if data.notify:
        _announce_if_new(doc)  # prima publicare trimite newsletterul
    elif data.status == "published":
        # Marcat ca „anunțat”, ca să nu plece emailul nici mai târziu.
        get_db().posts.update_one({"_id": doc["_id"], "newsletter_at": {"$exists": False}}, {"$set": {"newsletter_at": datetime.now(timezone.utc)}})
    return jsonify(_public(doc))


@bp.delete("/admin/posts/<slug>")
@admin_required
def admin_delete(slug: str):
    result = get_db().posts.delete_one({"slug": _check_slug(slug)})
    if not result.deleted_count:
        abort(404, description="Articolul nu există.")
    _bump_version()
    return ("", 204)
