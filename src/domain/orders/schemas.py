import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class ShippingAddress(BaseModel):
    name: str
    phone: str
    address: str
    city: str
    zip: str


class OrderItemRequest(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(ge=1)


class CreateOrderRequest(BaseModel):
    items: list[OrderItemRequest] = Field(min_length=1)
    shipping_address: ShippingAddress


class OrderItemResponse(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    product_name: str | None = None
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
