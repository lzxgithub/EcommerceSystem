from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from domain.auth.router import router as auth_router
from domain.cart.router import router as cart_router
from domain.merchant.orders_router import router as merchant_orders_router
from domain.merchant.products_router import router as merchant_products_router
from domain.merchant.router import router as merchant_auth_router
from domain.orders.router import router as orders_router
from domain.payments.router import router as payments_router
from domain.products.router import router as products_router
from infrastructure.database import Base, engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    import domain.auth.models  # noqa: F401
    import domain.cart.models  # noqa: F401
    import domain.merchant.models  # noqa: F401
    import domain.orders.models  # noqa: F401
    import domain.payments.models  # noqa: F401
    import domain.products.models  # noqa: F401
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Add new columns to existing tables (idempotent)
        alter_stmts = [
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(100)",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20)",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT",
            "ALTER TABLE merchants ADD COLUMN IF NOT EXISTS contact_name VARCHAR(100)",
            "ALTER TABLE merchants ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(20)",
            "ALTER TABLE merchants ADD COLUMN IF NOT EXISTS contact_address TEXT",
            "ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20) DEFAULT 'unknown'",
            "ALTER TABLE payments ADD COLUMN IF NOT EXISTS mock_transaction_id VARCHAR(100)",
            "ALTER TABLE payments DROP COLUMN IF EXISTS stripe_payment_intent_id",
            "ALTER TABLE products ADD COLUMN IF NOT EXISTS merchant_id UUID REFERENCES merchants(id)",
        ]
        for stmt in alter_stmts:
            await conn.execute(text(stmt))
    yield

app = FastAPI(
    title="AI-Driven E-Commerce Risk Control System",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(products_router)
app.include_router(orders_router)
app.include_router(payments_router)
app.include_router(cart_router)
app.include_router(merchant_auth_router)
app.include_router(merchant_products_router)
app.include_router(merchant_orders_router)


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "code": "INTERNAL_ERROR"},
    )


@app.get("/health")
async def health_check():
    return {"status": "ok"}
