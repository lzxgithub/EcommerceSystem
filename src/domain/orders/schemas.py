import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class ShippingAddress(BaseModel):
    street: str
    city: str
    state: str
    postal_code: str
    country: str


class OrderItemRequest(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(ge=1)


class CreateOrderRequest(BaseModel):
    items: list[OrderItemRequest] = Field(min_length=1)
    shipping_address: ShippingAddress


class OrderItemResponse(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    quantity: int
    unit_price: Decimal

    model_config = {"from_attributes": True}


class OrderResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    status: str
    total_amount: Decimal
    shipping_address: dict
    created_at: datetime
    paid_at: datetime | None
    items: list[OrderItemResponse]

    model_config = {"from_attributes": True}
