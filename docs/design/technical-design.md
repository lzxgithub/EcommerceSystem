# 技术方案文档 — AI 驱动电商风控系统

版本：1.0.0 | 日期：2026-05-12 | 作者：Lead-Architect

---

## 1. 系统架构图

```mermaid
graph TB
    subgraph Client["前端 (React 18 + TypeScript)"]
        Browser["浏览器"]
    end

    subgraph Gateway["API 网关层"]
        Nginx["Nginx (反向代理 / TLS 终止)"]
    end

    subgraph Backend["后端服务 (FastAPI)"]
        AuthRouter["Auth Router"]
        ProductRouter["Product Router"]
        OrderRouter["Order Router"]
        PaymentRouter["Payment Router"]
        JWTMiddleware["JWT 中间件"]
        RiskEngine["风控引擎 (AI)"]
    end

    subgraph Persistence["持久层"]
        PostgreSQL["PostgreSQL 14"]
        Redis["Redis 7 (Token 黑名单 / 缓存)"]
    end

    subgraph External["外部服务"]
        Stripe["Stripe API"]
    end

    Browser -->|HTTPS| Nginx
    Nginx -->|HTTP/1.1| JWTMiddleware
    JWTMiddleware --> AuthRouter
    JWTMiddleware --> ProductRouter
    JWTMiddleware --> OrderRouter
    JWTMiddleware --> PaymentRouter
    OrderRouter --> RiskEngine
    AuthRouter --> PostgreSQL
    ProductRouter --> PostgreSQL
    OrderRouter --> PostgreSQL
    PaymentRouter --> PostgreSQL
    AuthRouter --> Redis
    PaymentRouter --> Stripe
    Stripe -->|Webhook| PaymentRouter
```

---

## 2. 目录结构

### 2.1 后端 `src/`

```
src/
├── main.py                         # FastAPI 应用入口，注册路由和中间件
├── config.py                       # 环境变量配置 (pydantic-settings)
├── dependencies.py                 # 公共依赖注入 (get_db, get_current_user)
│
├── domain/                         # 领域层 — 核心业务逻辑
│   ├── auth/
│   │   ├── models.py               # User SQLAlchemy 模型
│   │   ├── schemas.py              # Pydantic 请求/响应 Schema
│   │   ├── service.py              # 注册、登录、密码修改业务逻辑
│   │   └── router.py               # /api/auth/* 路由
│   ├── products/
│   │   ├── models.py               # Product SQLAlchemy 模型
│   │   ├── schemas.py
│   │   ├── service.py              # 列表、搜索、详情业务逻辑
│   │   └── router.py               # /api/products/* 路由
│   ├── orders/
│   │   ├── models.py               # Order, OrderItem SQLAlchemy 模型
│   │   ├── schemas.py
│   │   ├── service.py              # 下单、库存扣减业务逻辑
│   │   └── router.py               # /api/orders/* 路由
│   └── payments/
│       ├── models.py               # Payment SQLAlchemy 模型
│       ├── schemas.py
│       ├── service.py              # Stripe 集成业务逻辑
│       └── router.py               # /api/payments/* 路由
│
├── infrastructure/                 # 基础设施层
│   ├── database.py                 # SQLAlchemy engine, SessionLocal, Base
│   ├── redis_client.py             # Redis 连接池
│   ├── stripe_client.py            # Stripe SDK 封装
│   └── security.py                 # JWT 签发/验证, 密码哈希 (bcrypt)
│
├── risk/                           # 风控引擎 (AI 模块)
│   ├── engine.py                   # 风控评分入口
│   └── rules.py                    # 规则集定义
│
└── tests/                          # 测试
    ├── conftest.py                 # pytest fixtures (test DB, test client)
    ├── test_auth.py
    ├── test_products.py
    ├── test_orders.py
    └── test_payments.py
```

### 2.2 前端 `frontend/`

```
frontend/
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.ts
├── package.json
│
├── src/
│   ├── main.tsx                    # React 应用入口
│   ├── App.tsx                     # 路由配置 (React Router v6)
│   │
│   ├── api/                        # API 客户端层 (axios 封装)
│   │   ├── client.ts               # axios 实例，拦截器，token 刷新逻辑
│   │   ├── auth.ts
│   │   ├── products.ts
│   │   ├── orders.ts
│   │   └── payments.ts
│   │
│   ├── store/                      # 全局状态 (Zustand)
│   │   ├── authStore.ts
│   │   └── cartStore.ts
│   │
│   ├── pages/                      # 页面组件 (对应路由)
│   │   ├── HomePage.tsx            # /
│   │   ├── SearchPage.tsx          # /search
│   │   ├── ProductDetailPage.tsx   # /products/:id
│   │   ├── RegisterPage.tsx        # /register
│   │   ├── LoginPage.tsx           # /login
│   │   ├── ChangePasswordPage.tsx  # /account/password
│   │   ├── CheckoutPage.tsx        # /checkout
│   │   ├── PaymentPage.tsx         # /payment/:orderId
│   │   └── PaymentSuccessPage.tsx  # /payment/success
│   │
│   ├── components/                 # 可复用 UI 组件
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   └── Footer.tsx
│   │   ├── product/
│   │   │   ├── ProductCard.tsx
│   │   │   ├── ProductGrid.tsx
│   │   │   └── ProductFilter.tsx
│   │   ├── order/
│   │   │   └── OrderSummary.tsx
│   │   └── common/
│   │       ├── Pagination.tsx
│   │       ├── LoadingSpinner.tsx
│   │       └── ErrorBoundary.tsx
│   │
│   ├── hooks/                      # 自定义 React Hooks
│   │   ├── useAuth.ts
│   │   ├── useProducts.ts
│   │   └── useStripe.ts
│   │
│   └── types/                      # TypeScript 类型定义
│       ├── auth.ts
│       ├── product.ts
│       ├── order.ts
│       └── payment.ts
│
└── tests/
    ├── unit/                       # Jest 单元测试
    └── e2e/                        # Playwright E2E 测试
        ├── auth.spec.ts
        ├── checkout.spec.ts
        └── payment.spec.ts
```

---

## 3. 数据库设计

### 3.1 users 表

| 列名          | 类型                     | 约束                        | 说明           |
|---------------|--------------------------|----------------------------|----------------|
| id            | UUID                     | PK, DEFAULT gen_random_uuid() | 主键         |
| email         | VARCHAR(255)             | UNIQUE, NOT NULL            | 登录邮箱       |
| username      | VARCHAR(100)             | UNIQUE, NOT NULL            | 用户名         |
| password_hash | VARCHAR(255)             | NOT NULL                    | bcrypt 哈希    |
| is_active     | BOOLEAN                  | NOT NULL, DEFAULT TRUE      | 账号状态       |
| created_at    | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()     | 注册时间       |

索引：
- `idx_users_email` ON users(email)
- `idx_users_username` ON users(username)

### 3.2 products 表

| 列名        | 类型                     | 约束                        | 说明           |
|-------------|--------------------------|----------------------------|----------------|
| id          | UUID                     | PK                          | 主键           |
| name        | VARCHAR(255)             | NOT NULL                    | 商品名称       |
| description | TEXT                     |                             | 商品描述       |
| price       | NUMERIC(12, 2)           | NOT NULL, CHECK(price >= 0) | 单价（元）     |
| stock       | INTEGER                  | NOT NULL, DEFAULT 0         | 库存数量       |
| category    | VARCHAR(100)             | NOT NULL                    | 分类           |
| images      | TEXT[]                   | NOT NULL, DEFAULT '{}'      | 图片 URL 数组  |
| is_active   | BOOLEAN                  | NOT NULL, DEFAULT TRUE      | 上架状态       |
| created_at  | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()     | 创建时间       |

索引：
- `idx_products_category` ON products(category)
- `idx_products_name_fts` ON products USING GIN(to_tsvector('chinese', name || ' ' || description))（全文搜索）
- `idx_products_price` ON products(price)
- `idx_products_created_at` ON products(created_at DESC)

### 3.3 orders 表

| 列名             | 类型                     | 约束                    | 说明                                          |
|------------------|--------------------------|------------------------|-----------------------------------------------|
| id               | UUID                     | PK                      | 主键                                          |
| user_id          | UUID                     | FK → users(id), NOT NULL | 下单用户                                    |
| status           | VARCHAR(20)              | NOT NULL, DEFAULT 'pending' | pending / paid / cancelled / refunded   |
| total_amount     | NUMERIC(12, 2)           | NOT NULL                | 订单总金额                                    |
| shipping_address | JSONB                    | NOT NULL                | 收货地址（name, phone, address, city, zip）   |
| created_at       | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW() | 下单时间                                      |
| paid_at          | TIMESTAMP WITH TIME ZONE |                         | 支付完成时间                                  |

索引：
- `idx_orders_user_id` ON orders(user_id)
- `idx_orders_status` ON orders(status)
- `idx_orders_created_at` ON orders(created_at DESC)

### 3.4 order_items 表

| 列名       | 类型           | 约束                       | 说明     |
|------------|----------------|---------------------------|----------|
| id         | UUID           | PK                         | 主键     |
| order_id   | UUID           | FK → orders(id), NOT NULL  | 所属订单 |
| product_id | UUID           | FK → products(id), NOT NULL | 商品    |
| quantity   | INTEGER        | NOT NULL, CHECK(quantity > 0) | 数量  |
| unit_price | NUMERIC(12, 2) | NOT NULL                   | 下单时单价（快照） |

索引：
- `idx_order_items_order_id` ON order_items(order_id)

### 3.5 payments 表

| 列名                    | 类型                     | 约束                       | 说明                              |
|-------------------------|--------------------------|---------------------------|-----------------------------------|
| id                      | UUID                     | PK                         | 主键                              |
| order_id                | UUID                     | FK → orders(id), UNIQUE, NOT NULL | 一个订单对应一条支付记录   |
| stripe_payment_intent_id | VARCHAR(255)            | UNIQUE, NOT NULL           | Stripe PaymentIntent ID           |
| amount                  | NUMERIC(12, 2)           | NOT NULL                   | 支付金额                          |
| status                  | VARCHAR(20)              | NOT NULL, DEFAULT 'pending' | pending / succeeded / failed     |
| created_at              | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()    | 创建时间                          |

索引：
- `idx_payments_order_id` ON payments(order_id)
- `idx_payments_stripe_intent` ON payments(stripe_payment_intent_id)

---

## 4. 认证方案（JWT 流程）

```mermaid
sequenceDiagram
    participant C as 客户端
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Redis as Redis

    Note over C,Redis: 登录流程
    C->>API: POST /api/auth/login {email, password}
    API->>DB: 查询用户，验证 bcrypt 密码
    DB-->>API: User 记录
    API->>API: 签发 access_token (30min, HS256)<br/>签发 refresh_token (7天, HS256)
    API-->>C: {access_token, refresh_token, token_type}

    Note over C,Redis: 访问受保护资源
    C->>API: GET /api/orders/:id<br/>Authorization: Bearer <access_token>
    API->>API: 验证 JWT 签名和过期时间
    API->>Redis: 检查 token 是否在黑名单
    Redis-->>API: 不在黑名单
    API-->>C: 200 响应数据

    Note over C,Redis: Token 刷新
    C->>API: POST /api/auth/refresh {refresh_token}
    API->>API: 验证 refresh_token
    API->>Redis: 检查 refresh_token 是否已撤销
    Redis-->>API: 有效
    API->>API: 签发新 access_token
    API-->>C: {access_token}

    Note over C,Redis: 登出
    C->>API: POST /api/auth/logout<br/>Authorization: Bearer <access_token>
    API->>Redis: 将 access_token jti 加入黑名单 (TTL = 剩余有效期)
    API->>Redis: 将 refresh_token jti 加入黑名单 (TTL = 7天)
    API-->>C: 204 No Content
```

**JWT Payload 结构：**
```json
{
  "sub": "<user_id>",
  "jti": "<uuid4>",
  "type": "access | refresh",
  "iat": 1716480000,
  "exp": 1716481800
}
```

**安全要点：**
- access_token 存储在内存（不写 localStorage），refresh_token 存储在 HttpOnly Cookie
- Redis 黑名单用于即时撤销（logout / 密码修改后强制下线）
- 密码修改后，所有已签发的 token 立即失效（通过 Redis 黑名单实现）

---

## 5. 支付流程（Stripe Payment Intent）

```mermaid
sequenceDiagram
    participant C as 客户端 (React)
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Stripe as Stripe API

    Note over C,Stripe: 创建支付意图
    C->>API: POST /api/payments/create-intent {order_id}
    API->>DB: 验证订单归属和状态 (status=pending)
    API->>Stripe: stripe.PaymentIntent.create({amount, currency, metadata})
    Stripe-->>API: {id: "pi_xxx", client_secret: "pi_xxx_secret_xxx"}
    API->>DB: INSERT payments (order_id, stripe_payment_intent_id, status=pending)
    API-->>C: {client_secret, payment_intent_id}

    Note over C,Stripe: 前端完成支付
    C->>Stripe: stripe.confirmCardPayment(client_secret, {payment_method})
    Stripe-->>C: {paymentIntent: {status: "succeeded"}}

    Note over C,Stripe: 确认支付（双重验证）
    C->>API: POST /api/payments/confirm {payment_intent_id}
    API->>Stripe: stripe.PaymentIntent.retrieve(payment_intent_id)
    Stripe-->>API: {status: "succeeded"}
    API->>DB: UPDATE payments SET status='succeeded'<br/>UPDATE orders SET status='paid', paid_at=NOW()
    API-->>C: {status: "succeeded", order_id}

    Note over C,Stripe: Stripe Webhook（异步兜底）
    Stripe->>API: POST /api/payments/webhook<br/>Event: payment_intent.succeeded
    API->>API: 验证 Stripe-Signature header
    API->>DB: 幂等更新 payments 和 orders 状态
```

---

## 6. 关键技术决策

### 6.1 全文搜索方案
**决策**：使用 PostgreSQL 内置 `tsvector` + GIN 索引，而非引入 Elasticsearch。

**理由**：当前商品规模预估在 10 万以内，PostgreSQL FTS 性能足够，避免引入额外运维复杂度。当商品量超过 100 万时，可迁移至 Elasticsearch，接口契约不变。

### 6.2 库存扣减并发控制
**决策**：下单时使用 `SELECT ... FOR UPDATE` 行级锁 + 数据库事务，而非乐观锁。

**理由**：电商下单场景写冲突率较高，悲观锁可避免大量重试，代码逻辑更简单。

### 6.3 前端状态管理
**决策**：使用 Zustand 而非 Redux Toolkit。

**理由**：项目规模中等，Zustand API 更简洁，与 TypeScript 集成更自然，无需 boilerplate。

### 6.4 支付安全
**决策**：前端通过 Stripe.js 直接与 Stripe 通信完成卡号输入，后端仅处理 PaymentIntent，不接触原始卡号。

**理由**：符合 PCI DSS SAQ A 合规要求，降低安全审计成本。

### 6.5 风控集成点
**决策**：在 `POST /api/orders` 下单时同步调用风控引擎评分，评分超过阈值则拒绝下单并返回 `403 Risk Rejected`。

**理由**：下单是风控的最关键节点，同步调用可即时阻断高风险交易。
