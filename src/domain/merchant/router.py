from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from domain.merchant.dependencies import get_current_merchant
from domain.merchant.models import Merchant
from domain.merchant.schemas import (
    MerchantLoginRequest,
    MerchantRegisterRequest,
    MerchantRegisterResponse,
    MerchantTokenResponse,
)
from domain.merchant.service import login_merchant, logout_merchant, register_merchant
from infrastructure.database import get_db

router = APIRouter(prefix="/api/merchant/auth", tags=["merchant-auth"])


@router.post("/register", response_model=MerchantRegisterResponse, status_code=status.HTTP_201_CREATED)
async def register(data: MerchantRegisterRequest, db: AsyncSession = Depends(get_db)):
    merchant = await register_merchant(db, data)
    return merchant


@router.post("/login", response_model=MerchantTokenResponse)
async def login(data: MerchantLoginRequest, db: AsyncSession = Depends(get_db)):
    return await login_merchant(db, data)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
):
    _, payload = current_merchant
    await logout_merchant(payload)
