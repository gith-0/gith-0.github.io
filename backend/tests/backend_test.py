"""Backend API tests for Architectural Portfolio CMS."""
import io
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # Try reading from frontend/.env
    env_path = "/app/frontend/.env"
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
                    break

API = f"{BASE_URL}/api"
ADMIN_EMAIL = "admin@studio.com"
ADMIN_PASSWORD = "studio2026"


@pytest.fixture(scope="session")
def s():
    return requests.Session()


@pytest.fixture(scope="session")
def token(s):
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data and "user" in data
    assert data["user"]["email"] == ADMIN_EMAIL
    assert data["user"]["role"] == "admin"
    # Cookie set
    assert "access_token" in s.cookies or any(c.name == "access_token" for c in s.cookies)
    return data["token"]


@pytest.fixture(scope="session")
def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


# ---------------- Public endpoints ----------------
class TestPublic:
    def test_projects_list_has_six(self, s):
        r = s.get(f"{API}/projects")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 6, f"Expected at least 6 seeded projects, got {len(data)}"
        # Check shape
        p = data[0]
        for k in ["id", "title", "category", "location", "year", "thumbnail", "hero_image", "gallery"]:
            assert k in p
        # Gallery should be normalized to list of {url, caption} for ALL projects (incl. legacy seeded ones)
        for proj in data:
            assert isinstance(proj["gallery"], list)
            for item in proj["gallery"]:
                assert isinstance(item, dict), f"Gallery item not dict in project {proj['id']}: {item}"
                assert "url" in item and "caption" in item
                assert isinstance(item["url"], str)
                assert isinstance(item["caption"], str)

    def test_project_detail_valid(self, s):
        r = s.get(f"{API}/projects")
        pid = r.json()[0]["id"]
        r2 = s.get(f"{API}/projects/{pid}")
        assert r2.status_code == 200
        assert r2.json()["id"] == pid

    def test_project_detail_invalid_returns_404(self, s):
        r = s.get(f"{API}/projects/000000000000000000000000")
        assert r.status_code == 404
        r2 = s.get(f"{API}/projects/not-a-valid-id")
        assert r2.status_code == 404

    def test_contact_singleton(self, s):
        r = s.get(f"{API}/contact")
        assert r.status_code == 200
        d = r.json()
        for k in ["architect_name", "email", "phone", "instagram", "linkedin", "behance", "skills", "photo_url"]:
            assert k in d, f"Missing key {k} in contact response"
        assert isinstance(d["skills"], list)
        assert isinstance(d["photo_url"], str)

    def test_portfolio_file(self, s):
        r = s.get(f"{API}/portfolio-file")
        assert r.status_code == 200
        d = r.json()
        assert "url" in d and "name" in d


# ---------------- Auth ----------------
class TestAuth:
    def test_login_wrong_password(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_me_without_token(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_with_token(self, auth_headers):
        r = requests.get(f"{API}/auth/me", headers=auth_headers)
        assert r.status_code == 200
        d = r.json()
        assert d["email"] == ADMIN_EMAIL
        assert d["role"] == "admin"


# ---------------- Projects CRUD (admin) ----------------
class TestProjectsCRUD:
    def test_create_requires_auth(self):
        r = requests.post(f"{API}/projects", json={"title": "TEST_X", "category": "Residential"})
        assert r.status_code == 401

    def test_create_update_delete(self, auth_headers):
        # Create
        payload = {"title": "TEST_Project_Alpha", "category": "Residential",
                   "location": "Test City", "year": "2026", "status": "Concept"}
        r = requests.post(f"{API}/projects", json=payload, headers=auth_headers)
        assert r.status_code == 200, r.text
        created = r.json()
        assert created["title"] == "TEST_Project_Alpha"
        assert "id" in created
        pid = created["id"]

        # GET to verify persistence
        g = requests.get(f"{API}/projects/{pid}")
        assert g.status_code == 200
        assert g.json()["title"] == "TEST_Project_Alpha"

        # Update
        upd = {**payload, "title": "TEST_Project_Alpha_Updated"}
        u = requests.put(f"{API}/projects/{pid}", json=upd, headers=auth_headers)
        assert u.status_code == 200
        assert u.json()["title"] == "TEST_Project_Alpha_Updated"

        # Verify
        g2 = requests.get(f"{API}/projects/{pid}")
        assert g2.json()["title"] == "TEST_Project_Alpha_Updated"

        # Delete
        d = requests.delete(f"{API}/projects/{pid}", headers=auth_headers)
        assert d.status_code == 200

        # Verify removal
        g3 = requests.get(f"{API}/projects/{pid}")
        assert g3.status_code == 404


# ---------------- Upload ----------------
class TestUpload:
    def test_upload_requires_auth(self):
        files = {"file": ("t.png", b"\x89PNG\r\n\x1a\n", "image/png")}
        r = requests.post(f"{API}/upload", files=files)
        assert r.status_code == 401

    def test_upload_image_and_reachable(self, auth_headers):
        # Minimal PNG bytes
        png = (b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
               b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\rIDATx\x9cc\x00\x01"
               b"\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82")
        files = {"file": ("test_image.png", io.BytesIO(png), "image/png")}
        r = requests.post(f"{API}/upload", files=files, headers=auth_headers)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["kind"] == "image"
        assert d["url"].startswith("/uploads/")
        # Reachable
        full = f"{BASE_URL}{d['url']}"
        rr = requests.get(full)
        assert rr.status_code == 200, f"Uploaded file not reachable: {full}"


# ---------------- Contact / Portfolio singletons (admin) ----------------
class TestSingletons:
    def test_contact_requires_auth(self):
        r = requests.put(f"{API}/contact", json={"architect_name": "X"})
        assert r.status_code == 401

    def test_update_contact(self, auth_headers, s):
        current = s.get(f"{API}/contact").json()
        new_phone = current.get("phone", "") + " TEST"
        payload = {**current, "phone": new_phone}
        # Remove unknown keys if any (_id should not appear since get_contact pops it)
        payload.pop("_id", None)
        r = requests.put(f"{API}/contact", json=payload, headers=auth_headers)
        assert r.status_code == 200, r.text
        # Verify persisted
        g = s.get(f"{API}/contact").json()
        assert g["phone"] == new_phone
        # Restore
        payload["phone"] = current.get("phone", "")
        requests.put(f"{API}/contact", json=payload, headers=auth_headers)

    def test_update_portfolio_file(self, auth_headers, s):
        payload = {"url": "/uploads/test_pf.pdf", "name": "TEST_portfolio.pdf"}
        r = requests.put(f"{API}/portfolio-file", json=payload, headers=auth_headers)
        assert r.status_code == 200
        g = s.get(f"{API}/portfolio-file").json()
        assert g["url"] == "/uploads/test_pf.pdf"
        assert g["name"] == "TEST_portfolio.pdf"

# ---------------- Gallery Captions ----------------
class TestGalleryCaptions:
    """Per-image gallery caption tests."""

    def test_all_seeded_projects_normalized(self, s):
        r = s.get(f"{API}/projects")
        assert r.status_code == 200
        for proj in r.json():
            assert isinstance(proj["gallery"], list)
            for item in proj["gallery"]:
                assert isinstance(item, dict)
                assert "url" in item and "caption" in item
                assert isinstance(item["caption"], str)

    def test_create_with_mixed_gallery(self, auth_headers):
        """POST with mixed legacy-string and object gallery normalizes correctly."""
        payload = {
            "title": "TEST_GalleryCaption",
            "category": "Test",
            "gallery": [
                "/uploads/leg.jpg",
                {"url": "/uploads/obj.jpg", "caption": "Concrete detail"},
            ],
        }
        r = requests.post(f"{API}/projects", json=payload, headers=auth_headers)
        assert r.status_code == 200, r.text
        created = r.json()
        pid = created["id"]
        try:
            gal = created["gallery"]
            assert len(gal) == 2
            assert gal[0] == {"url": "/uploads/leg.jpg", "caption": ""}
            assert gal[1] == {"url": "/uploads/obj.jpg", "caption": "Concrete detail"}

            # Persistence via GET
            g = requests.get(f"{API}/projects/{pid}").json()
            assert g["gallery"][0] == {"url": "/uploads/leg.jpg", "caption": ""}
            assert g["gallery"][1] == {"url": "/uploads/obj.jpg", "caption": "Concrete detail"}

            # PUT to set and update captions
            upd = {**payload, "gallery": [
                {"url": "/uploads/leg.jpg", "caption": "Legacy now captioned"},
                {"url": "/uploads/obj.jpg", "caption": "Updated caption"},
            ]}
            u = requests.put(f"{API}/projects/{pid}", json=upd, headers=auth_headers)
            assert u.status_code == 200
            g2 = requests.get(f"{API}/projects/{pid}").json()
            assert g2["gallery"][0]["caption"] == "Legacy now captioned"
            assert g2["gallery"][1]["caption"] == "Updated caption"

            # Clear one caption (set to '')
            upd2 = {**upd, "gallery": [
                {"url": "/uploads/leg.jpg", "caption": ""},
                {"url": "/uploads/obj.jpg", "caption": "Updated caption"},
            ]}
            u2 = requests.put(f"{API}/projects/{pid}", json=upd2, headers=auth_headers)
            assert u2.status_code == 200
            g3 = requests.get(f"{API}/projects/{pid}").json()
            assert g3["gallery"][0]["caption"] == ""
            assert g3["gallery"][1]["caption"] == "Updated caption"
        finally:
            # Cleanup
            requests.delete(f"{API}/projects/{pid}", headers=auth_headers)
            assert requests.get(f"{API}/projects/{pid}").status_code == 404


    def test_contact_photo_url_roundtrip(self, auth_headers, s):
        """PUT /api/contact with photo_url persists and is returned by GET."""
        current = s.get(f"{API}/contact").json()
        current.pop("_id", None)
        original_photo = current.get("photo_url", "")

        # Set photo_url
        payload = {**current, "photo_url": "/uploads/test.jpg"}
        r = requests.put(f"{API}/contact", json=payload, headers=auth_headers)
        assert r.status_code == 200, r.text
        assert r.json().get("photo_url") == "/uploads/test.jpg"

        # GET verifies persistence
        g = s.get(f"{API}/contact").json()
        assert g.get("photo_url") == "/uploads/test.jpg"

        # Clear it (and verify empty roundtrip too)
        payload["photo_url"] = ""
        r2 = requests.put(f"{API}/contact", json=payload, headers=auth_headers)
        assert r2.status_code == 200
        g2 = s.get(f"{API}/contact").json()
        assert g2.get("photo_url") == ""

        # Restore original
        payload["photo_url"] = original_photo
        requests.put(f"{API}/contact", json=payload, headers=auth_headers)
