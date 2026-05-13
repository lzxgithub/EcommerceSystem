import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class CreatePaymentRequest(BaseModel):
    order_id: uuid.UUID
    payment_method: str  # "wechat" | "alipay" | "bank_card"


class PaymentResponse(BaseModel):
    id: uuid.UUID
    order_id: uuid.UUID
    payment_method: str
    mock_transaction_id: str
    amount: Decimal
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ConfirmPaymentRequest(BaseModel):
    payment_id: uuid.UUID


class ConfirmPaymentResponse(BaseModel):
    status: str
    order_id: uuid.UUID
    paid_at: datetime
