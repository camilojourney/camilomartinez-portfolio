"""
Tests for what the backend keeps public, what it locks and what it no longer serves.
"""

import pytest
from fastapi.testclient import TestClient

from app.config.database import get_db_session
from app.config.settings import settings
from app.main import app
from tests.conftest import ADMIN_KEY

LOCKED = [
    ("POST", "/api/ai/chat/completion"),
    ("POST", "/api/ai/chat/query"),
    ("POST", "/api/ai/query"),
    ("GET", "/api/ai/chat/history"),
    ("POST", "/api/ai/embeddings/create"),
    ("POST", "/api/ai/embeddings/documents"),
    ("POST", "/api/ai/embeddings/search"),
    ("GET", "/api/ai/embeddings/stats"),
    ("GET", "/api/ai/health"),
    ("GET", "/api/system/health/detailed"),
]

DOCS = ["/docs", "/redoc", "/openapi.json"]

DELETED = [
    ("GET", "/api/ai/"),
    ("GET", "/api/analytics/"),
    ("GET", "/api/analytics/strain-data"),
    ("GET", "/api/analytics/monthly-strain"),
    ("GET", "/api/analytics/strain-recovery"),
    ("GET", "/api/analytics/workout-data"),
    ("GET", "/api/analytics/workout-times"),
    ("GET", "/api/analytics/view-data"),
    ("GET", "/api/integrations/"),
    ("GET", "/api/system/debug/rate-limit"),
    ("POST", "/api/system/debug/test-rate-limit"),
    ("POST", "/api/system/debug/create-bypass-token"),
    ("POST", "/api/tools/social-media-pipeline"),
    ("GET", "/api/tools/social-media-pipeline"),
]

PUBLIC = ["/", "/health", "/api/system/health", "/api/system/status"]


@pytest.fixture
def no_database(mock_db_session):
    """Stand in for the database, which the tests do not have."""
    app.dependency_overrides[get_db_session] = lambda: mock_db_session
    yield
    app.dependency_overrides.clear()


@pytest.mark.parametrize(("method", "path"), LOCKED)
def test_locked_endpoints_refuse_a_request_without_the_admin_key(client: TestClient, method: str, path: str):
    assert client.request(method, path, json={}).status_code == 401


@pytest.mark.parametrize(("method", "path"), LOCKED)
def test_locked_endpoints_refuse_a_wrong_key(client: TestClient, method: str, path: str):
    response = client.request(method, path, json={}, headers={"Authorization": "Bearer wrong"})
    assert response.status_code == 401


@pytest.mark.parametrize(("method", "path"), LOCKED)
@pytest.mark.parametrize("header", ["Authorization", "X-Admin-Token"])
def test_locked_endpoints_let_the_admin_key_through(
    client: TestClient, no_database, header: str, method: str, path: str
):
    """With the key the request reaches the endpoint: it may fail there, but not on the lock."""
    value = f"Bearer {ADMIN_KEY}" if header == "Authorization" else ADMIN_KEY
    response = client.request(method, path, json={}, headers={header: value})
    assert response.status_code not in (401, 403, 404, 503)


@pytest.mark.parametrize(("method", "path"), LOCKED)
def test_locked_endpoints_stay_shut_when_no_admin_key_is_configured(
    client: TestClient, monkeypatch, method: str, path: str
):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", None)
    monkeypatch.setattr(settings, "DEBUG", False)
    assert client.request(method, path, json={}).status_code == 503


@pytest.mark.parametrize("path", DOCS)
def test_the_api_docs_ask_for_a_login(client: TestClient, path: str):
    response = client.get(path)
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Basic"


@pytest.mark.parametrize("path", DOCS)
def test_the_api_docs_open_with_the_admin_key_as_password(client: TestClient, path: str):
    assert client.get(path, auth=("camilo", ADMIN_KEY)).status_code == 200
    assert client.get(path, auth=("camilo", "wrong")).status_code == 401


def test_the_api_description_lists_no_deleted_endpoint(admin_client: TestClient):
    paths = admin_client.get("/openapi.json").json()["paths"]
    for _, path in DELETED:
        assert path not in paths
    assert "/api/ai/health" in paths


@pytest.mark.parametrize(("method", "path"), DELETED)
def test_deleted_endpoints_are_gone(admin_client: TestClient, method: str, path: str):
    assert admin_client.request(method, path, json={}).status_code == 404


@pytest.mark.parametrize("path", PUBLIC)
def test_health_and_status_stay_public(client: TestClient, path: str):
    assert client.get(path).status_code == 200


def test_the_root_lists_only_the_routers_that_remain(client: TestClient):
    assert client.get("/").json()["endpoints"] == {
        "ai": "/api/ai",
        "ai_admin": "/api/v1/ai/admin",
        "system": "/api/system",
    }


def test_the_review_endpoints_remain_behind_the_admin_key(client: TestClient):
    assert client.get("/api/v1/ai/admin/pending-reviews").status_code == 401
