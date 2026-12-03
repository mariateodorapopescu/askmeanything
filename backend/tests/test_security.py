"""Testele de securitate: login, sesiune, CSRF, injecții, XSS, antete."""
from conftest import ADMIN, csrf, post_payload


def test_login_wrong_password_gives_same_message(client):
    wrong_pass = client.post("/api/auth/login", json={**ADMIN, "password": "gresit"})
    no_user = client.post("/api/auth/login", json={"email": "nimeni@exemplu.ro", "password": "x"})
    assert wrong_pass.status_code == no_user.status_code == 401
    assert wrong_pass.get_json() == no_user.get_json()  # nu dezvăluim ce emailuri există


def test_login_sets_httponly_cookie(client):
    res = client.post("/api/auth/login", json=ADMIN)
    cookies = res.headers.getlist("Set-Cookie")
    access = next(c for c in cookies if c.startswith("access_token_cookie="))
    assert "HttpOnly" in access  # JavaScript-ul din pagină nu poate citi token-ul


def test_login_is_rate_limited(client):
    codes = [client.post("/api/auth/login", json={**ADMIN, "password": "gresit"}).status_code for _ in range(6)]
    assert codes[-1] == 429  # a șasea încercare într-un minut e refuzată


def test_nosql_injection_in_login_is_rejected(client):
    res = client.post("/api/auth/login", json={"email": {"$ne": ""}, "password": {"$ne": ""}})
    assert res.status_code == 400


def test_operator_keys_rejected_everywhere(admin):
    res = admin.post("/api/admin/posts", json={**post_payload(), "$where": "1"}, headers=csrf(admin))
    assert res.status_code == 400


def test_admin_routes_need_login(client):
    assert client.post("/api/admin/posts", json=post_payload()).status_code == 401
    assert client.get("/api/admin/posts").status_code == 401


def test_admin_routes_need_csrf_header(admin):
    res = admin.post("/api/admin/posts", json=post_payload())  # fără antetul X-CSRF-TOKEN
    assert res.status_code == 401


def test_reader_cannot_use_admin_routes(app, client, db):
    from werkzeug.security import generate_password_hash

    db.users.insert_one({"email": "cititor@exemplu.ro", "password_hash": generate_password_hash("parola-cititor"), "role": "reader"})
    client.post("/api/auth/login", json={"email": "cititor@exemplu.ro", "password": "parola-cititor"})
    assert client.post("/api/admin/posts", json=post_payload(), headers=csrf(client)).status_code == 403


def test_extra_fields_cannot_be_injected(admin):
    res = admin.post("/api/admin/posts", json={**post_payload(), "views": 999999}, headers=csrf(admin))
    assert res.status_code == 422  # nu poți să-ți umfli singur vizualizările


def test_xss_is_removed_from_content(admin, client):
    evil = "Text normal, destul de lung.\n\n<script>alert('xss')</script>\n\n[link](javascript:alert(1))"
    admin.post("/api/admin/posts", json=post_payload(content=evil), headers=csrf(admin))
    html = client.get("/api/posts/coronita-de-toamna").get_json()["content_html"]
    assert "<script" not in html
    assert "javascript:" not in html


def test_external_images_are_refused(admin):
    res = admin.post("/api/admin/posts", json=post_payload(image="https://site-dubios.ro/x.png"), headers=csrf(admin))
    assert res.status_code == 422


def test_security_headers(client):
    res = client.get("/api/health")
    assert res.headers["X-Content-Type-Options"] == "nosniff"
    assert res.headers["X-Frame-Options"] == "DENY"


def test_logout_removes_cookies(admin):
    res = admin.post("/api/auth/logout")
    assert any(c.startswith("access_token_cookie=;") for c in res.headers.getlist("Set-Cookie"))
