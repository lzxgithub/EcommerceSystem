# 项目名称：AI 驱动的电商风控系统

## 1. 基础技术栈 (Baseline)
- **后端**: Python 3.12 + FastAPI + SQLAlchemy + PostgreSQL
- **前端**: React 18 + TypeScript + TailwindCSS
- **测试**: Pytest (Backend) + Jest (Frontend) + Playwright (E2E)

## 2. 核心开发原则 (Core Rules)
- **TDD 优先**: 所有核心业务逻辑必须遵循“先写测试，再写代码”的原则。
- **契约驱动**: 前后端协作必须基于 OpenAPI (Swagger) 定义的接口契约。
- **类型安全**: Python 必须使用 Type Hints，前端严禁使用 `any` 类型。

## 3. AI 团队协作流程 (Workflow)
本项目采用“多智能体协作”模式。当收到用户需求时，必须按以下 Phase 执行，**每个 Phase 结束后需等待用户确认或 Approval**:

**Phase 1 (规划)**: `Product-Manager` Agent 负责产出 PRD。
**Phase 2 (设计)**: `Lead-Architect` Agent 负责设计技术方案和 API 契约。
**Phase 3 (开发)**: `Senior-Engineer` Agent 负责编写代码，必须调用 `code-review` Skill 进行自检。
**Phase 4 (验收)**: `QA-Engineer` Agent 负责执行测试用例和回归测试。

## 4. 目录映射 (Context)
- `src/domain/`: 存放领域驱动设计的核心业务逻辑
- `src/infrastructure/`: 存放数据库、缓存、第三方 API 的具体实现