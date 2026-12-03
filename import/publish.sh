#!/usr/bin/env bash
# Publică dintr-odată ciornele de laborator (cele cu cuvântul cheie „laborator”, adică cele
# importate cu upload.sh), FĂRĂ email către abonații newsletterului (altfel ar primi zeci de
# emailuri deodată).
#
#   AMA_KEY='ama_...' bash import/publish.sh            # toate, pe varianta Docker (http://localhost)
#   AMA_KEY='ama_...' bash import/publish.sh uso        # doar o materie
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

posts = [p for p in call("GET", "/api/admin/posts")
         if p.get("status") == "draft" and "laborator" in p.get("keywords", [])
         and (not subject or subject in p.get("keywords", []))]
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
