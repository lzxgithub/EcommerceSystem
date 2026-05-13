import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from dependencies import get_current_user
from domain.auth.models import User
from domain.orders.schemas import CreateOrderRequest, OrderResponse
from domain.orders.service import create_order, get_order, list_orders
from infrastructure.database import get_db

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.get("", response_model=list[OrderResponse])
async def list_user_orders(
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    return await list_orders(db, payload["sub"])


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def create_new_order(
    data: CreateOrderRequest,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    order = await create_order(db, payload["sub"], data)
    return order


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order_detail(
    order_id: uuid.UUID,
    current_user: tuple[User, dict] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user, payload = current_user
    order = await get_order(db, str(order_id), payload["sub"])
    return order
