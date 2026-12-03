"""API-ul newsletterului.

Public:
  POST /api/newsletter/subscribe    {email}          → trimite emailul de confirmare
  POST /api/newsletter/confirm      {token}          → abonarea devine activă
  POST /api/newsletter/unsubscribe  {token, reason}  → dezabonare, cu motivul (pentru statistici)
  POST /api/newsletter/one-click?token=...           → dezabonare dintr-un click (Gmail, Apple Mail)
Administrare:
  GET  /api/admin/newsletter                         → câți abonați, câți au plecat și de ce
"""
from flask import Blueprint, abort, jsonify, request

from .. import newsletter
from ..auth_utils import admin_required
from ..extensions import limiter
from ..schemas import SubscribeIn, TokenIn, UnsubscribeIn
from ..security import json_body

bp = Blueprint("newsletter", __name__)

# Același răspuns indiferent dacă adresa era deja abonată: așa nimeni nu poate afla
# cine e pe listă încercând adrese la rând.
SUBSCRIBE_REPLY = {"message": "Ți-am trimis un email. Apasă linkul din el ca să confirmi abonarea."}


@bp.post("/newsletter/subscribe")
@limiter.limit("5 per minute; 30 per hour")
def subscribe():
    data = SubscribeIn.model_validate(json_body())
    if data.website:
        # Câmpul „website” e ascuns pe site: doar roboții îl completează. Le răspundem
        # la fel, ca să nu-și dea seama, dar nu facem nimic.
        return jsonify(SUBSCRIBE_REPLY), 202
    newsletter.subscribe(data.email, data.source)
    return jsonify(SUBSCRIBE_REPLY), 202


@bp.post("/newsletter/confirm")
@limiter.limit("20 per minute")
def confirm():
    data = TokenIn.model_validate(json_body())
    if not newsletter.confirm(data.token):
        abort(400, description="Linkul nu mai este valabil. Abonează-te din nou de pe site.")
    return jsonify({"message": "Abonarea e confirmată."})


@bp.post("/newsletter/unsubscribe")
@limiter.limit("20 per minute")
def unsubscribe():
    data = UnsubscribeIn.model_validate(json_body())
    if not newsletter.unsubscribe(data.token, data.reason, data.comment):
        abort(400, description="Linkul nu este valabil.")
    return jsonify({"message": "Te-am scos de pe listă."})


@bp.post("/newsletter/one-click")
@limiter.limit("20 per minute")
def one_click():
    token = request.args.get("token", "")
    if not 20 <= len(token) <= 100:
        abort(400)
    newsletter.unsubscribe(token, "one-click")
    return ("", 204)


@bp.get("/admin/newsletter")
@admin_required
def admin_stats():
    return jsonify(newsletter.stats())
