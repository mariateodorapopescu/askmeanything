from conftest import csrf, post_payload

UA = {"User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile Safari"}


def send(client, **event):
    return client.post("/api/events", json={"type": "view", "path": "/", **event}, headers=UA)


def test_event_is_stored_without_personal_data(client, db):
    assert send(client, referrer="https://www.google.ro/search?q=x", landing=True).status_code == 204
    doc = db.events.find_one({})
    assert doc["source"] == "Google" and doc["device"] == "telefon" and doc["landing"]
    assert not {"ip", "ua", "user_agent", "referrer"} & set(doc)  # nici IP, nici adresa întreagă


def test_utm_wins_and_bots_are_ignored(client, db):
    send(client, referrer="https://l.instagram.com/", utm_source="Instagram", utm_campaign="Lansare")
    client.post("/api/events", json={"type": "view", "path": "/"}, headers={"User-Agent": "Googlebot/2.1"})
    docs = list(db.events.find({}))
    assert len(docs) == 1 and docs[0]["source"] == "Instagram" and docs[0]["campaign"] == "lansare"


def test_bad_events_are_refused(client):
    assert send(client, type="cumparare").status_code == 422
    assert send(client, path="https://alt-site.ro").status_code == 422
    assert client.post("/api/events", json={"type": "view", "path": "/", "ip": "1.2.3.4"}, headers=UA).status_code == 422


def test_stats_for_admin(admin, client):
    admin.post("/api/admin/posts", json=post_payload(), headers=csrf(admin))
    send(client, path="/blog/coronita-de-toamna", slug="coronita-de-toamna", landing=True, utm_source="newsletter")
    send(client, path="/blog", landing=False)
    client.post("/api/events", json={"type": "click", "path": "/blog", "slug": "coronita-de-toamna"}, headers=UA)
    stats = admin.get("/api/admin/stats?zile=7").get_json()
    assert stats["totals"]["views"] == 2 and stats["totals"]["visits"] == 1 and stats["totals"]["clicks"] == 1
    assert stats["posts"][0]["title"] == "Coroniță de toamnă" and stats["posts"][0]["clicks"] == 1
    assert stats["sources"] == [{"name": "Newsletter", "n": 1}]
    assert len(stats["series"]) == 7 and stats["series"][-1]["n"] == 2
    assert stats["categories"] == [{"name": "school", "n": 1}]


def test_stats_need_admin(client):
    assert client.get("/api/admin/stats").status_code == 401
