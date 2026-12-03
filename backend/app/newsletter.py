"""Logica newsletterului: abonare cu confirmare, dezabonare și anunțul la articol nou.

Pașii unui abonat:
  1. scrie emailul pe site      → status „pending” + email de confirmare
  2. apasă linkul din email     → status „active” (abia acum primește articole)
  3. oricând, linkul „Dezabonare” din orice email → status „unsubscribed” + motivul

Confirmarea pe email („double opt-in”) e cerută de GDPR în practică: dovedește că
adresa e chiar a persoanei care s-a abonat și ține departe roboții.
"""
import hashlib
import secrets
import threading
from datetime import datetime, timedelta, timezone

from flask import current_app, render_template

from .db import get_db
from .mailer import send_email

CONFIRM_VALID_FOR = timedelta(days=7)


def _hash(token: str) -> str:
    # În baza de date ținem doar „amprenta” token-ului. Dacă cineva ar fura baza,
    # n-ar putea dezabona sau confirma pe nimeni cu ea.
    return hashlib.sha256(token.encode()).hexdigest()


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _links(token: str) -> dict[str, str]:
    site = current_app.config["SITE_URL"].rstrip("/")
    return {
        "site": site,
        "confirm": f"{site}/newsletter/confirmare?token={token}",
        "unsubscribe": f"{site}/newsletter/dezabonare?token={token}",
        # Pentru butonul „Dezabonare” pus de Gmail/Apple Mail lângă expeditor (un singur click).
        "one_click": f"{current_app.config['API_URL'].rstrip('/')}/api/newsletter/one-click?token={token}",
    }


def subscribe(email: str, source: str | None) -> None:
    """Abonează (sau re-abonează) o adresă. Nu spune niciodată dacă adresa exista deja."""
    db = get_db()
    existing = db.subscribers.find_one({"email": email})
    if existing and existing["status"] == "active":
        return  # deja abonat: nu trimitem nimic, iar răspunsul către site e identic
    token = secrets.token_urlsafe(32)
    db.subscribers.update_one(
        {"email": email},
        {
            "$set": {"status": "pending", "token_hash": _hash(token), "requested_at": _now(), "source": source},
            "$setOnInsert": {"email": email, "created_at": _now()},
        },
        upsert=True,
    )
    links = _links(token)
    send_email(
        email,
        "Confirmă abonarea la Ask Me Anything",
        render_template("email/confirm.html", links=links),
        render_template("email/confirm.txt", links=links),
    )


def confirm(token: str) -> bool:
    result = get_db().subscribers.update_one(
        {"token_hash": _hash(token), "status": "pending", "requested_at": {"$gte": _now() - CONFIRM_VALID_FOR}},
        {"$set": {"status": "active", "confirmed_at": _now()}},
    )
    if result.modified_count:
        return True
    # Al doilea click pe același link (sau din alt browser) nu e o eroare.
    return get_db().subscribers.count_documents({"token_hash": _hash(token), "status": "active"}) > 0


def unsubscribe(token: str, reason: str, comment: str = "") -> bool:
    result = get_db().subscribers.update_one(
        {"token_hash": _hash(token), "status": {"$in": ["active", "pending"]}},
        {"$set": {"status": "unsubscribed", "unsubscribed_at": _now(), "reason": reason, "comment": comment}},
    )
    return result.modified_count > 0 or get_db().subscribers.count_documents({"token_hash": _hash(token)}) > 0


def notify_new_post(post: dict) -> None:
    """Trimite anunțul despre un articol nou tuturor abonaților activi.

    Rulează pe un fir separat (thread), ca publicarea să nu aștepte după sute de emailuri.
    """
    app = current_app._get_current_object()

    def work() -> None:
        with app.app_context():
            _send_new_post(post)

    if app.config["MAIL_SYNC"]:
        work()
    else:
        threading.Thread(target=work, daemon=True).start()


def _send_new_post(post: dict) -> None:
    db = get_db()
    site = current_app.config["SITE_URL"].rstrip("/")
    image = post.get("image") or ""
    if not image or image.endswith(".svg"):
        # Fără poză (sau cu o ilustrație SVG, pe care Gmail și Outlook n-o arată):
        # folosim ilustrația categoriei, în varianta JPG.
        category = post.get("category") or "articol"
        image = f"/images/default/{category}-email.jpg"
    elif image.startswith("/uploads/") and image.endswith(".webp"):
        image = image.rsplit("/", 1)[0] + "/email.jpg"  # copia JPG făcută la încărcare
    context_post = {
        "title": post["title"],
        "excerpt": post.get("excerpt", ""),
        "url": f"{site}/blog/{post['slug']}?utm_source=newsletter&utm_medium=email&utm_campaign={post['slug']}",
        "image": f"{site}{image}" if image.startswith("/") else image,
        "image_alt": post.get("image_alt") or post["title"],
        "reading_minutes": post.get("reading_minutes", 1),
    }
    sent = 0
    for sub in db.subscribers.find({"status": "active"}, {"email": 1}):
        # Fiecare abonat primește propriul link de dezabonare, deci un token nou.
        token = secrets.token_urlsafe(32)
        db.subscribers.update_one({"_id": sub["_id"]}, {"$set": {"token_hash": _hash(token)}})
        links = _links(token)
        try:
            send_email(
                sub["email"],
                f"Articol nou: {post['title']}",
                render_template("email/new_post.html", post=context_post, links=links),
                render_template("email/new_post.txt", post=context_post, links=links),
                headers={
                    "List-Unsubscribe": f"<{links['one_click']}>",
                    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
                },
            )
            sent += 1
        except Exception:  # un email greșit nu trebuie să oprească restul
            current_app.logger.exception("Nu am putut trimite newsletterul către un abonat")
    db.posts.update_one({"slug": post["slug"]}, {"$set": {"newsletter_sent": sent}})
    current_app.logger.info("Newsletter „%s” trimis la %d abonați", post["slug"], sent)


def stats() -> dict:
    """Cifrele pentru pagina de administrare: câți abonați, câți au plecat și de ce."""
    db = get_db()
    by_status = {d["_id"]: d["n"] for d in db.subscribers.aggregate([{"$group": {"_id": "$status", "n": {"$sum": 1}}}])}
    reasons = {
        d["_id"]: d["n"]
        for d in db.subscribers.aggregate([
            {"$match": {"status": "unsubscribed"}},
            {"$group": {"_id": "$reason", "n": {"$sum": 1}}},
        ])
    }
    month_ago = _now() - timedelta(days=30)
    return {
        "active": by_status.get("active", 0),
        "pending": by_status.get("pending", 0),
        "unsubscribed": by_status.get("unsubscribed", 0),
        "new_last_30_days": db.subscribers.count_documents({"confirmed_at": {"$gte": month_ago}}),
        "left_last_30_days": db.subscribers.count_documents({"unsubscribed_at": {"$gte": month_ago}}),
        "reasons": reasons,
    }
