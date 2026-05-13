import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from dependencies import get_current_user
from domain.auth.models import User
from domain.payments.schemas import (
    ConfirmPaymentRequest,
    ConfirmPaymentResponse,
    CreatePaymentRequest,
    PaymentResponse,
)
from domain.payments.service import (
    confirm_payment,
    create_payment,
    get_payment_status,
)
from infrastructure.database import get_db

router = APIRouter(prefix="/api/payments", tags=["payments"])


@router.post("/create", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
async def create_payment_endpoint(
    data: CreatePaymentRequest,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    return await create_payment(db, payload["sub"], data)


@router.post("/confirm", response_model=ConfirmPaymentResponse)
async def confirm_payment_endpoint(
    data: ConfirmPaymentRequest,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    return await confirm_payment(db, payload["sub"], data.payment_id)


@router.get("/{order_id}", response_model=PaymentResponse)
async def get_payment(
    order_id: uuid.UUID,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    return await get_payment_status(db, str(order_id), payload["sub"])
