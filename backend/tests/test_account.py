import re

from conftest import ADMIN

NEW = {"email": "Cititoare@Exemplu.ro", "password": "o-parola-destul-de-lunga", "name": "Ana"}


def last_link(app, path: str) -> str:
    msg = app.extensions["outbox"][-1]
    text = msg.get_body(preferencelist=("plain",)).get_content()
    return re.search(rf"{path}\?token=([\w-]+)", text).group(1)


def test_register_needs_email_confirmation(client, app, db):
    assert client.post("/api/auth/register", json=NEW).status_code == 202
    user = db.users.find_one({"email": "cititoare@exemplu.ro"})
    assert user["role"] == "reader" and user["verified"] is False
    login = {"email": NEW["email"], "password": NEW["password"]}
    assert client.post("/api/auth/login", json=login).status_code == 403  # încă neconfirmat

    token = last_link(app, "/cont/confirmare")
    assert client.post("/api/auth/verify", json={"token": token}).status_code == 200
    assert client.post("/api/auth/verify", json={"token": token}).status_code == 400  # o singură dată
    assert client.post("/api/auth/login", json=login).status_code == 200


def test_register_existing_email_gives_same_reply(client, app, db):
    res = client.post("/api/auth/register", json={**NEW, "email": ADMIN["email"]})
    assert res.status_code == 202
    assert db.users.count_documents({"email": ADMIN["email"]}) == 1
    assert "deja" in app.extensions["outbox"][-1]["Subject"]  # proprietara adresei e anunțată pe email


def test_short_password_is_refused(client):
    assert client.post("/api/auth/register", json={**NEW, "password": "scurta"}).status_code == 422


def test_reset_password_flow(client, app):
    assert client.post("/api/auth/forgot", json={"email": ADMIN["email"]}).status_code == 202
    token = last_link(app, "/resetare-parola/noua")
    res = client.post("/api/auth/reset", json={"token": token, "password": "parola-noua-foarte-lunga"})
    assert res.status_code == 200
    assert "schimbată" in app.extensions["outbox"][-1]["Subject"]
    assert client.post("/api/auth/login", json=ADMIN).status_code == 401
    assert client.post("/api/auth/login", json={**ADMIN, "password": "parola-noua-foarte-lunga"}).status_code == 200
    # Linkul nu merge a doua oară.
    assert client.post("/api/auth/reset", json={"token": token, "password": "inca-o-parola-lunga"}).status_code == 400


def test_forgot_unknown_email_sends_nothing(client, app):
    res = client.post("/api/auth/forgot", json={"email": "nimeni@exemplu.ro"})
    assert res.status_code == 202 and not app.extensions.get("outbox")


def test_old_sessions_end_after_reset(client, app):
    client.post("/api/auth/login", json=ADMIN)
    assert client.get("/api/auth/me").status_code == 200
    client.post("/api/auth/forgot", json={"email": ADMIN["email"]})
    token = last_link(app, "/resetare-parola/noua")
    other = app.test_client()
    import time; time.sleep(1.1)  # iat e în secunde întregi
    other.post("/api/auth/reset", json={"token": token, "password": "parola-noua-foarte-lunga"})
    assert client.get("/api/auth/me").status_code == 401  # sesiunea veche e închisă
