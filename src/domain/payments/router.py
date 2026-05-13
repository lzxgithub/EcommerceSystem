import uuid

from fastapi import APIRouter, Depends, Header, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from dependencies import get_current_user
from domain.auth.models import User
from domain.payments.schemas import (
    ConfirmPaymentRequest,
    ConfirmPaymentResponse,
    CreatePaymentIntentRequest,
    PaymentIntentResponse,
    PaymentStatusResponse,
    WebhookResponse,
)
from domain.payments.service import (
    confirm_payment,
    create_intent,
    get_payment_status,
    handle_webhook,
)
from infrastructure.database import get_db

router = APIRouter(prefix="/api/payments", tags=["payments"])


@router.post("/create-intent", response_model=PaymentIntentResponse, status_code=status.HTTP_201_CREATED)
async def create_payment_intent_endpoint(
    data: CreatePaymentIntentRequest,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    return await create_intent(db, payload["sub"], data)


@router.post("/confirm", response_model=ConfirmPaymentResponse)
async def confirm_payment_endpoint(
    data: ConfirmPaymentRequest,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    return await confirm_payment(db, payload["sub"], data.payment_intent_id)


@router.get("/{order_id}", response_model=PaymentStatusResponse)
async def get_payment(
    order_id: uuid.UUID,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    return await get_payment_status(db, str(order_id), payload["sub"])


@router.post("/webhook", response_model=WebhookResponse)
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(alias="stripe-signature"),
    db: AsyncSession = Depends(get_db),
):
    payload = await request.body()
    await handle_webhook(db, payload, stripe_signature)
    return WebhookResponse(received=True)
