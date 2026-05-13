from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from domain.merchant.dependencies import get_current_merchant
from domain.merchant.models import Merchant
from domain.merchant.schemas import (
    MerchantLoginRequest,
    MerchantProfileResponse,
    MerchantRegisterRequest,
    MerchantRegisterResponse,
    MerchantTokenResponse,
    UpdateMerchantProfileRequest,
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


@router.get("/profile", response_model=MerchantProfileResponse)
async def get_profile(
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
    db: AsyncSession = Depends(get_db),
):
    merchant, _ = current_merchant
    await db.refresh(merchant)
    return merchant


@router.put("/profile", response_model=MerchantProfileResponse)
async def update_profile(
    data: UpdateMerchantProfileRequest,
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
    db: AsyncSession = Depends(get_db),
):
    merchant, _ = current_merchant
    if data.shop_name is not None:
        merchant.shop_name = data.shop_name
    if data.contact_name is not None:
        merchant.contact_name = data.contact_name
    if data.contact_phone is not None:
        merchant.contact_phone = data.contact_phone
    if data.contact_address is not None:
        merchant.contact_address = data.contact_address
    db.add(merchant)
    await db.flush()
    await db.refresh(merchant)
    return merchant
