import uuid
from decimal import Decimal

from pydantic import BaseModel, Field


class CartItemResponse(BaseModel):
    product_id: uuid.UUID
    product_name: str
    price: Decimal
    quantity: int
    image_url: str


class CartResponse(BaseModel):
    items: list[CartItemResponse]
    total_amount: Decimal


class UpsertCartItemRequest(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(ge=1)


class SyncCartRequest(BaseModel):
    items: list[UpsertCartItemRequest]
