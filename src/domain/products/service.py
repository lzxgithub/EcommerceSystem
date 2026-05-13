import math
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from domain.products.models import Product
from domain.products.schemas import ProductListResponse, ProductResponse, ProductSearchResponse


async def list_products(
    db: AsyncSession,
    page: int,
    page_size: int,
    category: str | None,
    sort_by: str,
    sort_order: str,
    min_price: Decimal | None,
    max_price: Decimal | None,
) -> ProductListResponse:
    query = select(Product).where(Product.is_active == True)

    if category:
        query = query.where(Product.category == category)
    if min_price is not None:
        query = query.where(Product.price >= min_price)
    if max_price is not None:
        query = query.where(Product.price <= max_price)

    allowed_sort_fields = {"name", "price", "created_at", "stock"}
    if sort_by not in allowed_sort_fields:
        sort_by = "created_at"

    sort_column = getattr(Product, sort_by)
    if sort_order == "desc":
        sort_column = sort_column.desc()
    else:
        sort_column = sort_column.asc()

    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query) or 0

    offset = (page - 1) * page_size
    items_result = await db.scalars(query.order_by(sort_column).offset(offset).limit(page_size))
    items = list(items_result.all())

    total_pages = math.ceil(total / page_size) if total > 0 else 1

    return ProductListResponse(
        items=[ProductResponse.model_validate(p) for p in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


async def search_products(
    db: AsyncSession,
    q: str,
    page: int,
    page_size: int,
) -> ProductSearchResponse:
    pattern = f"%{q}%"
    query = select(Product).where(
        Product.is_active == True,
        (Product.name.ilike(pattern)) | (Product.description.ilike(pattern)),
    )

    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query) or 0

    offset = (page - 1) * page_size
    items_result = await db.scalars(query.offset(offset).limit(page_size))
    items = list(items_result.all())

    total_pages = math.ceil(total / page_size) if total > 0 else 1

    return ProductSearchResponse(
        items=[ProductResponse.model_validate(p) for p in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        query=q,
    )


async def get_product_by_id(db: AsyncSession, product_id: str) -> Product:
    product = await db.scalar(select(Product).where(Product.id == product_id, Product.is_active == True))
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Product not found", "code": "PRODUCT_NOT_FOUND"},
        )
    return product
