import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class CreatePaymentIntentRequest(BaseModel):
    order_id: uuid.UUID
    currency: str = "usd"


class PaymentIntentResponse(BaseModel):
    payment_intent_id: str
    client_secret: str
    amount: Decimal
    currency: str


class ConfirmPaymentRequest(BaseModel):
    payment_intent_id: str


class ConfirmPaymentResponse(BaseModel):
    status: str
    order_id: uuid.UUID
    paid_at: datetime


class PaymentStatusResponse(BaseModel):
    id: uuid.UUID
    order_id: uuid.UUID
    stripe_payment_intent_id: str
    amount: Decimal
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class WebhookResponse(BaseModel):
    received: bool
