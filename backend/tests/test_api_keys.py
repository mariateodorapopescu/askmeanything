from conftest import csrf, post_payload


def new_key(admin, scope="write") -> str:
    res = admin.post("/api/admin/keys", json={"name": "script", "scope": scope}, headers=csrf(admin))
    assert res.status_code == 201
    return res.get_json()["key"]


def bearer(key: str) -> dict:
    return {"Authorization": f"Bearer {key}"}


def test_write_key_can_publish_without_cookies(admin, app, db):
    key = new_key(admin)
    assert key.startswith("ama_") and db.api_keys.find_one({})["hash"] != key  # în bază doar amprenta
    robot = app.test_client()  # alt „program”, fără cookie-uri
    res = robot.post("/api/admin/posts", json=post_payload(), headers=bearer(key))
    assert res.status_code == 201
    assert robot.patch("/api/admin/posts/coronita-de-toamna/status", json={"status": "draft"}, headers=bearer(key)).status_code == 200
    assert db.api_keys.find_one({})["last_used_at"] is not None


def test_read_key_cannot_write(admin, app):
    key = new_key(admin, "read")
    robot = app.test_client()
    assert robot.get("/api/admin/posts", headers=bearer(key)).status_code == 200
    assert robot.get("/api/admin/stats", headers=bearer(key)).status_code == 200
    assert robot.post("/api/admin/posts", json=post_payload(), headers=bearer(key)).status_code == 403


def test_revoked_and_fake_keys_fail(admin, app):
    key = new_key(admin)
    key_id = admin.get("/api/admin/keys").get_json()[0]["id"]
    assert "key" not in admin.get("/api/admin/keys").get_json()[0]  # cheia nu se mai arată niciodată
    assert admin.delete(f"/api/admin/keys/{key_id}", headers=csrf(admin)).status_code == 204
    robot = app.test_client()
    assert robot.get("/api/admin/posts", headers=bearer(key)).status_code == 401
    assert robot.get("/api/admin/posts", headers=bearer("ama_inventata")).status_code == 401


def test_keys_cannot_manage_keys(admin, app):
    key = new_key(admin)
    robot = app.test_client()
    assert robot.post("/api/admin/keys", json={"name": "alta", "scope": "write"}, headers=bearer(key)).status_code == 401
