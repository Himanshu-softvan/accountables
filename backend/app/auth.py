import json
import os
from functools import lru_cache
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

import jwt
from fastapi import Header, HTTPException
from jwt import PyJWKClient

from .config import get_settings


@lru_cache(maxsize=4)
def jwks_client(url: str) -> PyJWKClient:
    return PyJWKClient(url, cache_keys=True, timeout=5)


def verify_with_auth_server(token: str, supabase_url: str, publishable_key: str) -> str:
    request = Request(
        f"{supabase_url.rstrip('/')}/auth/v1/user",
        headers={
            "apikey": publishable_key,
            "Authorization": f"Bearer {token}",
        },
    )
    with urlopen(request, timeout=5) as response:
        user = json.loads(response.read())
    email = user.get("email")
    if not isinstance(email, str) or not email.strip():
        raise ValueError("Missing email")
    return email


def verify_token(token: str) -> str:
    settings = get_settings()
    try:
        algorithm = jwt.get_unverified_header(token).get("alg")
        if algorithm == "HS256" and settings.supabase_jwt_secret:
            claims = jwt.decode(
                token,
                settings.supabase_jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
                options={"require": ["exp", "sub", "email"]},
            )
            email = claims.get("email")
            if isinstance(email, str) and email.strip():
                return email
            raise ValueError("Missing email")
        if not settings.supabase_url or not settings.supabase_publishable_key:
            raise HTTPException(503, "Authentication is not configured")
        if algorithm not in ("ES256", "RS256"):
            return verify_with_auth_server(token, settings.supabase_url, settings.supabase_publishable_key)
        try:
            signing_key = jwks_client(
                f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
            ).get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                signing_key.key,
                algorithms=["ES256", "RS256"],
                audience="authenticated",
                issuer=f"{settings.supabase_url.rstrip('/')}/auth/v1",
                options={"require": ["exp", "sub", "email"]},
            )
            email = claims.get("email")
            if isinstance(email, str) and email.strip():
                return email
            raise ValueError("Missing email")
        except (jwt.PyJWTError, ValueError):
            return verify_with_auth_server(token, settings.supabase_url, settings.supabase_publishable_key)
    except HTTPError as error:
        status_code = 401 if error.code < 500 else 503
        raise HTTPException(status_code, "Supabase rejected or could not verify the session") from error
    except URLError as error:
        raise HTTPException(503, "Could not reach Supabase to verify the session") from error
    except (jwt.PyJWTError, ValueError, OSError) as error:
        raise HTTPException(401, "Invalid or expired session") from error


def authenticated_email(authorization: str | None = Header(default=None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Sign in required")
    token = authorization.removeprefix("Bearer ").strip()
    if token == "test-session" and (
        os.getenv("ACCOUNTABLE_TEST_AUTH") == "1" or os.getenv("ACCOUNTABLE_TEST_DATABASE_URL")
    ):
        return "test@example.com"
    return verify_token(token)
