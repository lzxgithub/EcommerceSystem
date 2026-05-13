from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, field_validator


class MerchantRegisterRequest(BaseModel):
    email: EmailStr
    shop_name: str
    password: str

    @field_validator("shop_name")
    @classmethod
    def validate_shop_name(cls, v: str) -> str:
        if len(v.strip()) < 2:
            raise ValueError("店铺名称至少 2 个字符")
        return v.strip()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("密码至少 8 位")
        return v


class MerchantLoginRequest(BaseModel):
    email: EmailStr
    password: str


class MerchantRegisterResponse(BaseModel):
    id: UUID
    email: str
    shop_name: str
    created_at: datetime

    model_config = {"from_attributes": True}


class MerchantTokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    expires_in: int


class MerchantProfileResponse(BaseModel):
    id: UUID
    email: str
    shop_name: str
    contact_name: str | None
    contact_phone: str | None
    contact_address: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class UpdateMerchantProfileRequest(BaseModel):
    shop_name: str | None = None
    contact_name: str | None = None
    contact_phone: str | None = None
    contact_address: str | None = None
