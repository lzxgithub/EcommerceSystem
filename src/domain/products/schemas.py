import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class ProductResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None
    price: Decimal
    stock: int
    category: str
    images: list[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductListResponse(BaseModel):
    items: list[ProductResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ProductSearchResponse(ProductListResponse):
    query: str
