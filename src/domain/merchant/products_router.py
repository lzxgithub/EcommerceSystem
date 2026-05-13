import math
import uuid
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from domain.merchant.dependencies import get_current_merchant
from domain.merchant.models import Merchant
from domain.products.models import Product
from domain.products.schemas import ProductListResponse, ProductResponse
from infrastructure.database import get_db

router = APIRouter(prefix="/api/merchant/products", tags=["merchant-products"])


class ProductCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = None
    price: Decimal = Field(gt=0, decimal_places=2)
    stock: int = Field(ge=0)
    category: str = Field(min_length=1, max_length=100)
    images: list[str] = Field(default_factory=list)


class ProductUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    price: Decimal | None = Field(default=None, gt=0, decimal_places=2)
    stock: int | None = Field(default=None, ge=0)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    images: list[str] | None = None
    is_active: bool | None = None


@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
async def create_product(
    data: ProductCreateRequest,
    db: AsyncSession = Depends(get_db),
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
):
    merchant, _ = current_merchant
    product = Product(
        merchant_id=merchant.id,
        name=data.name,
        description=data.description,
        price=data.price,
        stock=data.stock,
        category=data.category,
        images=data.images,
    )
    db.add(product)
    await db.flush()
    await db.refresh(product)
    return ProductResponse.model_validate(product)


@router.get("", response_model=ProductListResponse)
async def list_products(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    q: str | None = Query(default=None),
    category: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
):
    merchant, _ = current_merchant
    query = select(Product).where(Product.merchant_id == merchant.id)

    if q:
        pattern = f"%{q}%"
        query = query.where(
            (Product.name.ilike(pattern)) | (Product.description.ilike(pattern))
        )
    if category:
        query = query.where(Product.category == category)

    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query) or 0

    offset = (page - 1) * page_size
    items_result = await db.scalars(
        query.order_by(Product.created_at.desc()).offset(offset).limit(page_size)
    )
    items = list(items_result.all())
    total_pages = math.ceil(total / page_size) if total > 0 else 1

    return ProductListResponse(
        items=[ProductResponse.model_validate(p) for p in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
):
    merchant, _ = current_merchant
    product = await db.scalar(
        select(Product).where(Product.id == product_id, Product.merchant_id == merchant.id)
    )
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Product not found", "code": "PRODUCT_NOT_FOUND"},
        )
    return ProductResponse.model_validate(product)


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: uuid.UUID,
    data: ProductUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
):
    merchant, _ = current_merchant
    product = await db.scalar(
        select(Product).where(Product.id == product_id, Product.merchant_id == merchant.id)
    )
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Product not found", "code": "PRODUCT_NOT_FOUND"},
        )

    if data.name is not None:
        product.name = data.name
    if data.description is not None:
        product.description = data.description
    if data.price is not None:
        product.price = data.price
    if data.stock is not None:
        product.stock = data.stock
    if data.category is not None:
        product.category = data.category
    if data.images is not None:
        product.images = data.images
    if data.is_active is not None:
        product.is_active = data.is_active

    db.add(product)
    await db.flush()
    await db.refresh(product)
    return ProductResponse.model_validate(product)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_product(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
):
    merchant, _ = current_merchant
    product = await db.scalar(
        select(Product).where(Product.id == product_id, Product.merchant_id == merchant.id)
    )
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Product not found", "code": "PRODUCT_NOT_FOUND"},
        )
    product.is_active = False
    db.add(product)
