from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from urllib.error import HTTPError

import jwt
import pytest
from app import auth
from app.main import app
from fastapi.testclient import TestClient


def test_api_rejects_unauthenticated_requests():
    response = TestClient(app).get("/api/organizations")
    assert response.status_code == 401


def test_auth_settings_endpoint_is_public_json():
    response = TestClient(app).get("/api/auth/config")
    assert response.status_code == 200
    assert set(response.json()) == {"url", "publishable_key"}


def test_test_identity_is_derived_from_the_verified_session():
    response = TestClient(app, headers={"Authorization": "Bearer test-session"}).post(
        "/api/organizations", json={"name": "Attributed Organization", "created_by": "spoof@example.com"}
    )
    assert response.status_code == 200
    assert response.json()["created_by"] == "test@example.com"
    assert response.json()["updated_by"] == "test@example.com"


def test_verifies_supabase_token_and_returns_its_email(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "test-publishable-key")
    monkeypatch.setattr(auth.jwt, "get_unverified_header", lambda token: {"alg": "ES256"})
    monkeypatch.setattr(
        auth,
        "jwks_client",
        lambda url: SimpleNamespace(get_signing_key_from_jwt=lambda token: SimpleNamespace(key="public-key")),
    )
    monkeypatch.setattr(auth.jwt, "decode", lambda *args, **kwargs: {"email": "verified@example.com"})
    assert auth.verify_token("valid-token") == "verified@example.com"


def test_rejects_invalid_supabase_token(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "test-publishable-key")
    monkeypatch.setattr(auth.jwt, "get_unverified_header", lambda token: {"alg": "ES256"})
    monkeypatch.setattr(
        auth,
        "jwks_client",
        lambda url: SimpleNamespace(get_signing_key_from_jwt=lambda token: SimpleNamespace(key="public-key")),
    )
    monkeypatch.setattr(
        auth.jwt, "decode", lambda *args, **kwargs: (_ for _ in ()).throw(jwt.InvalidTokenError("bad token"))
    )
    monkeypatch.setattr(
        auth,
        "urlopen",
        lambda request, timeout: (_ for _ in ()).throw(HTTPError(request.full_url, 401, "Unauthorized", None, None)),
    )
    with pytest.raises(Exception) as result:
        auth.verify_token("invalid-token")
    assert result.value.status_code == 401


def test_falls_back_to_supabase_when_local_jwks_verification_fails(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "test-publishable-key")
    monkeypatch.setattr(auth.jwt, "get_unverified_header", lambda token: {"alg": "ES256"})
    monkeypatch.setattr(
        auth,
        "jwks_client",
        lambda url: SimpleNamespace(get_signing_key_from_jwt=lambda token: SimpleNamespace(key="public-key")),
    )
    monkeypatch.setattr(
        auth.jwt, "decode", lambda *args, **kwargs: (_ for _ in ()).throw(jwt.InvalidTokenError("claim mismatch"))
    )

    class Response:
        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def read(self):
            return b'{"email":"confirmed@example.com"}'

    monkeypatch.setattr(auth, "urlopen", lambda request, timeout: Response())
    assert auth.verify_token("asymmetric-token") == "confirmed@example.com"


def test_verifies_legacy_hs256_token_with_supabase_user_endpoint(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "test-publishable-key")
    monkeypatch.setattr(auth.jwt, "get_unverified_header", lambda token: {"alg": "HS256"})

    class Response:
        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def read(self):
            return b'{"email":"legacy@example.com"}'

    def open_user(request, timeout):
        assert request.full_url == "https://project.supabase.co/auth/v1/user"
        assert request.get_header("Apikey") == "test-publishable-key"
        assert request.get_header("Authorization") == "Bearer legacy-token"
        assert timeout == 5
        return Response()

    monkeypatch.setattr(auth, "urlopen", open_user)
    assert auth.verify_token("legacy-token") == "legacy@example.com"


def test_verifies_hs256_token_locally_when_server_secret_is_configured(monkeypatch):
    secret = "test-only-server-secret-with-32-bytes"
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "test-publishable-key")
    monkeypatch.setenv("SUPABASE_JWT_SECRET", secret)
    token = jwt.encode(
        {
            "sub": "user-id",
            "aud": "authenticated",
            "email": "verified@example.com",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=1),
        },
        secret,
        algorithm="HS256",
    )
    monkeypatch.setattr(
        auth,
        "urlopen",
        lambda *_args, **_kwargs: (_ for _ in ()).throw(AssertionError("should verify locally")),
    )

    assert auth.verify_token(token) == "verified@example.com"


def test_rejects_hs256_token_when_supabase_rejects_it(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "test-publishable-key")
    monkeypatch.setattr(auth.jwt, "get_unverified_header", lambda token: {"alg": "HS256"})
    monkeypatch.setattr(
        auth,
        "urlopen",
        lambda request, timeout: (_ for _ in ()).throw(HTTPError(request.full_url, 401, "Unauthorized", None, None)),
    )
    with pytest.raises(Exception) as result:
        auth.verify_token("invalid-legacy-token")
    assert result.value.status_code == 401
