# API 契约文档 — AI 驱动电商风控系统

版本：1.0.0 | 日期：2026-05-12 | Base URL：`https://api.example.com`

---

## 通用约定

### 请求头
| Header          | 说明                                      |
|-----------------|-------------------------------------------|
| Content-Type    | `application/json`                        |
| Authorization   | `Bearer <access_token>`（受保护端点必填） |

### 通用错误响应 Schema
```json
{
  "detail": "string — 错误描述",
  "code": "string — 机器可读错误码（可选）"
}
```

### 通用状态码
| 状态码 | 含义                        |
|--------|-----------------------------|
| 400    | 请求参数校验失败             |
| 401    | 未认证或 token 已过期        |
| 403    | 无权限或风控拒绝             |
| 404    | 资源不存在                   |
| 409    | 资源冲突（如邮箱已注册）     |
| 422    | 请求体格式错误（FastAPI 默认）|
| 500    | 服务器内部错误               |

---

## Auth 模块

### POST /api/auth/register

注册新用户。

**Authorization**：不需要

**Request Body**
```json
{
  "email": "string, required, format: email",
  "username": "string, required, minLength: 3, maxLength: 50",
  "password": "string, required, minLength: 8"
}
```

**Response 201 Created**
```json
{
  "id": "uuid",
  "email": "string",
  "username": "string",
  "created_at": "string, format: date-time"
}
```

**错误响应**
| 状态码 | code                  | 场景               |
|--------|-----------------------|--------------------|
| 409    | EMAIL_ALREADY_EXISTS  | 邮箱已被注册       |
| 409    | USERNAME_ALREADY_EXISTS | 用户名已被使用   |
| 422    | —                     | 字段格式不合法     |

---

### POST /api/auth/login

用户登录，返回 JWT token 对。

**Authorization**：不需要

**Request Body**
```json
{
  "email": "string, required",
  "password": "string, required"
}
```

**Response 200 OK**
```json
{
  "access_token": "string",
  "refresh_token": "string",
  "token_type": "bearer",
  "expires_in": 1800
}
```

**说明**：`refresh_token` 同时通过 `Set-Cookie: refresh_token=...; HttpOnly; Secure; SameSite=Strict; Max-Age=604800` 写入 Cookie。

**错误响应**
| 状态码 | code               | 场景                   |
|--------|--------------------|------------------------|
| 401    | INVALID_CREDENTIALS | 邮箱或密码错误         |
| 403    | ACCOUNT_DISABLED   | 账号已被禁用           |

---

### POST /api/auth/refresh

使用 refresh_token 换取新的 access_token。

**Authorization**：不需要（通过 Cookie 或 Body 传递 refresh_token）

**Request Body**
```json
{
  "refresh_token": "string, optional — 若未通过 Cookie 传递则必填"
}
```

**Response 200 OK**
```json
{
  "access_token": "string",
  "token_type": "bearer",
  "expires_in": 1800
}
```

**错误响应**
| 状态码 | code                  | 场景                     |
|--------|-----------------------|--------------------------|
| 401    | INVALID_REFRESH_TOKEN | refresh_token 无效或过期 |
| 401    | REVOKED_TOKEN         | token 已被撤销（已登出） |

---

### POST /api/auth/logout

登出，撤销当前 token。

**Authorization**：Bearer token（必填）

**Request Body**：无

**Response 204 No Content**

**错误响应**
| 状态码 | code          | 场景              |
|--------|---------------|-------------------|
| 401    | UNAUTHORIZED  | token 无效或缺失  |

---

### PUT /api/auth/password

修改密码。成功后所有已签发 token 立即失效。

**Authorization**：Bearer token（必填）

**Request Body**
```json
{
  "current_password": "string, required",
  "new_password": "string, required, minLength: 8"
}
```

**Response 200 OK**
```json
{
  "message": "Password updated successfully"
}
```

**错误响应**
| 状态码 | code                    | 场景               |
|--------|-------------------------|--------------------|
| 400    | SAME_PASSWORD           | 新旧密码相同       |
| 401    | WRONG_CURRENT_PASSWORD  | 当前密码错误       |

---

## Products 模块

### GET /api/products

获取商品列表，支持分页、分类筛选、排序。

**Authorization**：不需要

**Query Parameters**
| 参数       | 类型    | 默认值     | 说明                                          |
|------------|---------|------------|-----------------------------------------------|
| page       | integer | 1          | 页码，从 1 开始                               |
| page_size  | integer | 20         | 每页数量，最大 100                            |
| category   | string  | —          | 分类筛选，精确匹配                            |
| sort_by    | string  | created_at | 排序字段：`price` / `created_at` / `name`    |
| sort_order | string  | desc       | 排序方向：`asc` / `desc`                     |
| min_price  | number  | —          | 最低价格筛选                                  |
| max_price  | number  | —          | 最高价格筛选                                  |

**Response 200 OK**
```json
{
  "items": [
    {
      "id": "uuid",
      "name": "string",
      "description": "string",
      "price": "number",
      "stock": "integer",
      "category": "string",
      "images": ["string"],
      "created_at": "string, format: date-time"
    }
  ],
  "total": "integer",
  "page": "integer",
  "page_size": "integer",
  "total_pages": "integer"
}
```

---

### GET /api/products/search

关键词模糊搜索商品（基于 PostgreSQL 全文搜索）。

**Authorization**：不需要

**Query Parameters**
| 参数      | 类型    | 默认值 | 说明                   |
|-----------|---------|--------|------------------------|
| q         | string  | 必填   | 搜索关键词，minLength: 1 |
| page      | integer | 1      | 页码                   |
| page_size | integer | 20     | 每页数量，最大 100     |

**Response 200 OK**
```json
{
  "items": [
    {
      "id": "uuid",
      "name": "string",
      "description": "string",
      "price": "number",
      "stock": "integer",
      "category": "string",
      "images": ["string"],
      "created_at": "string, format: date-time"
    }
  ],
  "total": "integer",
  "page": "integer",
  "page_size": "integer",
  "total_pages": "integer",
  "query": "string"
}
```

**错误响应**
| 状态码 | code            | 场景           |
|--------|-----------------|----------------|
| 400    | EMPTY_QUERY     | q 参数为空     |

---

### GET /api/products/:id

获取单个商品详情。

**Authorization**：不需要

**Path Parameters**
| 参数 | 类型 | 说明    |
|------|------|---------|
| id   | uuid | 商品 ID |

**Response 200 OK**
```json
{
  "id": "uuid",
  "name": "string",
  "description": "string",
  "price": "number",
  "stock": "integer",
  "category": "string",
  "images": ["string"],
  "is_active": "boolean",
  "created_at": "string, format: date-time"
}
```

**错误响应**
| 状态码 | code          | 场景                     |
|--------|---------------|--------------------------|
| 404    | PRODUCT_NOT_FOUND | 商品不存在或已下架   |

---

## Orders 模块

### POST /api/orders

创建订单（下单确认）。下单前会同步调用风控引擎评分。

**Authorization**：Bearer token（必填）

**Request Body**
```json
{
  "items": [
    {
      "product_id": "uuid, required",
      "quantity": "integer, required, minimum: 1"
    }
  ],
  "shipping_address": {
    "name": "string, required",
    "phone": "string, required",
    "address": "string, required",
    "city": "string, required",
    "zip": "string, required"
  }
}
```

**Response 201 Created**
```json
{
  "id": "uuid",
  "status": "pending",
  "total_amount": "number",
  "items": [
    {
      "id": "uuid",
      "product_id": "uuid",
      "product_name": "string",
      "quantity": "integer",
      "unit_price": "number",
      "subtotal": "number"
    }
  ],
  "shipping_address": {
    "name": "string",
    "phone": "string",
    "address": "string",
    "city": "string",
    "zip": "string"
  },
  "created_at": "string, format: date-time"
}
```

**错误响应**
| 状态码 | code                  | 场景                         |
|--------|-----------------------|------------------------------|
| 400    | EMPTY_ORDER           | items 数组为空               |
| 400    | INSUFFICIENT_STOCK    | 某商品库存不足               |
| 403    | RISK_REJECTED         | 风控引擎拒绝，高风险交易     |
| 404    | PRODUCT_NOT_FOUND     | 某商品不存在或已下架         |

---

### GET /api/orders/:id

获取订单详情（仅订单归属用户可访问）。

**Authorization**：Bearer token（必填）

**Path Parameters**
| 参数 | 类型 | 说明    |
|------|------|---------|
| id   | uuid | 订单 ID |

**Response 200 OK**
```json
{
  "id": "uuid",
  "status": "string — pending | paid | cancelled | refunded",
  "total_amount": "number",
  "items": [
    {
      "id": "uuid",
      "product_id": "uuid",
      "product_name": "string",
      "quantity": "integer",
      "unit_price": "number",
      "subtotal": "number"
    }
  ],
  "shipping_address": {
    "name": "string",
    "phone": "string",
    "address": "string",
    "city": "string",
    "zip": "string"
  },
  "payment": {
    "status": "string — pending | succeeded | failed",
    "stripe_payment_intent_id": "string"
  },
  "created_at": "string, format: date-time",
  "paid_at": "string | null, format: date-time"
}
```

**错误响应**
| 状态码 | code            | 场景                       |
|--------|-----------------|----------------------------|
| 403    | FORBIDDEN       | 订单不属于当前用户         |
| 404    | ORDER_NOT_FOUND | 订单不存在                 |

---

## Payments 模块

### POST /api/payments/create-intent

为指定订单创建 Stripe PaymentIntent，返回 client_secret 供前端完成支付。

**Authorization**：Bearer token（必填）

**Request Body**
```json
{
  "order_id": "uuid, required"
}
```

**Response 201 Created**
```json
{
  "payment_intent_id": "string — Stripe pi_xxx",
  "client_secret": "string — Stripe pi_xxx_secret_xxx",
  "amount": "number",
  "currency": "string — e.g. cny"
}
```

**错误响应**
| 状态码 | code                    | 场景                           |
|--------|-------------------------|--------------------------------|
| 400    | ORDER_ALREADY_PAID      | 订单已支付                     |
| 403    | FORBIDDEN               | 订单不属于当前用户             |
| 404    | ORDER_NOT_FOUND         | 订单不存在                     |
| 502    | STRIPE_ERROR            | Stripe API 调用失败            |

---

### POST /api/payments/confirm

前端完成 Stripe 支付后，通知后端验证并更新订单状态。

**Authorization**：Bearer token（必填）

**Request Body**
```json
{
  "payment_intent_id": "string, required — Stripe pi_xxx"
}
```

**Response 200 OK**
```json
{
  "status": "succeeded",
  "order_id": "uuid",
  "paid_at": "string, format: date-time"
}
```

**错误响应**
| 状态码 | code                      | 场景                                 |
|--------|---------------------------|--------------------------------------|
| 400    | PAYMENT_NOT_SUCCEEDED     | Stripe 端支付状态非 succeeded        |
| 404    | PAYMENT_INTENT_NOT_FOUND  | payment_intent_id 不存在             |
| 502    | STRIPE_ERROR              | Stripe API 调用失败                  |

---

### GET /api/payments/:orderId

查询指定订单的支付状态。

**Authorization**：Bearer token（必填）

**Path Parameters**
| 参数    | 类型 | 说明    |
|---------|------|---------|
| orderId | uuid | 订单 ID |

**Response 200 OK**
```json
{
  "id": "uuid",
  "order_id": "uuid",
  "stripe_payment_intent_id": "string",
  "amount": "number",
  "status": "string — pending | succeeded | failed",
  "created_at": "string, format: date-time"
}
```

**错误响应**
| 状态码 | code              | 场景                       |
|--------|-------------------|----------------------------|
| 403    | FORBIDDEN         | 订单不属于当前用户         |
| 404    | PAYMENT_NOT_FOUND | 该订单尚无支付记录         |

---

### POST /api/payments/webhook

接收 Stripe Webhook 事件（异步兜底，处理 `payment_intent.succeeded` 和 `payment_intent.payment_failed`）。

**Authorization**：不需要 JWT，通过 `Stripe-Signature` header 验证

**Request Headers**
| Header           | 说明                          |
|------------------|-------------------------------|
| Stripe-Signature | Stripe 签名，用于验证事件真实性 |

**Request Body**：Stripe Event 原始 JSON（raw bytes，不做 JSON 解析前验证签名）

**Response 200 OK**
```json
{
  "received": true
}
```

**说明**：此端点必须返回 200，否则 Stripe 会重试。内部处理失败应记录日志而非返回 4xx/5xx。
