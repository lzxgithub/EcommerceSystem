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
    CreatePaymentRequest,
    PaymentResponse,
)


async def create_payment(
    db: AsyncSession, user_id: str, data: CreatePaymentRequest
) -> PaymentResponse:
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

    existing = await db.scalar(select(Payment).where(Payment.order_id == data.order_id))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Payment already exists for this order", "code": "PAYMENT_ALREADY_EXISTS"},
        )

    payment = Payment(
        order_id=order.id,
        payment_method=data.payment_method,
        mock_transaction_id=str(uuid.uuid4()),
        amount=Decimal(str(order.total_amount)),
        status="pending",
    )
    db.add(payment)
    await db.flush()
    await db.refresh(payment)
    return PaymentResponse.model_validate(payment)


async def confirm_payment(
    db: AsyncSession, user_id: str, payment_id: uuid.UUID
) -> ConfirmPaymentResponse:
    payment = await db.scalar(select(Payment).where(Payment.id == payment_id))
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

    paid_at = datetime.now(timezone.utc)
    payment.status = "succeeded"
    order.status = "paid"
    order.paid_at = paid_at
    db.add(payment)
    db.add(order)
    await db.flush()
    return ConfirmPaymentResponse(status="succeeded", order_id=order.id, paid_at=paid_at)


async def get_payment_status(db: AsyncSession, order_id: str, user_id: str) -> PaymentResponse:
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
    return PaymentResponse.model_validate(payment)
