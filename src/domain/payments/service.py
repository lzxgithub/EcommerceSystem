import uuid
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from domain.orders.models import Order
from domain.payments.models import Payment
from domain.payments.schemas import (
    ConfirmPaymentResponse,
    CreatePaymentIntentRequest,
    PaymentIntentResponse,
    PaymentStatusResponse,
)
from infrastructure.stripe_client import construct_webhook_event, create_payment_intent, retrieve_payment_intent


async def create_intent(
    db: AsyncSession, user_id: str, data: CreatePaymentIntentRequest
) -> PaymentIntentResponse:
    order = await db.scalar(select(Order).where(Order.id == data.order_id))
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Order not found", "code": "ORDER_NOT_FOUND"},
        )
    if str(order.user_id) != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access forbidden", "code": "FORBIDDEN"},
        )
    if order.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"detail": "Order is not in pending state", "code": "INVALID_ORDER_STATUS"},
        )

    existing_payment = await db.scalar(select(Payment).where(Payment.order_id == data.order_id))
    if existing_payment:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Payment intent already exists for this order", "code": "PAYMENT_ALREADY_EXISTS"},
        )

    amount_decimal = Decimal(str(order.total_amount))
    amount_cents = int(amount_decimal * 100)

    intent = await create_payment_intent(
        amount_cents=amount_cents,
        currency=data.currency,
        metadata={"order_id": str(data.order_id), "user_id": user_id},
    )

    payment = Payment(
        order_id=order.id,
        stripe_payment_intent_id=intent.id,
        amount=amount_decimal,
        status="pending",
    )
    db.add(payment)
    await db.flush()

    return PaymentIntentResponse(
        payment_intent_id=intent.id,
        client_secret=intent.client_secret,
        amount=amount_decimal,
        currency=data.currency,
    )


async def confirm_payment(db: AsyncSession, user_id: str, payment_intent_id: str) -> ConfirmPaymentResponse:
    payment = await db.scalar(
        select(Payment).where(Payment.stripe_payment_intent_id == payment_intent_id)
    )
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Payment not found", "code": "PAYMENT_NOT_FOUND"},
        )

    order = await db.scalar(select(Order).where(Order.id == payment.order_id))
    if not order or str(order.user_id) != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access forbidden", "code": "FORBIDDEN"},
        )

    intent = await retrieve_payment_intent(payment_intent_id)

    if intent.status == "succeeded":
        payment.status = "succeeded"
        paid_at = datetime.now(timezone.utc)
        order.status = "paid"
        order.paid_at = paid_at
        db.add(payment)
        db.add(order)
        await db.flush()
        return ConfirmPaymentResponse(status="succeeded", order_id=order.id, paid_at=paid_at)

    if intent.status in ("requires_payment_method", "canceled"):
        payment.status = "failed"
        db.add(payment)
        await db.flush()
        return ConfirmPaymentResponse(
            status="failed",
            order_id=order.id,
            paid_at=datetime.now(timezone.utc),
        )

    return ConfirmPaymentResponse(
        status=intent.status,
        order_id=order.id,
        paid_at=datetime.now(timezone.utc),
    )


async def get_payment_status(db: AsyncSession, order_id: str, user_id: str) -> PaymentStatusResponse:
    order_uuid = uuid.UUID(order_id)
    order = await db.scalar(select(Order).where(Order.id == order_uuid))
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Order not found", "code": "ORDER_NOT_FOUND"},
        )
    if str(order.user_id) != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access forbidden", "code": "FORBIDDEN"},
        )

    payment = await db.scalar(select(Payment).where(Payment.order_id == order_uuid))
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Payment not found", "code": "PAYMENT_NOT_FOUND"},
        )

    return PaymentStatusResponse.model_validate(payment)


async def handle_webhook(db: AsyncSession, payload: bytes, sig_header: str) -> None:
    try:
        event = construct_webhook_event(payload, sig_header)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"detail": "Invalid webhook signature", "code": "INVALID_SIGNATURE"},
        )

    if event.type == "payment_intent.succeeded":
        intent = event.data.object
        payment = await db.scalar(
            select(Payment).where(Payment.stripe_payment_intent_id == intent.id)
        )
        if payment and payment.status != "succeeded":
            payment.status = "succeeded"
            db.add(payment)
            order = await db.scalar(select(Order).where(Order.id == payment.order_id))
            if order and order.status == "pending":
                order.status = "paid"
                order.paid_at = datetime.now(timezone.utc)
                db.add(order)
            await db.flush()

    elif event.type == "payment_intent.payment_failed":
        intent = event.data.object
        payment = await db.scalar(
            select(Payment).where(Payment.stripe_payment_intent_id == intent.id)
        )
        if payment and payment.status == "pending":
            payment.status = "failed"
            db.add(payment)
            await db.flush()
