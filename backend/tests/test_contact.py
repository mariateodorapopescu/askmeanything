from conftest import csrf


def outbox(app):
    return app.extensions.setdefault("outbox", [])


MESSAGE = {"name": "Ana", "email": "Ana@Exemplu.ro", "phone": "0722 000 000", "message": "Bună! Aș vrea o copertă pentru o carte."}


def test_message_is_saved_and_emailed_to_admin(client, app, db, admin):
    res = client.post("/api/contact", json=MESSAGE)
    assert res.status_code == 202
    saved = db.messages.find_one({"email": "ana@exemplu.ro"})
    assert saved["status"] == "new" and saved["message"].startswith("Bună")
    msg = outbox(app)[-1]
    assert msg["To"] == "admin@exemplu.ro"
    assert msg["Reply-To"] == "ana@exemplu.ro"
    assert "Ana" in msg["Subject"]


def test_honeypot_is_silently_ignored(client, db):
    res = client.post("/api/contact", json={**MESSAGE, "website": "http://spam.example"})
    assert res.status_code == 202
    assert db.messages.count_documents({}) == 0


def test_bad_input_is_rejected(client, db):
    assert client.post("/api/contact", json={**MESSAGE, "message": "scurt"}).status_code in (400, 422)
    assert client.post("/api/contact", json={**MESSAGE, "email": "nu-e-email"}).status_code in (400, 422)
    assert client.post("/api/contact", json={**MESSAGE, "name": "Ana\r\nBcc: toti@exemplu.ro"}).status_code in (400, 422)
    assert db.messages.count_documents({}) == 0


def test_unknown_fields_and_operators_are_rejected(client, db):
    assert client.post("/api/contact", json={**MESSAGE, "extra": 1}).status_code in (400, 422)
    assert client.post("/api/contact", json={**MESSAGE, "email": {"$ne": ""}}).status_code in (400, 422)
    assert db.messages.count_documents({}) == 0


def test_html_in_message_is_escaped_in_email(client, app, admin):
    client.post("/api/contact", json={**MESSAGE, "message": "<script>alert(1)</script> salut, ce faci?"})
    html = outbox(app)[-1].get_body(preferencelist=("html",)).get_content()
    assert "<script>" not in html and "&lt;script&gt;" in html


def test_admin_lists_marks_and_deletes(client, admin):
    client.post("/api/contact", json=MESSAGE)
    data = client.get("/api/admin/messages").get_json()
    assert data["noi"] == 1 and len(data["mesaje"]) == 1
    mid = data["mesaje"][0]["id"]
    assert client.patch(f"/api/admin/messages/{mid}", json={"status": "read"}, headers=csrf(client)).status_code == 200
    assert client.get("/api/admin/messages").get_json()["noi"] == 0
    assert client.delete(f"/api/admin/messages/{mid}", headers=csrf(client)).status_code == 204
    assert client.delete("/api/admin/messages/nu-e-id", headers=csrf(client)).status_code == 404


def test_messages_are_admin_only(client):
    client.post("/api/contact", json=MESSAGE)
    assert client.get("/api/admin/messages").status_code == 401


def test_too_many_messages_are_blocked(client):
    codes = [client.post("/api/contact", json=MESSAGE).status_code for _ in range(4)]
    assert codes == [202, 202, 202, 429]
