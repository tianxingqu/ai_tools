# AI Tools Lab — 设计缺陷与缺失项跟踪

> **用途:** 供 codex 在实现过程中参考和补全。
> **更新机制:** 定时扫描项目文件变更后自动更新。
> **最后扫描:** 2026-06-07 (共 22 commits，stage-progress 已修复)
> **扫描范围:** 全项目代码 + docs/ + tools/

---

## 1. 设计缺陷

### GAP-001 API 缺少分页设计
- **文件:** [docs/design/2026-06-07-ai-tools-lab-design.md](../design/2026-06-07-ai-tools-lab-design.md)
- **说明:** 所有列表 API 未定义分页参数。CategoriesService、ToolsService、ExecutionsService 的 list 方法仍返回全量数组。
- **建议:** 统一增加 `?page=1&limit=20` 查询参数，响应中包含 `total` 和 `items`。

### GAP-002 API 缺少查询参数文档
- **文件:** [docs/design/2026-06-07-ai-tools-lab-design.md](../design/2026-06-07-ai-tools-lab-design.md)
- **说明:** 前端已实现客户端过滤（category + keyword），但后端 `GET /tools` 仍不支持服务端查询参数。数据量大时客户端过滤不可行。
- **建议:** 在 ToolsService 中增加 keyword/category/tag 过滤逻辑。

### GAP-004 anonymousSessionId 在代码中被移除但设计未更新
- **文件:** [docs/design/2026-06-07-ai-tools-lab-design.md](../design/2026-06-07-ai-tools-lab-design.md) vs [apps/api/src/executions/executions.service.ts](../../apps/api/src/executions/executions.service.ts)
- **说明:** 设计文档 ExecutionLog 包含 `actorId` 和 `anonymousSessionId`，代码中缺失。参见 GAP-024。

### GAP-006 缺少 .env.example 文件
- **说明:** `.gitignore` 已配置 `!.env.example` 排除规则，但文件不存在。代码中使用的环境变量：`JWT_SECRET`、`PORT`、`SQLITE_PATH`。
- **建议:** 创建 `.env.example`，列出所有环境变量及默认值。

### GAP-028 **(新)** ORM 决策文档与实际实现不一致
- **文件:** [docs/design/orm-decision.md](../design/orm-decision.md) vs [apps/api/src/database/catalog-database.ts](../../apps/api/src/database/catalog-database.ts)
- **说明:** orm-decision.md 决定使用 Prisma，但实际实现使用 `node:sqlite` 的 `DatabaseSync`（Node.js 内置 SQLite），用原生 SQL 操作数据库。
- **建议:** 更新 orm-decision.md 记录最终选择及原因，或迁移到 Prisma。

---

## 2. 不一致问题

### GAP-010 AUTH-004 在 v1 无法实现
- **文件:** [docs/tests/2026-06-07-ai-tools-lab-test-cases.md](../tests/2026-06-07-ai-tools-lab-test-cases.md)
- **说明:** 测试非管理员角色被拒绝，但 v1 无非 admin 用户。AdminGuard 单元测试已覆盖此场景。
- **建议:** 保留测试但标注 `@skip`。

### GAP-011 System Settings 模块未实现
- **文件:** [docs/design/2026-06-07-ai-tools-lab-design.md](../design/2026-06-07-ai-tools-lab-design.md)
- **说明:** 设计定义了 `/admin/settings` 端点和 `SystemSetting` 模型，代码中无对应模块。

### GAP-012 未设计分类删除时关联工具的处理
- **说明:** CategoriesController 和 CategoriesService 仍无 DELETE。设计也未定义关联工具的处理策略。

### GAP-013 未设计工具删除时关联日志的处理
- **说明:** ToolsController 和 ToolsService 仍无 DELETE。设计也未定义关联日志的处理策略。

### GAP-016 缺少登录接口暴力破解防护
- **文件:** [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts)
- **说明:** `POST /auth/login` 无任何失败次数限制。参见 GAP-020/021（整体认证体系问题）。

### GAP-020 **(严重)** Admin API 未挂载认证守卫
- **文件:** [apps/api/src/categories/categories.controller.ts](../../apps/api/src/categories/categories.controller.ts), [apps/api/src/tools/tools.controller.ts](../../apps/api/src/tools/tools.controller.ts), [apps/api/src/executions/executions.controller.ts](../../apps/api/src/executions/executions.controller.ts)
- **说明:** AdminGuard 已实现并通过测试，但所有 `/admin/*` 路由均未使用。**任何人均可访问管理 API。**

### GAP-021 **(严重)** JWT 验证中间件未实现
- **文件:** [apps/api/src/auth/](../../apps/api/src/auth/)
- **说明:** AuthService 只能签发 JWT（signJwt），没有对应的验证逻辑。没有中间件从 `Authorization: Bearer <token>` 解析 token 并注入用户。AdminGuard 的 `user` 参数从未被真实数据填充。

### GAP-022 CategoriesController 缺少 DELETE 端点
- **文件:** [apps/api/src/categories/categories.controller.ts](../../apps/api/src/categories/categories.controller.ts)
- **说明:** 设计定义 `DELETE /admin/categories/:id`，controller 和 service 均未实现。

### GAP-023 ToolsController 缺少 PATCH 和 DELETE 端点
- **文件:** [apps/api/src/tools/tools.controller.ts](../../apps/api/src/tools/tools.controller.ts)
- **说明:** 设计定义 `PATCH /admin/tools/:id` 和 `DELETE /admin/tools/:id`，未实现。

### GAP-024 ExecutionLog 数据模型与设计不一致
- **文件:** [apps/api/src/executions/executions.service.ts](../../apps/api/src/executions/executions.service.ts)
- **说明:** 设计包含 `actorId` 和 `anonymousSessionId`，代码缺失。且日志仍为内存数组（未持久化），参见 GAP-031。

### GAP-025 无 DTO 验证层
- **文件:** 全部 controller
- **说明:** 仍无 `class-validator`/`class-transformer` 依赖，无 `ValidationPipe`。输入验证散落在 service 层。

### GAP-029 **(新)** 前端未调用后端 API — 使用硬编码数据
- **文件:** [apps/web/src/App.tsx](../../apps/web/src/App.tsx)
- **说明:** `toolDefinitions` 是硬编码数组，Portal 的 "最近执行" 是假数据。没有 `api-client` 模块，没有 HTTP 请求到后端。前端完全是独立运行的 mock UI。
- **建议:** 创建 `apps/web/src/api/` 层，对接真实后端 API。

### GAP-030 **(新)** AdminPanel 使用客户端明文校验 — **严重**
- **文件:** [apps/web/src/features/admin/AdminPanel.tsx](../../apps/web/src/features/admin/AdminPanel.tsx)
- **说明:** 登录逻辑直接在客户端比对 `email === 'admin@ai-tools.local' && password === 'admin123456'`。密码硬编码在 JS bundle 中，无 JWT token 流程，不调用 `POST /auth/login`。
- **建议:** 调用后端 auth API，获取 JWT token 并存储在内存/localStorage，后续请求带 Authorization header。

### GAP-031 **(新)** ExecutionLog 未持久化到 SQLite
- **文件:** [apps/api/src/executions/executions.service.ts](../../apps/api/src/executions/executions.service.ts)
- **说明:** Categories 和 Tools 已迁移到 SQLite，但 ExecutionsService 仍使用内存数组 `private logs: ExecutionLog[] = []`。重启后日志丢失。
- **建议:** 在 CatalogDatabase 中增加 execution_logs 表和对应方法。

### GAP-032 **(新)** ToolsService 通过 CategoriesService 间接访问数据库
- **文件:** [apps/api/src/tools/tools.service.ts](../../apps/api/src/tools/tools.service.ts)
- **说明:** `this.categoriesService.database.listTools()` — ToolsService 没有自己的数据库引用，而是通过 CategoriesService 的 public database 字段访问。这是不合理的耦合。
- **建议:** ToolsService 应直接注入 CatalogDatabase，不依赖 CategoriesService 获取数据库访问。

### GAP-033 **(新)** 前端搜索不支持标签过滤
- **文件:** [apps/web/src/App.tsx](../../apps/web/src/App.tsx)
- **说明:** `visibleTools` 过滤逻辑检查 name、description、category，但不检查 tags。ToolDefinition 中有 `tags` 相关定义，但实际硬编码工具数据也没有 tags 字段。
- **建议:** 给 toolDefinitions 添加 tags 字段，搜索时包含 tags 匹配。

### GAP-034 **(新)** 工具图标未实际渲染
- **文件:** [apps/web/src/App.tsx](../../apps/web/src/App.tsx)
- **说明:** ToolCard 中渲染 `<div className={`tool-icon ${tool.icon}`} />`，只用了 CSS class 名（如 `doc`, `chat`, `image`, `video`），没有图标库或 SVG。视觉上可能是空的。
- **建议:** 引入图标库（如 lucide-react）或内联 SVG，根据 icon 字段渲染实际图标。

---

## 3. 缺失覆盖

### GAP-019 shared 包 main 指向 TS 源码
- **文件:** [packages/shared/package.json](../../packages/shared/package.json)
- **说明:** `"main": "./src/index.ts"` 指向 TypeScript 源文件。现在增加了 `tsconfig.build.json` 可编译输出，但 main 字段未更新。

### GAP-027 pnpm-workspace.yaml 配置格式问题
- **文件:** [pnpm-workspace.yaml](../../pnpm-workspace.yaml)
- **说明:** `allowBuilds` 中键名使用了引号。

---

## 已解决 ✓

以下问题已在扫描中确认解决：

- ~~GAP-017~~ Prisma 未被使用 — `node:sqlite` 持久化已实现。但 orm-decision.md 需更新（→ GAP-028）。
- ~~GAP-018~~ build 脚本不产生部署产物 — api 改为 `nest build`，web 已有 `vite build`，shared 增加 tsconfig.build.json。
- ~~GAP-026~~ 前端代码未开始 — Portal、ToolRunner、AdminPanel 均已实现，带双语界面和交互测试。

---

## 状态汇总

| 类别 | 数量 | 编号 |
|------|------|------|
| 设计缺陷 | 5 | GAP-001, 002, 004, 006, 028 |
| 不一致问题 | 16 | GAP-010, 011, 012, 013, 016, 020, 021, 022, 023, 024, 025, 029, 030, 031, 032, 033, 034 |
| 缺失覆盖 | 2 | GAP-019, 027 |
| 已解决 | 3 | GAP-017, 018, 026 |
| **待处理合计** | **23** | |

> **严重问题 (4):** GAP-020 (admin 无守卫), GAP-021 (无 JWT 验证), GAP-030 (前端明文密码), GAP-029 (前后端未对接)

---

## 4. Local Video Toolkit 设计 & 实现审查

> 本轮扫描 (commits a345783..a2a4c79): codex 已实现完整的 local-video-toolkit 代码（8 个 Python 模块 + 静态 UI + 测试），并新增 stage-progress 设计文档。
> 新增文件: [stage-progress-design.md](../superpowers/specs/2026-06-07-local-video-stage-progress-design.md), [stage-progress-test-cases.md](../tests/2026-06-07-local-video-stage-progress-test-cases.md)

### LVT-015 AI Tools Lab 集成 — executionMode 字段
- **文件:** [主设计](../design/2026-06-07-ai-tools-lab-design.md) Section 6
- **说明:** 主设计已定义 `executionMode` 字段（`http` | `local`）和 `local` 插件配置段。设计已就绪，主平台代码（Tool 实体、前端 catalog card）尚未实现。
- **状态:** 设计完成，代码待实现。

### LVT-021 requirements.txt 混合运行时和开发依赖
- **文件:** [tools/local-video-toolkit/requirements.txt](../../tools/local-video-toolkit/requirements.txt)
- **说明:** 包含 `pytest>=8.2` 和 `httpx>=0.27`，均为测试依赖。每个用户安装时都会拉取测试框架。
- **建议:** 拆分为 `requirements.txt` 和 `requirements-dev.txt`，或使用 `pyproject.toml` optional-dependencies。

### LVT-022 job_store.py 读操作无锁保护
- **文件:** [tools/local-video-toolkit/app/job_store.py](../../tools/local-video-toolkit/app/job_store.py#L30-L34)
- **说明:** `upsert()` 持有 `_lock` 进行写操作，但 `get()` 和 `list_recent()` 不获取锁。并发场景下（API 轮询 + executor 更新）可能读到不一致的 job 状态。
- **建议:** `get()` 和 `list_recent()` 也使用 `with self._lock`。

### LVT-025 测试用例仍缺少边界值覆盖
- **文件:** [tests/test_api.py](../../tools/local-video-toolkit/tests/test_api.py)
- **说明:** 已增加 `concurrency=99`（超上限）和长视频确认测试。仍缺失: `segmentCount=201`（超上限）、`concurrency=0`（边界下限）。
- **建议:** 补充 `test_validate_job_rejects_segment_count_exceeds_max` 和 `test_validate_job_rejects_concurrency_zero`。

### LVT-027 缺少 confirm flags 重试流程端到端测试
- **文件:** [test-cases.md](../tests/2026-06-07-local-video-toolkit-test-cases.md)
- **说明:** LVT-JOB-007/008 测试首次拒绝（flag=false），LVT-UI-007 测试警告展示。缺少"首次拒绝 → 展示警告 → 用户确认 → 携带 flag=true 重试 → 成功创建"的完整流程测试。

### LVT-029 **(新)** validate_job_request 的磁盘/长视频检查是死代码 — **严重**
- **文件:** [main.py:82](../../tools/local-video-toolkit/app/main.py#L82) vs [schemas.py:43-47](../../tools/local-video-toolkit/app/schemas.py#L43-L47)
- **说明:** `validate_job_request` 接受可选的 `duration_seconds` 和 `has_enough_disk_space` 参数，但 `main.py:create_job` 调用时从不传递。长视频（12h+）确认和磁盘空间检查逻辑已实现但永远不会被触发。UI 的 `confirmLongVideo`/`confirmDiskEstimate` 复选框形同虚设。
- **建议:** 在 `create_job` 中：先调用 FFprobe 获取时长传入 `duration_seconds`，并实现磁盘空间估算逻辑传入 `has_enough_disk_space`。或将这些检查移到 executor 的任务创建阶段。

### LVT-031 **(新)** `POST /api/files/pick` 是 503 占位
- **文件:** [main.py:98-100](../../tools/local-video-toolkit/app/main.py#L98-L100)
- **说明:** 设计定义 `POST /api/files/pick` 应调用 PowerShell 原生文件对话框返回选中路径。实现直接返回 503 "File picker is not available yet"。手动输入可用，但文件选择器功能缺失。
- **建议:** 实现 PowerShell `System.Windows.Forms.OpenFileDialog` 调用，或在 README 中明确说明文件选择器为后续版本功能。

### LVT-032 **(新)** executor 未实现磁盘空间预估
- **文件:** [executor.py](../../tools/local-video-toolkit/app/executor.py)
- **说明:** 设计 Section 6 step 3 要求 "Estimate output size and compare it with available disk space for the output drive"。`schemas.py` 预留了 `has_enough_disk_space` 参数但 executor 和 main.py 均无磁盘空间估算逻辑。
- **建议:** 在 executor 或 main.py 中增加 `shutil.disk_usage()` 检查，估算输出大小 = 源视频 × segment 数 + 每段帧数 × 平均帧大小。

---

## 5. Local Video Toolkit 状态汇总

| 类别 | 数量 | 编号 |
|------|------|------|
| 代码缺陷 | 3 | LVT-022, 029, 031 |
| 设计待代码实现 | 1 | LVT-015 |
| 工程问题 | 2 | LVT-021, 032 |
| 缺失覆盖 | 2 | LVT-025, 027 |
| 已解决 | 19 | LVT-001~014, 016~020, 023, 024, 026, 028, 030, 033 |
| **待处理合计** | **8** | |

> **严重问题 (1):** LVT-029 (磁盘/长视频检查是死代码)
>
> **整体评估:** 本轮提交修复了 stage-progress 相关的 3 项缺陷（LVT-028/030/033）：executor 现在按设计设置 `stage` 字段并贯穿完整生命周期（queued → probing → splitting_frames → merging → reporting → completed），`build_job` 初始化 stage/units，app.js 渲染进度条和 stage 标签。剩余问题集中在磁盘检查死代码（LVT-029）和工程细节。
>
> **全项目总计: 23 (主平台) + 8 (LVT) = 31 项待处理**

