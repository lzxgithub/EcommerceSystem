import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from dependencies import get_current_user
from domain.auth.models import User
from domain.cart.schemas import CartResponse, SyncCartRequest, UpsertCartItemRequest
from domain.cart.service import clear_cart, get_cart, remove_item, sync_cart, upsert_item
from infrastructure.database import get_db

router = APIRouter(prefix="/api/cart", tags=["cart"])


@router.get("", response_model=CartResponse)
async def get_cart_endpoint(
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, _ = current_user
    return await get_cart(db, user.id)


@router.post("/items", response_model=CartResponse)
async def upsert_item_endpoint(
    data: UpsertCartItemRequest,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, _ = current_user
    return await upsert_item(db, user.id, data.product_id, data.quantity)


@router.delete("/items/{product_id}", response_model=CartResponse)
async def remove_item_endpoint(
    product_id: uuid.UUID,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, _ = current_user
    return await remove_item(db, user.id, product_id)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def clear_cart_endpoint(
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, _ = current_user
    await clear_cart(db, user.id)


@router.post("/sync", response_model=CartResponse)
async def sync_cart_endpoint(
    data: SyncCartRequest,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, _ = current_user
    return await sync_cart(db, user.id, data.items)
