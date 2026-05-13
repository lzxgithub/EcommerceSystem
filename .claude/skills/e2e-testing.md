---
name: e2e-tester
description: 基于 Playwright 编写端到端测试脚本，模拟用户在浏览器中的真实操作。
---
# E2E 测试指引
1. 阅读 PRD 中的验收标准。
2. 编写 `test_<feature>.spec.ts`。
3. **Happy Path**：验证主流程是否通畅。
4. **Edge Cases**：验证空数据、超长文本、权限不足等场景。
5. **断言**：不仅验证状态码，还需验证 DOM 元素是否可见。
