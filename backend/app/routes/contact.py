"""Formularul de contact.

Public:
  POST   /api/contact                     {name, email, phone, message}  → mesajul se salvează și pleacă pe email
Administrare:
  GET    /api/admin/messages?stare=new    → mesajele primite (cele mai noi întâi)
  PATCH  /api/admin/messages/<id>         {status: new|read|archived}
  DELETE /api/admin/messages/<id>

Anti-spam: limită de cereri pe adresă IP, un câmp ascuns („website”) pe care îl completează
doar roboții și validare strictă (lungimi, fără caractere de control).
"""
import threading
from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from flask import Blueprint, abort, current_app, jsonify, render_template, request

from ..auth_utils import admin_required
from ..db import get_db
from ..extensions import limiter
from ..mailer import send_email
from ..schemas import ContactIn, MessageStatusIn
from ..security import json_body

bp = Blueprint("contact", __name__)

REPLY = {"message": "Mulțumesc! Ți-am primit mesajul și îți răspund cât pot de repede."}


def _recipients() -> list[str]:
    configured = current_app.config["CONTACT_TO"]
    if configured:
        return [a.strip() for a in configured.split(",") if a.strip()]
    return [u["email"] for u in get_db().users.find({"role": "admin"}, {"email": 1})]


def _notify(message: dict) -> None:
    """Trimite mesajul pe email administratoarei. „Reply-To” = adresa vizitatorului,
    deci un simplu „Răspunde” din programul de email îi scrie direct."""
    app = current_app._get_current_object()
    site = app.config["SITE_URL"].rstrip("/")
    context = {"m": message, "links": {"site": site, "inbox": f"{site}/cont/mesaje"}}

    def work() -> None:
        with app.app_context():
            html = render_template("email/contact_message.html", **context)
            text = render_template("email/contact_message.txt", **context)
            who = message["name"] or message["email"]
            for to in _recipients():
                try:
                    send_email(to, f"Mesaj nou de la {who}", html, text, headers={"Reply-To": message["email"]})
                except Exception:  # noqa: BLE001 — mesajul e oricum salvat; îl vezi în cont
                    app.logger.exception("Nu am putut trimite emailul pentru mesajul de contact")

    if app.config["MAIL_SYNC"]:
        work()
    else:
        threading.Thread(target=work, daemon=True).start()


@bp.post("/contact")
@limiter.limit("3 per minute; 20 per day")
def send_message():
    data = ContactIn.model_validate(json_body())
    if data.website:
        return jsonify(REPLY), 202  # robot: același răspuns, dar nu salvăm nimic
    message = {
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "message": data.message,
        "status": "new",
        "created_at": datetime.now(timezone.utc),
    }
    get_db().messages.insert_one(message)
    _notify(message)
    return jsonify(REPLY), 202


def _id(message_id: str) -> ObjectId:
    try:
        return ObjectId(message_id)
    except (InvalidId, TypeError):
        abort(404, description="Mesajul nu există.")


def _public(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "name": doc.get("name", ""),
        "email": doc["email"],
        "phone": doc.get("phone", ""),
        "message": doc["message"],
        "status": doc["status"],
        "created_at": doc["created_at"].replace(tzinfo=timezone.utc).isoformat(),
    }


@bp.get("/admin/messages")
@admin_required
def list_messages():
    status = request.args.get("stare")
    query = {"status": status} if status in ("new", "read", "archived") else {"status": {"$ne": "archived"}}
    db = get_db()
    docs = db.messages.find(query).sort("created_at", -1).limit(500)
    return jsonify({"mesaje": [_public(d) for d in docs], "noi": db.messages.count_documents({"status": "new"})})


@bp.patch("/admin/messages/<message_id>")
@admin_required
def update_message(message_id: str):
    data = MessageStatusIn.model_validate(json_body())
    res = get_db().messages.update_one({"_id": _id(message_id)}, {"$set": {"status": data.status}})
    if not res.matched_count:
        abort(404, description="Mesajul nu există.")
    return jsonify({"status": data.status})


@bp.delete("/admin/messages/<message_id>")
@admin_required
def delete_message(message_id: str):
    if not get_db().messages.delete_one({"_id": _id(message_id)}).deleted_count:
        abort(404, description="Mesajul nu există.")
    return "", 204
