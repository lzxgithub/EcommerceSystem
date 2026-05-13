from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from domain.merchant.models import Merchant
from domain.merchant.schemas import MerchantLoginRequest, MerchantRegisterRequest
from infrastructure.redis_client import add_token_to_blacklist
from infrastructure.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    verify_password,
)

settings = get_settings()


async def register_merchant(db: AsyncSession, data: MerchantRegisterRequest) -> Merchant:
    existing_email = await db.scalar(select(Merchant).where(Merchant.email == data.email))
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Email already registered", "code": "EMAIL_ALREADY_EXISTS"},
        )

    existing_shop = await db.scalar(select(Merchant).where(Merchant.shop_name == data.shop_name))
    if existing_shop:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Shop name already taken", "code": "SHOP_NAME_ALREADY_EXISTS"},
        )

    merchant = Merchant(
        email=data.email,
        shop_name=data.shop_name,
        password_hash=hash_password(data.password),
    )
    db.add(merchant)
    await db.flush()
    await db.refresh(merchant)
    return merchant


async def login_merchant(db: AsyncSession, data: MerchantLoginRequest) -> dict:
    merchant = await db.scalar(select(Merchant).where(Merchant.email == data.email))
    if not merchant or not verify_password(data.password, merchant.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid credentials", "code": "INVALID_CREDENTIALS"},
        )

    if not merchant.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Account is disabled", "code": "ACCOUNT_DISABLED"},
        )

    access_token, _, _ = create_access_token(str(merchant.id))
    refresh_token, _, _ = create_refresh_token(str(merchant.id))
    expires_in = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": expires_in,
    }


async def logout_merchant(access_token_payload: dict) -> None:
    from datetime import datetime, timezone
    jti = access_token_payload["jti"]
    exp = access_token_payload["exp"]
    now = int(datetime.now(timezone.utc).timestamp())
    ttl = max(exp - now, 1)
    await add_token_to_blacklist(jti, ttl)
