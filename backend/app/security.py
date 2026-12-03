"""Protecții comune împotriva atacurilor.

1. Injecție NoSQL: MongoDB nu folosește SQL, dar are „operatori” ($gt, $ne, $where...).
   Dacă cineva trimite {"email": {"$ne": ""}} în loc de un text, o interogare naivă
   ar găsi ORICE utilizator. Ne apărăm în două feluri:
   - Pydantic verifică tipul fiecărui câmp (emailul trebuie să fie text, nu obiect);
   - reject_operators() refuză orice cheie care începe cu „$” sau conține „.”.
2. XSS (cod JavaScript strecurat în pagină): conținutul articolelor e curățat cu nh3,
   care păstrează doar etichetele HTML sigure.
3. Antete de securitate: îi spun browserului ce are voie să încarce și de unde.
"""
from typing import Any

import markdown as md
import nh3
from flask import Flask, Response, abort, request

# Etichetele HTML permise în articole (orice altceva, inclusiv <script>, e scos).
ALLOWED_TAGS = {
    "p", "br", "hr", "h2", "h3", "h4", "strong", "em", "b", "i", "u", "s", "blockquote",
    "ul", "ol", "li", "a", "img", "figure", "figcaption", "code", "pre",
    "table", "thead", "tbody", "tr", "th", "td",  # tabelele din Markdown (| a | b |)
}
ALLOWED_ATTRIBUTES = {"a": {"href", "title"}, "img": {"src", "alt", "title", "width", "height", "loading"}}


def reject_operators(value: Any, path: str = "") -> None:
    """Oprește cererea (400) dacă datele conțin chei de tip operator Mongo."""
    if isinstance(value, dict):
        for key, inner in value.items():
            if not isinstance(key, str) or key.startswith("$") or "." in key:
                abort(400, description=f"Câmp nepermis: {path}{key}")
            reject_operators(inner, f"{path}{key}.")
    elif isinstance(value, list):
        for item in value:
            reject_operators(item, path)


def json_body() -> dict:
    """Citește JSON-ul cererii, sigur: trebuie să fie un obiect și fără operatori."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400, description="Trimite un obiect JSON.")
    reject_operators(data)
    return data


def render_markdown(text: str) -> str:
    """Markdown → HTML curat. nh3 scoate tot ce nu e în lista albă de mai sus."""
    html = md.markdown(text, extensions=["extra", "sane_lists"])
    return nh3.clean(
        html,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRIBUTES,
        url_schemes={"http", "https", "mailto"},  # fără „javascript:” în linkuri
        link_rel="noopener noreferrer",
    )


def init_security_headers(app: Flask) -> None:
    @app.after_request
    def set_headers(response: Response) -> Response:
        response.headers.setdefault("X-Content-Type-Options", "nosniff")  # nu „ghici” tipul fișierelor
        response.headers.setdefault("X-Frame-Options", "DENY")  # site-ul nu poate fi pus în iframe (clickjacking)
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        # API-ul răspunde doar cu date, nu cu pagini: nimic nu are voie să ruleze din el.
        response.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
        if app.config["JWT_COOKIE_SECURE"]:
            # HSTS: browserul folosește doar HTTPS pentru site, timp de un an.
            response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        return response
