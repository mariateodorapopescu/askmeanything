"""Cheile API, pentru acces din programe (curl, Postman, scripturi).

  GET    /api/admin/keys          lista cheilor (fără cheia în sine: o vezi o singură dată, la creare)
  POST   /api/admin/keys          {name, scope: "read"|"write"} → cheie nouă
  DELETE /api/admin/keys/<id>     revocă o cheie (nu mai merge de acum încolo)

Se gestionează doar din browser, cu sesiunea ta, nu cu o altă cheie.
"""
import secrets
from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from flask import Blueprint, abort, jsonify
from flask_jwt_extended import get_jwt_identity

from ..auth_utils import API_KEY_PREFIX, hash_key, session_admin_required
from ..db import get_db
from ..extensions import limiter
from ..schemas import ApiKeyIn
from ..security import json_body

bp = Blueprint("api_keys", __name__)
MAX_KEYS = 20


def _public(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "scope": doc["scope"],
        "start": doc["start"],
        "created_at": doc["created_at"].isoformat(),
        "last_used_at": doc["last_used_at"].isoformat() if doc.get("last_used_at") else None,
        "revoked": doc.get("revoked_at") is not None,
    }


@bp.get("/admin/keys")
@session_admin_required
def list_keys():
    docs = get_db().api_keys.find({}).sort("created_at", -1)
    return jsonify([_public(d) for d in docs])


@bp.post("/admin/keys")
@session_admin_required
@limiter.limit("10 per hour")
def create_key():
    data = ApiKeyIn.model_validate(json_body())
    db = get_db()
    if db.api_keys.count_documents({"revoked_at": None}) >= MAX_KEYS:
        abort(400, description=f"Ai deja {MAX_KEYS} chei active. Revocă una întâi.")
    key = API_KEY_PREFIX + secrets.token_urlsafe(32)
    doc = {
        "name": data.name,
        "scope": data.scope,
        "hash": hash_key(key),  # în bază doar amprenta; cheia întreagă n-o mai vede nimeni
        "start": key[:12],  # începutul, ca s-o recunoști în listă
        "user_id": ObjectId(get_jwt_identity()),
        "created_at": datetime.now(timezone.utc),
        "last_used_at": None,
        "revoked_at": None,
    }
    db.api_keys.insert_one(doc)
    return jsonify({**_public(doc), "key": key}), 201


@bp.delete("/admin/keys/<key_id>")
@session_admin_required
def revoke_key(key_id: str):
    try:
        oid = ObjectId(key_id)
    except InvalidId:
        abort(404)
    result = get_db().api_keys.update_one({"_id": oid, "revoked_at": None}, {"$set": {"revoked_at": datetime.now(timezone.utc)}})
    if not result.modified_count:
        abort(404, description="Cheia nu există sau e deja revocată.")
    return ("", 204)
