"""API tests against a real Postgres (aether_test), real storage and the real worker."""

from __future__ import annotations

import uuid
from collections.abc import Callable

from fastapi.testclient import TestClient

from tests.conftest import VISUAL_IDENTITY, AuthHeaders
from workers.worker import Worker

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


def test_health(client: TestClient) -> None:
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "service": "aether-api", "version": "0.1.0"}
    assert r.headers["x-request-id"]


def test_ready_degraded_without_worker_then_ready(client: TestClient, worker: Worker) -> None:
    body = client.get("/health/ready").json()
    assert body["status"] == "degraded"
    assert body["checks"]["database"]["ok"] and body["checks"]["pgvector"]["ok"]
    assert body["checks"]["migrations"] == {"ok": True, "detail": "0002"}
    assert body["checks"]["renderer"]["ok"] is True
    assert body["checks"]["worker"]["ok"] is False
    worker.heartbeat()
    r = client.get("/health/ready")
    assert r.status_code == 200, r.json()


def test_error_shape_and_request_id(client: TestClient) -> None:
    r = client.get("/api/v1/auth/me", headers={"X-Request-ID": "req-123"})
    assert r.status_code == 401
    assert r.json() == {
        "error": {
            "code": "unauthenticated",
            "message": "authentication required",
            "request_id": "req-123",
        }
    }
    r = client.post("/api/v1/auth/register", json={"email": "nope"})
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "validation_error"


def test_register_login_cookie_logout(client: TestClient) -> None:
    creds = {"email": "Ada@Example.test", "password": "long enough pw"}
    assert client.post("/api/v1/auth/register", json=creds).status_code == 201
    dup = client.post("/api/v1/auth/register", json={**creds, "email": "ada@example.test"})
    assert dup.status_code == 409
    assert (
        client.post("/api/v1/auth/login", json={**creds, "password": "wrong password"}).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/login", json={"email": "x@y.z", "password": "whatever12"}
        ).status_code
        == 401
    )
    r = client.post("/api/v1/auth/login", json=creds)
    assert r.status_code == 200
    cookie = r.headers["set-cookie"]
    assert "HttpOnly" in cookie and "SameSite=lax" in cookie
    assert client.get("/api/v1/auth/me").json()["email"] == "Ada@Example.test"  # via cookie
    assert client.post("/api/v1/auth/logout").status_code == 204
    assert client.get("/api/v1/auth/me").status_code == 401


def test_short_password_rejected(client: TestClient) -> None:
    r = client.post("/api/v1/auth/register", json={"email": "a@b.c", "password": "short"})
    assert r.status_code == 422


def test_profile_versions_are_immutable_and_corrections_create_versions(
    client: TestClient, brand_setup: Callable[[], tuple[AuthHeaders, str, str]]
) -> None:
    h, _, brand_id = brand_setup()
    p1 = client.get(f"/api/v1/brands/{brand_id}/profile", headers=h).json()
    assert p1["version"] == 1
    assert p1["tokens"]["colors"]["brand.primary"] == "#3E6B5C"
    assert p1["tokens"]["fonts"]["display"] == {"family": "Fraunces", "weight": 700}
    facts = {f["attribute_key"]: f for f in p1["profile"]["facts"]}
    assert facts["visual_identity.color_roles.primary"]["source_type"] == "user_answer"
    assert facts["visual_identity.color_roles.primary"]["confirmation_status"] == "confirmed"

    new_vi = {
        **VISUAL_IDENTITY,
        "color_roles": {**VISUAL_IDENTITY["color_roles"], "primary": "#1d4ed8"},
    }
    p2 = client.patch(
        f"/api/v1/brands/{brand_id}/profile", headers=h, json={"visual_identity": new_vi}
    ).json()
    assert p2["version"] == 2
    assert p2["profile"]["visual_identity"]["color_roles"]["primary"] == "#1D4ED8"
    facts2 = {f["attribute_key"]: f for f in p2["profile"]["facts"]}
    # unchanged fact carried over (same id); changed fact re-recorded in v2
    assert (
        facts2["visual_identity.color_roles.text"]["fact_id"]
        == facts["visual_identity.color_roles.text"]["fact_id"]
    )
    assert facts2["visual_identity.color_roles.primary"]["profile_version"] == 2
    versions = client.get(f"/api/v1/brands/{brand_id}/profile/versions", headers=h).json()
    assert [v["version"] for v in versions] == [1, 2]
    assert versions[0]["profile"]["visual_identity"]["color_roles"]["primary"] == "#3E6B5C"


def test_profile_rejects_unknown_font_and_warns_on_contrast(
    client: TestClient, brand_setup: Callable[[], tuple[AuthHeaders, str, str]]
) -> None:
    h, _, brand_id = brand_setup()
    bad = {
        **VISUAL_IDENTITY,
        "typography": [{"role": "display", "family": "Comic Sans", "weight": 400}],
    }
    r = client.patch(f"/api/v1/brands/{brand_id}/profile", headers=h, json={"visual_identity": bad})
    assert r.status_code == 422
    assert "not in the catalog" in r.json()["error"]["message"]
    low = {**VISUAL_IDENTITY, "color_roles": {**VISUAL_IDENTITY["color_roles"], "text": "#EEEEEE"}}
    r = client.patch(f"/api/v1/brands/{brand_id}/profile", headers=h, json={"visual_identity": low})
    assert r.status_code == 200
    assert any("contrast" in w for w in r.json()["warnings"])


def test_fonts_catalog_is_open_licence_only(client: TestClient) -> None:
    fonts = client.get("/api/v1/fonts").json()
    assert {"family": "Inter", "weights": [400, 700], "licence": "OFL-1.1"} in fonts
    assert all(f["licence"] == "OFL-1.1" for f in fonts)


def test_thin_path_generate_and_export_png(
    client: TestClient, worker: Worker, brand_setup: Callable[[], tuple[AuthHeaders, str, str]]
) -> None:
    """M0 walking skeleton at API level: brand -> profile v1 -> post -> compose -> export PNG."""
    h, _, brand_id = brand_setup()
    r = client.post(
        f"/api/v1/brands/{brand_id}/design-projects",
        headers=h,
        json={
            "format": "square",
            "message": {
                "headline": "Gentle care for reactive skin",
                "body": "Fragrance-free.",
                "call_to_action": "Shop now",
            },
        },
    )
    assert r.status_code == 201, r.text
    project = r.json()
    assert project["status"] == "draft" and project["document"] is None
    assert project["brief"]["profile_version"] == 1
    assert project["brief"]["canvas"] == {"width": 1080, "height": 1080}

    # Export before generating is a clear conflict, not a crash.
    assert (
        client.post(
            f"/api/v1/design-projects/{project['id']}/export", headers=h, json={"format": "png"}
        ).status_code
        == 409
    )

    job = client.post(f"/api/v1/design-projects/{project['id']}/generate", headers=h).json()
    assert job["kind"] == "design.compose" and job["status"] == "queued"
    assert worker.run_once()
    assert client.get(f"/api/v1/jobs/{job['id']}", headers=h).json()["status"] == "succeeded"

    project = client.get(f"/api/v1/design-projects/{project['id']}", headers=h).json()
    assert project["status"] == "ready"
    doc = project["document"]
    assert doc["version"] == 1
    assert doc["document"]["brand_profile_version"] == 1
    text_els = [e for e in doc["document"]["elements"] if e["type"] == "text"]
    assert {e["text"] for e in text_els} >= {
        "Gentle care for reactive skin",
        "Fragrance-free.",
        "Shop now",
        "Lumen Skin",
    }
    # Tokens only: no raw colours in the document.
    assert all("#" not in str(e.get("fill_token", "")) for e in doc["document"]["elements"])
    gen = doc["generation"]
    assert gen["seed"] is not None and gen["layout"] == "editorial_stack/1"
    assert gen["profile_version"] == 1 and gen["job_id"] == job["id"]

    export = client.post(
        f"/api/v1/design-projects/{project['id']}/export", headers=h, json={"format": "png"}
    ).json()
    assert export["status"] == "queued"
    assert worker.run_once()
    export = client.get(f"/api/v1/exports/{export['id']}", headers=h).json()
    assert export["status"] == "succeeded", export
    png = client.get(export["download_url"], headers=h)
    assert png.status_code == 200
    assert png.headers["content-type"] == "image/png"
    assert png.content.startswith(b"\x89PNG")
    width = int.from_bytes(png.content[16:20], "big")
    height = int.from_bytes(png.content[20:24], "big")
    assert (width, height) == (1080, 1080)


def test_export_svg_and_json(
    client: TestClient, worker: Worker, brand_setup: Callable[[], tuple[AuthHeaders, str, str]]
) -> None:
    h, _, brand_id = brand_setup()
    p = client.post(
        f"/api/v1/brands/{brand_id}/design-projects",
        headers=h,
        json={"format": "portrait", "message": {"headline": "Hello"}},
    ).json()
    client.post(f"/api/v1/design-projects/{p['id']}/generate", headers=h)
    worker.run_once()
    for fmt, marker in (("svg", b"<svg"), ("json", b'"document"')):
        e = client.post(
            f"/api/v1/design-projects/{p['id']}/export", headers=h, json={"format": fmt}
        ).json()
        worker.run_once()
        e = client.get(f"/api/v1/exports/{e['id']}", headers=h).json()
        body = client.get(e["download_url"], headers=h).content
        assert marker in body[:200]


def test_generate_idempotency_key(
    client: TestClient, brand_setup: Callable[[], tuple[AuthHeaders, str, str]]
) -> None:
    h, _, brand_id = brand_setup()
    p = client.post(
        f"/api/v1/brands/{brand_id}/design-projects",
        headers=h,
        json={"format": "square", "message": {"headline": "Hi"}},
    ).json()
    hk = {**h, "Idempotency-Key": "gen-1"}
    a = client.post(f"/api/v1/design-projects/{p['id']}/generate", headers=hk).json()
    b = client.post(f"/api/v1/design-projects/{p['id']}/generate", headers=hk).json()
    assert a["id"] == b["id"]


def test_asset_upload_signature_and_verify(
    client: TestClient, worker: Worker, make_user: Callable[[], AuthHeaders]
) -> None:
    h = make_user()
    ws = client.post("/api/v1/workspaces", json={"name": "W"}, headers=h).json()["id"]
    url = f"/api/v1/workspaces/{ws}/assets"
    spoofed = client.post(url, headers=h, files={"file": ("x.png", b"MZ\x90\x00", "image/png")})
    assert spoofed.status_code == 415
    assert (
        client.post(
            url, headers=h, files={"file": ("x.exe", b"MZ", "application/x-dos")}
        ).status_code
        == 415
    )
    assert (
        client.post(
            url, headers=h, files={"file": ("big.png", PNG + b"x" * 2048, "image/png")}
        ).status_code
        == 413
    )
    asset = client.post(url, headers=h, files={"file": ("a.png", PNG, "image/png")}).json()
    worker.run_once()
    assert (
        client.get(f"/api/v1/jobs/{asset['verify_job_id']}", headers=h).json()["status"]
        == "succeeded"
    )
    assert client.get(f"/api/v1/assets/{asset['id']}/content", headers=h).content == PNG


def test_tenant_isolation(
    client: TestClient,
    worker: Worker,
    make_user: Callable[[], AuthHeaders],
    brand_setup: Callable[[], tuple[AuthHeaders, str, str]],
) -> None:
    """User B can neither read nor write anything in user A's workspace; every probe is 404."""
    ha, ws_a, brand_a = brand_setup()
    p = client.post(
        f"/api/v1/brands/{brand_a}/design-projects",
        headers=ha,
        json={"format": "square", "message": {"headline": "Secret"}},
    ).json()
    job = client.post(f"/api/v1/design-projects/{p['id']}/generate", headers=ha).json()
    worker.run_once()
    export = client.post(
        f"/api/v1/design-projects/{p['id']}/export", headers=ha, json={"format": "png"}
    ).json()
    worker.run_once()
    asset = client.post(
        f"/api/v1/workspaces/{ws_a}/assets", headers=ha, files={"file": ("a.png", PNG, "image/png")}
    ).json()

    hb = make_user()
    ws_b = client.post("/api/v1/workspaces", json={"name": "B"}, headers=hb).json()["id"]
    reads = [
        f"/api/v1/workspaces/{ws_a}",
        f"/api/v1/workspaces/{ws_a}/brands",
        f"/api/v1/brands/{brand_a}",
        f"/api/v1/brands/{brand_a}/profile",
        f"/api/v1/brands/{brand_a}/profile/versions",
        f"/api/v1/brands/{brand_a}/design-projects",
        f"/api/v1/design-projects/{p['id']}",
        f"/api/v1/jobs/{job['id']}",
        f"/api/v1/exports/{export['id']}",
        f"/api/v1/exports/{export['id']}/download",
        f"/api/v1/assets/{asset['id']}",
        f"/api/v1/assets/{asset['id']}/content",
    ]
    for url in reads:
        r = client.get(url, headers=hb)
        assert r.status_code == 404, (url, r.status_code)
    writes = [
        ("post", "/api/v1/brands", {"workspace_id": ws_a, "name": "x"}),
        ("patch", f"/api/v1/brands/{brand_a}/profile", {"visual_identity": VISUAL_IDENTITY}),
        (
            "post",
            f"/api/v1/brands/{brand_a}/design-projects",
            {"format": "square", "message": {"headline": "x"}},
        ),
        ("post", f"/api/v1/design-projects/{p['id']}/generate", None),
        ("post", f"/api/v1/design-projects/{p['id']}/export", {"format": "png"}),
    ]
    for method, url, body in writes:
        r = getattr(client, method)(url, headers=hb, json=body)
        assert r.status_code == 404, (url, r.status_code)
    r = client.post(
        f"/api/v1/workspaces/{ws_a}/assets", headers=hb, files={"file": ("a.png", PNG, "image/png")}
    )
    assert r.status_code == 404
    # B only sees B's own workspace.
    assert [w["id"] for w in client.get("/api/v1/workspaces", headers=hb).json()] == [ws_b]
    # Unauthenticated: 401 everywhere.
    assert client.get(f"/api/v1/brands/{brand_a}").status_code == 401


def test_unknown_ids_are_404(client: TestClient, make_user: Callable[[], AuthHeaders]) -> None:
    h = make_user()
    for url in ("/api/v1/brands/", "/api/v1/design-projects/", "/api/v1/jobs/", "/api/v1/exports/"):
        assert client.get(url + str(uuid.uuid4()), headers=h).status_code == 404


def test_pagination_bounds(client: TestClient, make_user: Callable[[], AuthHeaders]) -> None:
    h = make_user()
    for i in range(3):
        client.post("/api/v1/workspaces", json={"name": f"W{i}"}, headers=h)
    assert len(client.get("/api/v1/workspaces?limit=2", headers=h).json()) == 2
    assert len(client.get("/api/v1/workspaces?limit=2&offset=2", headers=h).json()) == 1
    assert client.get("/api/v1/workspaces?limit=1000", headers=h).status_code == 422
