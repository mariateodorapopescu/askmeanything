from conftest import csrf


def test_save_and_reset_page_text(admin, client):
    assert client.get("/api/content").get_json() == {}
    res = admin.put("/api/admin/content", json={"values": [{"key": "about.intro.heading", "value": "  Salut!  "}]}, headers=csrf(admin))
    assert res.status_code == 200 and res.get_json() == {"about.intro.heading": "Salut!"}
    assert client.get("/api/content").get_json() == {"about.intro.heading": "Salut!"}
    admin.put("/api/admin/content", json={"values": [{"key": "about.intro.heading", "value": ""}]}, headers=csrf(admin))
    assert client.get("/api/content").get_json() == {}  # gol = înapoi la implicit


def test_content_needs_admin_and_valid_keys(admin, client):
    assert client.put("/api/admin/content", json={"values": [{"key": "a.b", "value": "x"}]}).status_code == 401
    assert admin.put("/api/admin/content", json={"values": [{"key": "$where", "value": "x"}]}, headers=csrf(admin)).status_code == 422
    assert admin.put("/api/admin/content", json={"values": [{"key": "Nu E Cheie", "value": "x"}]}, headers=csrf(admin)).status_code == 422
    assert admin.put("/api/admin/content", json={"values": [{"key": "a.b", "value": "x" * 5001}]}, headers=csrf(admin)).status_code == 422
