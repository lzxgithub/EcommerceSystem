import uuid
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from domain.cart.models import Cart, CartItem
from domain.cart.schemas import CartItemResponse, CartResponse, UpsertCartItemRequest
from domain.products.models import Product


async def _get_or_create_cart(db: AsyncSession, user_id: uuid.UUID) -> Cart:
    cart = await db.scalar(select(Cart).where(Cart.user_id == user_id))
    if not cart:
        cart = Cart(user_id=user_id)
        db.add(cart)
        await db.flush()
        await db.refresh(cart)
    return cart


async def _build_response(db: AsyncSession, cart: Cart) -> CartResponse:
    items: list[CartItemResponse] = []
    total = Decimal("0")
    for ci in cart.items:
        product = await db.scalar(select(Product).where(Product.id == ci.product_id))
        if not product:
            continue
        price = Decimal(str(product.price))
        image_url = product.images[0] if product.images else ""
        items.append(CartItemResponse(
            product_id=ci.product_id,
            product_name=product.name,
            price=price,
            quantity=ci.quantity,
            image_url=image_url,
        ))
        total += price * ci.quantity
    return CartResponse(items=items, total_amount=total)


async def get_cart(db: AsyncSession, user_id: uuid.UUID) -> CartResponse:
    cart = await _get_or_create_cart(db, user_id)
    return await _build_response(db, cart)


async def upsert_item(
    db: AsyncSession, user_id: uuid.UUID, product_id: uuid.UUID, quantity: int
) -> CartResponse:
    product = await db.scalar(select(Product).where(Product.id == product_id, Product.is_active == True))  # noqa: E712
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Product not found", "code": "PRODUCT_NOT_FOUND"},
        )
    cart = await _get_or_create_cart(db, user_id)
    existing = await db.scalar(
        select(CartItem).where(CartItem.cart_id == cart.id, CartItem.product_id == product_id)
    )
    if existing:
        existing.quantity = quantity
        db.add(existing)
    else:
        db.add(CartItem(cart_id=cart.id, product_id=product_id, quantity=quantity))
    await db.flush()
    await db.refresh(cart)
    return await _build_response(db, cart)


async def remove_item(
    db: AsyncSession, user_id: uuid.UUID, product_id: uuid.UUID
) -> CartResponse:
    cart = await _get_or_create_cart(db, user_id)
    item = await db.scalar(
        select(CartItem).where(CartItem.cart_id == cart.id, CartItem.product_id == product_id)
    )
    if item:
        await db.delete(item)
        await db.flush()
        await db.refresh(cart)
    return await _build_response(db, cart)


async def clear_cart(db: AsyncSession, user_id: uuid.UUID) -> None:
    cart = await db.scalar(select(Cart).where(Cart.user_id == user_id))
    if cart:
        for item in cart.items:
            await db.delete(item)
        await db.flush()


async def sync_cart(
    db: AsyncSession, user_id: uuid.UUID, items: list[UpsertCartItemRequest]
) -> CartResponse:
    cart = await _get_or_create_cart(db, user_id)
    for req in items:
        existing = await db.scalar(
            select(CartItem).where(CartItem.cart_id == cart.id, CartItem.product_id == req.product_id)
        )
        if existing:
            existing.quantity = max(existing.quantity, req.quantity)
            db.add(existing)
        else:
            product = await db.scalar(select(Product).where(Product.id == req.product_id))
            if product:
                db.add(CartItem(cart_id=cart.id, product_id=req.product_id, quantity=req.quantity))
    await db.flush()
    await db.refresh(cart)
    return await _build_response(db, cart)
