---
name: code-reviewer
description: 用于审查 Python/FastAPI 代码，检查代码风格、安全漏洞和逻辑缺陷。
allowed-tools: Read, Grep
---
# 代码审查清单
在审查代码时，请检查以下项目：

1. **错误处理**: 是否捕获了特定异常？是否存在裸露的 `except: pass`？
2. **安全**: 是否使用参数化查询防止 SQL 注入？是否硬编码了密钥？
3. **性能**: 是否存在 N+1 查询问题？
4. **并发**: 共享状态是否有锁保护？
5. **输出**: 最后给出 [PASS]/[CONDITIONAL]/[FAIL] 的明确结论，并列出具体的修改建议。
