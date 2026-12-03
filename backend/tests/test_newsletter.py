import re

from conftest import csrf, post_payload


def outbox(app):
    return app.extensions.setdefault("outbox", [])


def token_from(msg) -> str:
    """Scoate token-ul din linkul din email (varianta text)."""
    text = msg.get_body(preferencelist=("plain",)).get_content()
    return re.search(r"token=([\w-]+)", text).group(1)


def subscribe_and_confirm(client, app, email="cititor@exemplu.ro") -> None:
    client.post("/api/newsletter/subscribe", json={"email": email})
    res = client.post("/api/newsletter/confirm", json={"token": token_from(outbox(app)[-1])})
    assert res.status_code == 200


def test_subscribe_sends_confirmation_and_needs_click(client, app, db):
    res = client.post("/api/newsletter/subscribe", json={"email": "Cititor@Exemplu.ro"})
    assert res.status_code == 202
    sub = db.subscribers.find_one({"email": "cititor@exemplu.ro"})
    assert sub["status"] == "pending"
    assert "token_hash" in sub and "token" not in sub  # în bază stă doar amprenta
    msg = outbox(app)[-1]
    assert msg["To"] == "cititor@exemplu.ro" and "Confirmă" in msg["Subject"]
    client.post("/api/newsletter/confirm", json={"token": token_from(msg)})
    assert db.subscribers.find_one({"email": "cititor@exemplu.ro"})["status"] == "active"


def test_same_reply_for_existing_subscriber(client, app):
    subscribe_and_confirm(client, app)
    sent = len(outbox(app))
    res = client.post("/api/newsletter/subscribe", json={"email": "cititor@exemplu.ro"})
    assert res.status_code == 202 and len(outbox(app)) == sent  # nimic nou, același răspuns


def test_honeypot_and_bad_email(client, app, db):
    client.post("/api/newsletter/subscribe", json={"email": "robot@exemplu.ro", "website": "spam.ro"})
    assert db.subscribers.count_documents({}) == 0 and not outbox(app)
    assert client.post("/api/newsletter/subscribe", json={"email": "nu-e-email"}).status_code == 422
    assert client.post("/api/newsletter/subscribe", json={"email": {"$ne": ""}}).status_code == 400


def test_wrong_token_is_refused(client):
    assert client.post("/api/newsletter/confirm", json={"token": "x" * 40}).status_code == 400


def test_new_post_is_sent_once_to_active_subscribers(admin, app, db):
    subscribe_and_confirm(admin, app, "activ@exemplu.ro")
    admin.post("/api/newsletter/subscribe", json={"email": "neconfirmat@exemplu.ro"})
    before = len(outbox(app))

    admin.post("/api/admin/posts", json=post_payload(), headers=csrf(admin))
    sent = outbox(app)[before:]
    assert [m["To"] for m in sent] == ["activ@exemplu.ro"]
    assert sent[0]["List-Unsubscribe-Post"] == "List-Unsubscribe=One-Click"
    assert "utm_source=newsletter" in sent[0].get_body(preferencelist=("plain",)).get_content()

    # O editare a aceluiași articol nu mai trimite nimic.
    admin.put("/api/admin/posts/coronita-de-toamna", json=post_payload(title="Alt titlu"), headers=csrf(admin))
    assert len(outbox(app)) == before + 1


def test_draft_is_sent_when_published(admin, app):
    subscribe_and_confirm(admin, app)
    before = len(outbox(app))
    admin.post("/api/admin/posts", json=post_payload(status="draft"), headers=csrf(admin))
    assert len(outbox(app)) == before
    admin.put("/api/admin/posts/coronita-de-toamna", json=post_payload(status="published"), headers=csrf(admin))
    assert len(outbox(app)) == before + 1


def test_unsubscribe_with_reason_and_stats(admin, app, db):
    subscribe_and_confirm(admin, app)
    admin.post("/api/admin/posts", json=post_payload(), headers=csrf(admin))
    token = token_from(outbox(app)[-1])  # linkul de dezabonare din emailul cu articolul
    res = admin.post("/api/newsletter/unsubscribe", json={"token": token, "reason": "prea-multe"})
    assert res.status_code == 200
    assert db.subscribers.find_one({})["status"] == "unsubscribed"
    stats = admin.get("/api/admin/newsletter").get_json()
    assert stats["unsubscribed"] == 1 and stats["reasons"] == {"prea-multe": 1}


def test_stats_need_admin(client):
    assert client.get("/api/admin/newsletter").status_code == 401


def test_publish_without_newsletter(admin, app):
    subscribe_and_confirm(admin, app)
    admin.post("/api/admin/posts", json=post_payload(status="draft"), headers=csrf(admin))
    before = len(outbox(app))
    res = admin.patch("/api/admin/posts/coronita-de-toamna/status", json={"status": "published", "notify": False}, headers=csrf(admin))
    assert res.status_code == 200 and len(outbox(app)) == before
    admin.patch("/api/admin/posts/coronita-de-toamna/status", json={"status": "draft"}, headers=csrf(admin))
    admin.patch("/api/admin/posts/coronita-de-toamna/status", json={"status": "published"}, headers=csrf(admin))
    assert len(outbox(app)) == before  # nici la a doua publicare
