"""Testele API-ului de articole și ale încărcării de imagini."""
from conftest import csrf, png_bytes, post_payload


def test_create_and_read_post(admin, client):
    res = admin.post("/api/admin/posts", json=post_payload(), headers=csrf(admin))
    assert res.status_code == 201
    assert res.get_json()["keywords"] == ["toamnă", "diy"]  # curățate: litere mici, fără dubluri
    post = client.get("/api/posts/coronita-de-toamna").get_json()
    assert post["title"] == "Coroniță de toamnă"
    assert "<p>" in post["content_html"]


def test_duplicate_slug_is_refused(admin):
    admin.post("/api/admin/posts", json=post_payload(), headers=csrf(admin))
    res = admin.post("/api/admin/posts", json=post_payload(), headers=csrf(admin))
    assert res.status_code == 409


def test_drafts_are_hidden_from_public(admin, client):
    admin.post("/api/admin/posts", json=post_payload(status="draft"), headers=csrf(admin))
    assert client.get("/api/posts/coronita-de-toamna").status_code == 404
    assert client.get("/api/posts").get_json()["total"] == 0


def test_list_is_paginated_and_has_no_full_content(admin, client):
    for i in range(10):
        admin.post("/api/admin/posts", json=post_payload(slug=f"articol-{i}", title=f"Articol {i}"), headers=csrf(admin))
    page = client.get("/api/posts?pagina=2&pe_pagina=4").get_json()
    assert page["total"] == 10 and page["pagini"] == 3 and len(page["articole"]) == 4
    assert "content" not in page["articole"][0]  # lista e mică: fără textul întreg


def test_page_size_is_capped(client):
    assert client.get("/api/posts?pe_pagina=100000").status_code == 422


def test_views_and_clicks_are_counted(admin, client, db):
    admin.post("/api/admin/posts", json=post_payload(), headers=csrf(admin))
    for _ in range(3):
        client.post("/api/posts/coronita-de-toamna/view")
    client.post("/api/posts/coronita-de-toamna/click")
    doc = db.posts.find_one({"slug": "coronita-de-toamna"})
    assert (doc["views"], doc["clicks"]) == (3, 1)


def test_edit_keeps_stats(admin, db):
    admin.post("/api/admin/posts", json=post_payload(), headers=csrf(admin))
    db.posts.update_one({"slug": "coronita-de-toamna"}, {"$set": {"views": 42}})
    res = admin.put("/api/admin/posts/coronita-de-toamna", json=post_payload(title="Titlu nou"), headers=csrf(admin))
    assert res.get_json()["title"] == "Titlu nou"
    assert db.posts.find_one({"slug": "coronita-de-toamna"})["views"] == 42


def test_public_list_can_be_cached(client):
    res = client.get("/api/posts")
    assert "no-cache" in res.headers["Cache-Control"] and "s-maxage=60" in res.headers["Cache-Control"]
    again = client.get("/api/posts", headers={"If-None-Match": res.headers["ETag"]})
    assert again.status_code == 304  # nimic nou: răspuns scurt, fără date


def test_upload_makes_small_webp_sizes(admin, client):
    res = admin.post(
        "/api/admin/uploads",
        data={"imagine": (png_bytes(), "poza.png")},
        headers=csrf(admin),
        content_type="multipart/form-data",
    )
    assert res.status_code == 201
    body = res.get_json()
    assert body["srcset"].count("w,") == 3  # 4 mărimi: 400, 800, 1200, 1600
    img = client.get(body["src"])
    assert img.status_code == 200 and img.mimetype == "image/webp"
    assert "immutable" in img.headers["Cache-Control"]


def test_upload_refuses_non_images(admin):
    import io

    res = admin.post(
        "/api/admin/uploads",
        data={"imagine": (io.BytesIO(b"<?php echo 'hack'; ?>"), "poza.png")},
        headers=csrf(admin),
        content_type="multipart/form-data",
    )
    assert res.status_code == 400


def test_server_cache_is_cleared_after_edit(admin, client):
    admin.post("/api/admin/posts", json=post_payload(), headers=csrf(admin))
    assert client.get("/api/posts/coronita-de-toamna").get_json()["title"] == "Coroniță de toamnă"  # intră în cache
    admin.put("/api/admin/posts/coronita-de-toamna", json=post_payload(title="Titlu schimbat"), headers=csrf(admin))
    assert client.get("/api/posts/coronita-de-toamna").get_json()["title"] == "Titlu schimbat"  # nu rămâne cel vechi


def test_publish_and_unpublish(admin, client):
    admin.post("/api/admin/posts", json=post_payload(status="draft"), headers=csrf(admin))
    assert client.get("/api/posts/coronita-de-toamna").status_code == 404
    res = admin.patch("/api/admin/posts/coronita-de-toamna/status", json={"status": "published"}, headers=csrf(admin))
    assert res.status_code == 200 and res.get_json()["status"] == "published"
    assert client.get("/api/posts/coronita-de-toamna").status_code == 200
    admin.patch("/api/admin/posts/coronita-de-toamna/status", json={"status": "draft"}, headers=csrf(admin))
    assert client.get("/api/posts/coronita-de-toamna").status_code == 404
    assert admin.patch("/api/admin/posts/coronita-de-toamna/status", json={"status": "sters"}, headers=csrf(admin)).status_code == 422


def test_status_change_needs_csrf(admin):
    admin.post("/api/admin/posts", json=post_payload(status="draft"), headers=csrf(admin))
    assert admin.patch("/api/admin/posts/coronita-de-toamna/status", json={"status": "published"}).status_code == 401
