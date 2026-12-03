"""Încearcă atacurile obișnuite asupra API-ului care rulează și arată dacă sunt blocate.

Rulează (cu API-ul pornit):
    .venv/bin/python scripts/security_check.py                      # local, http://localhost:5000
    .venv/bin/python scripts/security_check.py http://localhost      # varianta Docker, prin Nginx
    AMA_KEY=ama_... .venv/bin/python scripts/security_check.py       # + testele care cer o cheie cu scriere
    .venv/bin/python scripts/security_check.py --rate                 # + ghicitul parolei (te blochează 1 minut la login)

Folosește doar biblioteca standard Python, deci nu trebuie instalat nimic.
Rulează-l DOAR pe serverul tău (local sau al tău). Pe site-urile altora e ilegal.
"""
import json
import os
import sys
import urllib.error
import urllib.request

BASE = next((a for a in sys.argv[1:] if a.startswith("http")), "http://localhost:5000").rstrip("/")
KEY = os.getenv("AMA_KEY", "")
results: list[tuple[bool, str, str]] = []


def call(method: str, path: str, body=None, headers: dict | None = None, raw: bytes | None = None):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("User-Agent", "security-check/1.0")
    if body is not None and raw is None:
        req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=15) as res:
            return res.status, res.read().decode(errors="replace"), dict(res.headers)
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode(errors="replace"), dict(err.headers)


def check(name: str, ok: bool, detail: str) -> None:
    results.append((ok, name, detail))
    print(f"{'BLOCAT ' if ok else 'PROBLEMĂ'}  {name}  ({detail})")


def bearer(key: str) -> dict:
    return {"Authorization": f"Bearer {key}"}


print(f"Testez {BASE}\n")

# 1. Injecție NoSQL la login: {"$ne": ""} ar însemna „orice parolă care nu e goală”.
status, _, _ = call("POST", "/api/auth/login", {"email": {"$ne": ""}, "password": {"$ne": ""}})
check("Injecție NoSQL la login ($ne)", status in (400, 422), f"răspuns {status}")

# 2. Același truc, dar în adresă: ?categorie[$ne]=x
status, _, _ = call("GET", "/api/posts?categorie[$ne]=x")
check("Injecție NoSQL în adresă", status in (400, 422), f"răspuns {status}")

# 3. „SQL injection” clasic (aici nu avem SQL, dar verificăm că nu trece nimic ciudat).
status, _, _ = call("POST", "/api/auth/login", {"email": "' OR 1=1 --", "password": "x"})
check("SQL injection clasic la login", status in (401, 422), f"răspuns {status}")

# 4. Căutare cu caractere speciale (regex, operatori): trebuie să răspundă normal, fără eroare 500.
status, _, _ = call("GET", "/api/posts?cauta=" + urllib.request.quote('.*"}); db.dropDatabase(); //'))
check("Căutare cu cod strecurat", status == 200, f"răspuns {status}")

# 5. Ieșirea din folderul cu poze: /uploads/../../app/config.py
status, body, _ = call("GET", "/uploads/..%2F..%2Fapp/config.py")
check("Ieșire din folderul de poze (path traversal)", status in (400, 404) and "JWT" not in body, f"răspuns {status}")

# 6. Pagini de admin fără cont / cu cheie inventată.
status, _, _ = call("GET", "/api/admin/posts")
check("Admin fără autentificare", status == 401, f"răspuns {status}")
status, _, _ = call("GET", "/api/admin/posts", headers=bearer("ama_inventata_de_un_atacator"))
check("Admin cu cheie API inventată", status == 401, f"răspuns {status}")

# 7. Câmpuri în plus la evenimente (ex. cineva vrea să bage IP-ul altcuiva).
status, _, _ = call("POST", "/api/events", {"type": "view", "path": "/", "ip": "1.2.3.4"})
check("Câmpuri nepermise (mass assignment)", status == 422, f"răspuns {status}")

# 8. Antetele de securitate.
_, _, headers = call("GET", "/api/health")
lower = {k.lower(): v for k, v in headers.items()}
missing = [h for h in ("x-content-type-options", "x-frame-options", "referrer-policy") if h not in lower]
check("Antete de securitate", not missing, "toate prezente" if not missing else f"lipsesc: {', '.join(missing)}")

# 9. Cerere uriașă (11 MB): serverul trebuie s-o refuze, nu să se blocheze.
status, _, _ = call("POST", "/api/events", raw=b"x" * (11 * 1024 * 1024), headers={"Content-Type": "application/json"})
check("Cerere prea mare (11 MB)", status == 413, f"răspuns {status}")

if KEY:
    print("\nCu cheia API (AMA_KEY):")
    # 10. XSS: o ciornă cu <script> și link javascript:. Serverul o salvează, dar HTML-ul trimis
    #     spre afișare e curățat. Rămâne ciornă, deci nu se publică și nu pleacă în newsletter.
    post = {
        "title": "Test securitate", "slug": "test-securitate-xss", "category": "blog", "excerpt": "test",
        "content": 'Text <script>alert(1)</script> [link](javascript:alert(1)) <img src=x onerror=alert(1)>',
        "status": "draft",
    }
    status, _, _ = call("POST", "/api/admin/posts", post, bearer(KEY))
    if status == 201:
        _, body, _ = call("GET", "/api/admin/posts/test-securitate-xss", headers=bearer(KEY))
        html = json.loads(body).get("content_html", "") if body.startswith("{") else ""
        bad = [p for p in ("<script", "javascript:", "onerror") if p in html]
        check("XSS în articol (script, javascript:, onerror)", not bad, "curățat" if not bad else f"a rămas: {bad}")
        call("DELETE", "/api/admin/posts/test-securitate-xss", headers=bearer(KEY))
    else:
        check("XSS în articol", False, f"n-am putut crea articolul de test ({status}); cheia are drept de scriere?")

    # 11. Câmpuri nepermise la articol: "views": 999999
    status, _, _ = call("POST", "/api/admin/posts", {**post, "slug": "test-securitate-views", "views": 999999}, bearer(KEY))
    check("Umflat vizualizările la creare", status == 422, f"răspuns {status}")

    # 12. Fișier deghizat în poză.
    boundary = "----check"
    raw = (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"imagine\"; filename=\"poza.png\"\r\n"
        f"Content-Type: image/png\r\n\r\n<?php system($_GET['c']); ?>\r\n--{boundary}--\r\n"
    ).encode()
    status, _, _ = call("POST", "/api/admin/uploads", raw=raw, headers={**bearer(KEY), "Content-Type": f"multipart/form-data; boundary={boundary}"})
    check("Fișier PHP deghizat în PNG", status == 400, f"răspuns {status}")
else:
    print("\n(Pentru XSS, câmpuri în plus și fișiere deghizate: rulează cu AMA_KEY=o cheie cu scriere.)")

if "--rate" in sys.argv:
    # 13. Ghicitul parolei: după câteva încercări, serverul trebuie să spună „ajunge” (429).
    codes = [call("POST", "/api/auth/login", {"email": "nimeni@exemplu.ro", "password": f"parola{i}"})[0] for i in range(8)]
    check("Ghicitul parolei (8 încercări)", 429 in codes, f"răspunsuri {codes}")

failed = [r for r in results if not r[0]]
print(f"\n{len(results) - len(failed)} din {len(results)} atacuri blocate.")
sys.exit(1 if failed else 0)
