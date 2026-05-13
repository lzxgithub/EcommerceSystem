from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from domain.auth.models import User
from domain.auth.schemas import ChangePasswordRequest, LoginRequest, RegisterRequest
from infrastructure.redis_client import add_token_to_blacklist
from infrastructure.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)

settings = get_settings()


async def register_user(db: AsyncSession, data: RegisterRequest) -> User:
    existing_email = await db.scalar(select(User).where(User.email == data.email))
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Email already registered", "code": "EMAIL_ALREADY_EXISTS"},
        )

    existing_username = await db.scalar(select(User).where(User.username == data.username))
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Username already taken", "code": "USERNAME_ALREADY_EXISTS"},
        )

    user = User(
        email=data.email,
        username=data.username,
        password_hash=hash_password(data.password),
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)
    return user


async def login_user(db: AsyncSession, data: LoginRequest) -> dict:
    user = await db.scalar(select(User).where(User.email == data.email))
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid credentials", "code": "INVALID_CREDENTIALS"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Account is disabled", "code": "ACCOUNT_DISABLED"},
        )

    access_token, _, access_expire = create_access_token(str(user.id))
    refresh_token, _, _ = create_refresh_token(str(user.id))

    expires_in = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": expires_in,
    }


async def refresh_access_token(refresh_token: str) -> dict:
    try:
        payload = decode_token(refresh_token)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid refresh token", "code": "INVALID_TOKEN"},
        )

    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Token type mismatch", "code": "INVALID_TOKEN"},
        )

    user_id = payload["sub"]
    access_token, _, _ = create_access_token(user_id)
    expires_in = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": expires_in,
    }


async def logout_user(access_token_payload: dict) -> None:
    jti = access_token_payload["jti"]
    exp = access_token_payload["exp"]
    now = int(datetime.now(timezone.utc).timestamp())
    ttl = max(exp - now, 1)
    await add_token_to_blacklist(jti, ttl)


async def change_password(
    db: AsyncSession,
    user: User,
    data: ChangePasswordRequest,
    all_token_jtis: list[tuple[str, int]],
) -> None:
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"detail": "Current password is incorrect", "code": "WRONG_PASSWORD"},
        )

    user.password_hash = hash_password(data.new_password)
    db.add(user)

    for jti, ttl in all_token_jtis:
        await add_token_to_blacklist(jti, ttl)
