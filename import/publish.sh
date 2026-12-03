#!/usr/bin/env bash
# Publică dintr-odată ciornele importate, FĂRĂ email către abonații newsletterului (altfel ar
# primi zeci de emailuri deodată). Alegi ciornele după cuvântul cheie:
#
#   AMA_KEY='ama_...' bash import/publish.sh            # laboratoarele (cuvântul cheie „laborator”)
#   AMA_KEY='ama_...' bash import/publish.sh uso        # doar laboratoarele USO
#   AMA_KEY='ama_...' bash import/publish.sh intrebari  # articolele Q & A
#
# Ciornele marcate „de-revizuit” sunt sărite: le citești și le publici tu din Articolele mele.
#   AMA_KEY='ama_...' AMA=http://localhost:5000 bash import/publish.sh
set -u
: "${AMA_KEY:?Pune cheia: AMA_KEY='ama_...' bash import/publish.sh}"
AMA="${AMA:-http://localhost}" SUBJECT="${1:-}" python3 - <<'PY'
import json, os, time, urllib.request

api, key, subject = os.environ["AMA"].rstrip("/"), os.environ["AMA_KEY"], os.environ["SUBJECT"].lower()
headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json", "User-Agent": "ama-publish"}

def call(method, path, body=None):
    req = urllib.request.Request(api + path, data=json.dumps(body).encode() if body else None, method=method, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as res:
        return json.load(res)

keyword = subject or "laborator"
posts = [p for p in call("GET", "/api/admin/posts")
         if p.get("status") == "draft" and keyword in p.get("keywords", [])
         and "de-revizuit" not in p.get("keywords", [])]
ok = 0
for p in posts:
    try:
        call("PATCH", f"/api/admin/posts/{p['slug']}/status", {"status": "published", "notify": False})
        ok += 1
        print("✓", p["title"])
    except Exception as err:  # noqa: BLE001
        print("✗", p["title"], err)
    time.sleep(0.2)
print(f"\nPublicate: {ok} din {len(posts)}")
PY
