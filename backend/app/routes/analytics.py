"""Statistici.

  POST /api/events                 o vizită sau un click (trimis de site, fără date personale)
  GET  /api/admin/stats?zile=30    toate cifrele pentru pagina „Statistici” (doar admin)
"""
from flask import Blueprint, jsonify, request

from .. import analytics
from ..auth_utils import admin_required
from ..extensions import limiter
from ..schemas import EventIn
from ..security import json_body

bp = Blueprint("analytics", __name__)


@bp.post("/events")
@limiter.limit("120 per minute")
def event():
    analytics.record(EventIn.model_validate(json_body()).model_dump())
    return ("", 204)


@bp.get("/admin/stats")
@admin_required
def admin_stats():
    try:
        days = int(request.args.get("zile", 30))
    except ValueError:
        days = 30
    days = days if days in (7, 30, 90, 365) else 30
    return jsonify(analytics.stats(days))
