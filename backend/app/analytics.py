"""Statistici proprii, fără date personale.

Pentru fiecare vizită păstrăm doar: ce pagină, de unde a venit cititorul (numele
site-ului, ex. „google.com”, sau sursa din link-urile cu UTM, ex. „instagram”),
tipul de dispozitiv (telefon / calculator) și ziua. NU păstrăm adresa IP, nici un
identificator, nici cookie-uri. Așa nu putem urmări o persoană, doar tendințele.

Linkurile cu UTM sunt linkuri „etichetate”, pe care le pui tu în bio, în reclame sau
în newsletter, ex.  https://site.ro/blog/x?utm_source=instagram&utm_campaign=lansare
Așa afli exact ce postare sau ce campanie a adus cititori.
"""
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

from flask import current_app, request

from .db import get_db

KEEP_FOR = timedelta(days=400)  # mai mult de un an, ca să poți compara cu anul trecut

# Nume prietenoase pentru cele mai dese surse.
SOURCE_NAMES = {
    "google": "Google", "bing": "Bing", "duckduckgo": "DuckDuckGo", "yahoo": "Yahoo",
    "instagram": "Instagram", "l.instagram": "Instagram", "facebook": "Facebook", "m.facebook": "Facebook",
    "l.facebook": "Facebook", "lm.facebook": "Facebook", "t.co": "X / Twitter", "x": "X / Twitter",
    "twitter": "X / Twitter", "linkedin": "LinkedIn", "lnkd.in": "LinkedIn", "pinterest": "Pinterest",
    "pin.it": "Pinterest", "tiktok": "TikTok", "youtube": "YouTube", "reddit": "Reddit", "github": "GitHub",
    "chatgpt": "ChatGPT", "chat.openai": "ChatGPT", "perplexity": "Perplexity", "claude": "Claude",
    "gemini.google": "Gemini", "newsletter": "Newsletter", "whatsapp": "WhatsApp",
}
BOT_HINTS = ("bot", "crawler", "spider", "slurp", "headless", "preview", "lighthouse")


def _clean(value: str | None, limit: int = 80) -> str:
    return (value or "").strip().lower()[:limit]


def source_name(utm_source: str, referrer: str) -> str:
    """Din UTM sau din adresa de unde a venit, un nume scurt: „Instagram”, „Google”, „direct”."""
    if utm_source:
        return SOURCE_NAMES.get(utm_source, utm_source)
    if not referrer:
        return "direct"  # a scris adresa, a dat click dintr-o aplicație sau dintr-un bookmark
    host = (urlparse(referrer).hostname or "").removeprefix("www.")
    site_host = (urlparse(current_app.config["SITE_URL"]).hostname or "").removeprefix("www.")
    if not host or host == site_host or host in {"localhost", "127.0.0.1"}:
        return "intern"
    for key, name in SOURCE_NAMES.items():
        # „google.ro”, „google.com”, „l.instagram.com” → caută „google”, „l.instagram”...
        if host == key or host.startswith(key + ".") or f".{key}." in f".{host}":
            return name
    return host


def record(event: dict) -> None:
    ua = request.headers.get("User-Agent", "").lower()
    if not ua or any(hint in ua for hint in BOT_HINTS):
        return  # roboții nu sunt cititori
    now = datetime.now(timezone.utc)
    get_db().events.insert_one({
        "type": event["type"],
        "path": event["path"],
        "slug": event.get("slug"),
        "source": source_name(_clean(event.get("utm_source")), event.get("referrer") or ""),
        "medium": _clean(event.get("utm_medium")) or None,
        "campaign": _clean(event.get("utm_campaign")) or None,
        "landing": bool(event.get("landing")),  # prima pagină a vizitei
        "device": "telefon" if any(m in ua for m in ("mobi", "android", "iphone")) else "calculator",
        "day": now.strftime("%Y-%m-%d"),
        "ts": now,
        "expires_at": now + KEEP_FOR,
    })


def _top(match: dict, field: str, limit: int = 10) -> list[dict]:
    pipeline = [
        {"$match": {**match, field: {"$ne": None}}},
        {"$group": {"_id": f"${field}", "n": {"$sum": 1}}},
        {"$sort": {"n": -1, "_id": 1}},
        {"$limit": limit},
    ]
    return [{"name": d["_id"], "n": d["n"]} for d in get_db().events.aggregate(pipeline)]


def stats(days: int) -> dict:
    db = get_db()
    now = datetime.now(timezone.utc)
    since = now - timedelta(days=days)
    before = since - timedelta(days=days)  # perioada anterioară, pentru comparație
    views = {"type": "view", "ts": {"$gte": since}}
    clicks = {"type": "click", "ts": {"$gte": since}}
    landings = {"type": "view", "landing": True, "ts": {"$gte": since}}

    n_views = db.events.count_documents(views)
    n_clicks = db.events.count_documents(clicks)
    n_visits = db.events.count_documents(landings)
    prev_views = db.events.count_documents({"type": "view", "ts": {"$gte": before, "$lt": since}})

    # Vizualizări pe zi, inclusiv zilele cu 0 (ca graficul să nu sară peste ele).
    per_day = {d["_id"]: d["n"] for d in db.events.aggregate([
        {"$match": views}, {"$group": {"_id": "$day", "n": {"$sum": 1}}},
    ])}
    series = []
    for i in range(days - 1, -1, -1):
        day = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        series.append({"day": day, "n": per_day.get(day, 0)})

    # Cele mai citite articole în perioadă, cu titlul și click-urile lor.
    top_posts = list(db.events.aggregate([
        {"$match": {"ts": {"$gte": since}, "slug": {"$ne": None}}},
        {"$group": {
            "_id": "$slug",
            "views": {"$sum": {"$cond": [{"$eq": ["$type", "view"]}, 1, 0]}},
            "clicks": {"$sum": {"$cond": [{"$eq": ["$type", "click"]}, 1, 0]}},
        }},
        {"$sort": {"views": -1}},
        {"$limit": 10},
    ]))
    titles = {p["slug"]: p for p in db.posts.find({"slug": {"$in": [p["_id"] for p in top_posts]}}, {"slug": 1, "title": 1, "category": 1})}
    posts = [
        {"slug": p["_id"], "title": titles.get(p["_id"], {}).get("title", p["_id"]),
         "category": titles.get(p["_id"], {}).get("category"), "views": p["views"], "clicks": p["clicks"]}
        for p in top_posts
    ]

    # Pe categorii: unim vizualizările cu articolele (ca să aflăm categoria fiecăruia).
    categories = [
        {"name": d["_id"], "n": d["n"]}
        for d in db.events.aggregate([
            {"$match": {**views, "slug": {"$ne": None}}},
            {"$lookup": {"from": "posts", "localField": "slug", "foreignField": "slug", "as": "post"}},
            {"$unwind": "$post"},
            {"$group": {"_id": "$post.category", "n": {"$sum": 1}}},
            {"$sort": {"n": -1}},
        ])
    ]

    # Newsletter: câți s-au abonat, câți au plecat, de unde s-au abonat.
    subs = db.subscribers
    active = subs.count_documents({"status": "active"})
    joined = subs.count_documents({"confirmed_at": {"$gte": since}})
    left = subs.count_documents({"unsubscribed_at": {"$gte": since}})
    at_start = active + left - joined  # câți erau la începutul perioadei
    reasons = [{"name": d["_id"] or "altul", "n": d["n"]} for d in subs.aggregate([
        {"$match": {"unsubscribed_at": {"$gte": since}}},
        {"$group": {"_id": "$reason", "n": {"$sum": 1}}}, {"$sort": {"n": -1}},
    ])]
    from_where = [{"name": d["_id"] or "necunoscut", "n": d["n"]} for d in subs.aggregate([
        {"$match": {"confirmed_at": {"$gte": since}}},
        {"$group": {"_id": "$source", "n": {"$sum": 1}}}, {"$sort": {"n": -1}},
    ])]

    return {
        "days": days,
        "totals": {
            "views": n_views,
            "visits": n_visits,
            "clicks": n_clicks,
            "pages_per_visit": round(n_views / n_visits, 1) if n_visits else 0,
            "views_change": round((n_views - prev_views) / prev_views * 100) if prev_views else None,
            # Câți cititori din cei veniți s-au abonat (rata de conversie).
            "conversion": round(joined / n_visits * 100, 1) if n_visits else 0,
        },
        "series": series,
        "posts": posts,
        "categories": categories,
        "sources": _top(landings, "source"),
        "mediums": _top(landings, "medium"),
        "campaigns": _top(landings, "campaign"),
        "devices": _top(views, "device"),
        "landing_pages": _top(landings, "path"),
        "newsletter": {
            "active": active,
            "pending": subs.count_documents({"status": "pending"}),
            "joined": joined,
            "left": left,
            # Churn: ce parte din abonați au plecat în perioadă.
            "churn": round(left / at_start * 100, 1) if at_start > 0 else 0,
            "net": joined - left,
            "reasons": reasons,
            "sources": from_where,
        },
    }
