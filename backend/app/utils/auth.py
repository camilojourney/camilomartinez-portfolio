"""Authentication utilities for protected FastAPI endpoints."""

from __future__ import annotations

import secrets

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials

from app.config.settings import settings


def _extract_bearer_token(request: Request) -> str | None:
    auth_header = request.headers.get("Authorization")
    if not auth_header:
        return None

    parts = auth_header.split(" ", 1)
    if len(parts) != 2:
        return None

    scheme, token = parts
    if scheme.lower() != "bearer":
        return None

    token = token.strip()
    return token if token else None


def _get_expected_admin_tokens() -> list[str]:
    values = [
        settings.ADMIN_API_KEY,
        settings.CRON_SECRET,
    ]
    return [value.strip() for value in values if value and value.strip()]


def is_admin_token(candidate: str) -> bool:
    """Whether `candidate` is one of the configured admin keys."""
    return any(secrets.compare_digest(candidate, expected) for expected in _get_expected_admin_tokens())


async def verify_admin_request(request: Request) -> str:
    """
    FastAPI dependency for admin-only routes.

    Accepts:
    - Authorization: Bearer <ADMIN_API_KEY>
    - Authorization: Bearer <CRON_SECRET> (for existing automation compatibility)
    """
    expected_tokens = _get_expected_admin_tokens()
    if not expected_tokens:
        if settings.DEBUG:
            return "dev_admin"
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Admin authentication is not configured."
        )

    candidate = _extract_bearer_token(request) or request.headers.get("X-Admin-Token")
    if not candidate:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing admin authentication token."
        )

    if is_admin_token(candidate):
        return "admin_user"

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid admin authentication token."
    )


_docs_login = HTTPBasic(auto_error=False)


async def verify_docs_request(
    request: Request,
    credentials: HTTPBasicCredentials | None = Depends(_docs_login),
) -> str:
    """
    FastAPI dependency for the API docs, which are opened in a browser.

    Accepts a browser login with any user name and the admin key as the password,
    or the same headers as `verify_admin_request`.
    """
    if credentials and is_admin_token(credentials.password):
        return "admin_user"

    try:
        return await verify_admin_request(request)
    except HTTPException as exc:
        if exc.status_code != status.HTTP_401_UNAUTHORIZED:
            raise
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.detail,
            headers={"WWW-Authenticate": "Basic"},
        ) from exc
