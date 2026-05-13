from datetime import datetime, timezone

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from dependencies import get_current_user
from domain.auth.models import User
from domain.auth.schemas import (
    AccessTokenResponse,
    ChangePasswordRequest,
    LoginRequest,
    RegisterRequest,
    RegisterResponse,
    TokenResponse,
    UpdateProfileRequest,
    UserProfileResponse,
)
from domain.auth.service import (
    change_password,
    login_user,
    logout_user,
    refresh_access_token,
    register_user,
)
from infrastructure.database import get_db
from infrastructure.security import decode_token

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
async def register(data: RegisterRequest, db: AsyncSession = Depends(get_db)):
    user = await register_user(db, data)
    return user


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, response: Response, db: AsyncSession = Depends(get_db)):
    tokens = await login_user(db, data)
    response.set_cookie(
        key="refresh_token",
        value=tokens["refresh_token"],
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=7 * 24 * 3600,
        path="/api/auth/refresh",
    )
    return tokens


@router.post("/refresh", response_model=AccessTokenResponse)
async def refresh(refresh_token: str | None = Cookie(default=None)):
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Refresh token missing", "code": "MISSING_TOKEN"},
        )
    return await refresh_access_token(refresh_token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    response: Response,
    current_user: tuple[User, dict] = Depends(get_current_user),
):
    _, payload = current_user
    await logout_user(payload)
    response.delete_cookie(key="refresh_token", path="/api/auth/refresh")


@router.put("/password", status_code=status.HTTP_200_OK)
async def update_password(
    data: ChangePasswordRequest,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    jti = payload["jti"]
    exp = payload["exp"]

    now = int(datetime.now(timezone.utc).timestamp())
    ttl = max(exp - now, 1)

    await change_password(db, user, data, [(jti, ttl)])
    return {"detail": "Password updated successfully"}


@router.get("/profile", response_model=UserProfileResponse)
async def get_profile(
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, _ = current_user
    await db.refresh(user)
    return user


@router.put("/profile", response_model=UserProfileResponse)
async def update_profile(
    data: UpdateProfileRequest,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, _ = current_user
    if data.name is not None:
        user.name = data.name
    if data.phone is not None:
        user.phone = data.phone
    if data.address is not None:
        user.address = data.address
    db.add(user)
    await db.flush()
    await db.refresh(user)
    return user
