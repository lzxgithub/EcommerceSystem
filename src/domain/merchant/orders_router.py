import uuid
from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from domain.merchant.dependencies import get_current_merchant
from domain.merchant.models import Merchant
from domain.orders.models import Order, OrderItem
from domain.products.models import Product
from infrastructure.database import get_db

router = APIRouter(prefix="/api/merchant/orders", tags=["merchant-orders"])


class MerchantOrderItemResponse(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    quantity: int
    unit_price: Decimal

    model_config = {"from_attributes": True}


class MerchantOrderResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    status: str
    total_amount: Decimal
    shipping_address: dict
    created_at: datetime
    paid_at: datetime | None
    items: list[MerchantOrderItemResponse]

    model_config = {"from_attributes": True}


class MerchantOrderListResponse(BaseModel):
    items: list[MerchantOrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


async def _enrich_order(db: AsyncSession, order: Order, merchant_product_ids: set[uuid.UUID]) -> MerchantOrderResponse:
    enriched_items: list[MerchantOrderItemResponse] = []
    for oi in order.items:
        if oi.product_id not in merchant_product_ids:
            continue
        product = await db.scalar(select(Product).where(Product.id == oi.product_id))
        product_name = product.name if product else str(oi.product_id)
        enriched_items.append(MerchantOrderItemResponse(
            id=oi.id,
            product_id=oi.product_id,
            product_name=product_name,
            quantity=oi.quantity,
            unit_price=Decimal(str(oi.unit_price)),
        ))
    return MerchantOrderResponse(
        id=order.id,
        user_id=order.user_id,
        status=order.status,
        total_amount=Decimal(str(order.total_amount)),
        shipping_address=order.shipping_address,
        created_at=order.created_at,
        paid_at=order.paid_at,
        items=enriched_items,
    )


@router.get("", response_model=MerchantOrderListResponse)
async def list_orders(
    page: int = 1,
    page_size: int = 20,
    status_filter: str | None = None,
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
    db: AsyncSession = Depends(get_db),
):
    merchant, _ = current_merchant

    # Products belonging to this merchant OR platform products (merchant_id is null)
    product_result = await db.scalars(
        select(Product.id).where(
            (Product.merchant_id == merchant.id) | (Product.merchant_id == None)  # noqa: E711
        )
    )
    visible_product_ids: set[uuid.UUID] = set(product_result.all())

    if not visible_product_ids:
        return MerchantOrderListResponse(items=[], total=0, page=page, page_size=page_size, total_pages=1)

    # Find orders that contain at least one visible product
    order_ids_result = await db.scalars(
        select(OrderItem.order_id)
        .where(OrderItem.product_id.in_(visible_product_ids))
        .distinct()
    )
    relevant_order_ids = list(order_ids_result.all())

    if not relevant_order_ids:
        return MerchantOrderListResponse(items=[], total=0, page=page, page_size=page_size, total_pages=1)

    query = select(Order).where(Order.id.in_(relevant_order_ids))
    if status_filter:
        query = query.where(Order.status == status_filter)
    query = query.order_by(Order.created_at.desc())

    total_result = await db.execute(query)
    all_orders = total_result.scalars().all()
    total = len(all_orders)

    offset = (page - 1) * page_size
    paginated = all_orders[offset: offset + page_size]

    enriched = [await _enrich_order(db, o, visible_product_ids) for o in paginated]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return MerchantOrderListResponse(
        items=enriched,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{order_id}", response_model=MerchantOrderResponse)
async def get_order(
    order_id: uuid.UUID,
    current_merchant: tuple[Merchant, dict] = Depends(get_current_merchant),
    db: AsyncSession = Depends(get_db),
):
    merchant, _ = current_merchant

    product_result = await db.scalars(
        select(Product.id).where(
            (Product.merchant_id == merchant.id) | (Product.merchant_id == None)  # noqa: E711
        )
    )
    visible_product_ids: set[uuid.UUID] = set(product_result.all())

    order = await db.scalar(select(Order).where(Order.id == order_id))
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Order not found", "code": "ORDER_NOT_FOUND"},
        )

    order_product_ids = {oi.product_id for oi in order.items}
    if not order_product_ids.intersection(visible_product_ids):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access forbidden", "code": "FORBIDDEN"},
        )

    return await _enrich_order(db, order, visible_product_ids)

