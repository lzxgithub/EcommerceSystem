import uuid
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from domain.orders.models import Order, OrderItem
from domain.orders.schemas import CreateOrderRequest
from domain.products.models import Product


async def create_order(db: AsyncSession, user_id: str, data: CreateOrderRequest) -> Order:
    product_ids = [item.product_id for item in data.items]

    locked_products_result = await db.scalars(
        select(Product)
        .where(Product.id.in_(product_ids), Product.is_active == True)
        .with_for_update()
    )
    locked_products = {str(p.id): p for p in locked_products_result.all()}

    for item in data.items:
        pid = str(item.product_id)
        if pid not in locked_products:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"detail": f"Product {pid} not found", "code": "PRODUCT_NOT_FOUND"},
            )
        product = locked_products[pid]
        if product.stock < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "detail": f"Insufficient stock for product {product.name}",
                    "code": "INSUFFICIENT_STOCK",
                },
            )

    total_amount = Decimal("0")
    order_items: list[OrderItem] = []

    for item in data.items:
        pid = str(item.product_id)
        product = locked_products[pid]
        unit_price = Decimal(str(product.price))
        total_amount += unit_price * item.quantity
        product.stock -= item.quantity
        db.add(product)
        order_items.append(
            OrderItem(
                product_id=product.id,
                quantity=item.quantity,
                unit_price=unit_price,
            )
        )

    order = Order(
        user_id=uuid.UUID(user_id),
        total_amount=total_amount,
        shipping_address=data.shipping_address.model_dump(),
        status="pending",
    )
    db.add(order)
    await db.flush()

    for oi in order_items:
        oi.order_id = order.id
        db.add(oi)

    await db.flush()
    await db.refresh(order)
    return order


async def get_order(db: AsyncSession, order_id: str, user_id: str) -> Order:
    order = await db.scalar(select(Order).where(Order.id == order_id))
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
    return order
