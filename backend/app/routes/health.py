"""O rută minimă care spune doar „serverul merge”.

Angular (prin proxy) o va putea apela la GET /api/health.
"""
from flask import Blueprint, jsonify

bp = Blueprint("health", __name__)


@bp.get("/health")
def health():
    return jsonify(status="ok")
