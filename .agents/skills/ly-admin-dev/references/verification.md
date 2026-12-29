# 验证、排错与交付

命令均在仓库根运行。先看本次影响的代码、`package.json`、两个子包的脚本和 `.github/workflows/ci.yml`。下面用于选择检查，不要求每次改文档都启动应用。记录实际命令、结果、跳过项和原因。

## 按改动选择

| 范围                         | 首轮验证                                                 | 需要扩大验证时                               |
| ---------------------------- | -------------------------------------------------------- | -------------------------------------------- |
| Markdown、项目技能、工具脚本 | 校验链接、格式和示例。脚本执行正常输入、空结果、错误输入 | 对照干净检出确认所引用资源已跟踪             |
| DTO、服务、控制器            | API 类型、lint、相关 Vitest，核对生成文档                | 契约、权限和受影响接口 E2E                   |
| Prisma、迁移、种子           | 见 [数据变更](database.md)，检查迁移 SQL、类型与既有值   | 空库、旧库副本、重跑种子、注释漂移及并发写入 |
| 菜单、会话、数据权限         | 角色与用户覆盖、登录刷新、企业开关和缓存                 | 隔离库中执行租户 E2E，验证普通用户与管理员   |
| 页面、组件、样式             | Web 类型、相关 Vitest、ESLint、Stylelint、语言包         | 桌面和移动真实交互，构建和体积预算           |
| 日志、上传、导出、任务       | 聚焦单测，加入容量边界、错误、重复和恢复场景             | 隔离目录与测试库中的业务流程，观察资源回收   |
| 依赖、公共代码、发布         | 扩展到受影响包的完整检查和根门禁                         | 对照 CI，核对生产构建、升级顺序和回退条件    |

### 后端

```sh
pnpm --dir ly-admin-api run typecheck
pnpm --dir ly-admin-api run lint
pnpm --dir ly-admin-api exec vitest run test/tenant.spec.ts test/effective-menu.spec.ts
pnpm --dir ly-admin-api run test
```

按范围替换测试路径。`ly-admin-api/test/` 中另有 `browser-session.spec.ts`、`permission-coverage.spec.ts`、`seed-role.spec.ts`、`log-retention.spec.ts`、`log-privacy.spec.ts`、`user-list-import.spec.ts`、`query-performance.spec.ts` 和 `docs-gen.spec.ts`。涉及接口定义时运行 `pnpm --dir ly-admin-api run docs:gen`，审查两个输出的变化。`pnpm --dir ly-admin-api run build` 的 `prebuild` 包含文档和构建信息生成，留意 `src/generated/build-info.ts` 中与任务无关的变化。

### 前端

```sh
pnpm --dir ly-admin-web run type-check
pnpm --dir ly-admin-web exec vitest run test/composables/useTable.spec.ts
pnpm --dir ly-admin-web run test
pnpm --dir ly-admin-web run test:generated
pnpm --dir ly-admin-web exec vite build
pnpm run guard:bundle
```

`test:generated` 在临时目录内生成并严格检查普通表、树表和极简页面，不连接数据库。组件库变更还可执行 `pnpm --dir ly-admin-web exec vitest run test/views/gallery.spec.ts` 核对目录与示例。已有专用浏览器测试环境时运行 `pnpm --dir ly-admin-web exec playwright test e2e/gallery.spec.ts`，检查桌面和手机操作。

`vite build` 写入前端 `dist`，随后预算脚本检查 `ly-admin-web/dist/assets`。完整 `pnpm --dir ly-admin-web run build` 会做类型检查、打包并运行 `scripts/sync-web-dist.mjs`。`build:only` 也会同步。同步会清空并重建目标，先确认 `WEB_DIST_DIR` 的最终值，默认是 `ly-admin-api/web/`。仅校验打包时使用上面的独立 Vite 命令。

### 根目录门禁

```sh
pnpm run format:check
pnpm run lint
pnpm run stylelint
pnpm run guard:deps
pnpm run guard:imports
pnpm run guard:locale
pnpm run guard:perf
git diff --check
git diff --cached --check
```

- `guard:imports` 按 `git ls-files` 确定文件集合。新增文件尚未入索引时可能出现缺失，按交付范围核对要跟踪的文件，获准暂存后再检查。文件大小写按 Linux 检出验证。
- `guard:deps` 对照 `scripts/deps-baseline.json`。确实需要依赖变更时核对三个清单、根锁文件和原因，再按仓库规范使用 `pnpm run guard:deps:update`，审查基线差异。不要为通过检查放宽预算或覆盖依赖基线。
- `.prettierignore` 默认忽略 `.agents/`。改共享技能时可显式执行 `pnpm exec prettier --ignore-path .gitignore --check ".agents/skills/ly-admin-dev/**/*.{md,mjs,yaml}"`。若调整模块布局，同时验证入口链接和定位脚本。

## 使用真实服务的检查

1. `pnpm --dir ly-admin-api run test:e2e` 使用 `vitest.config.e2e.ts`，会启动应用、执行种子并写真实数据。使用独立测试库，迁移后执行 `pnpm --dir ly-admin-api run prisma:comments`，契约测试会核对表注释。设备数限制与会话画像需要独立 Redis，另行隔离日志、上传和导出目录。测试配置关闭部分限流，只在测试环境使用。筛选单文件可运行 `pnpm --dir ly-admin-api exec vitest run --config ./vitest.config.e2e.ts test/contract.e2e-spec.ts`。
2. `ly-admin-api/test/tenants.e2e-spec.ts` 仅在 `TENANT_E2E=1` 时启用。按测试开头的断言准备独立临时库，主机为 `localhost`，库名匹配 `^ly_admin_tenant_test_[a-z0-9]+$`。要求 Redis 主机为空、验证码关闭、日志保留开启且 MFA 可用。使用临时测试密钥，检查 `DATABASE_URL` 与 `DB_*` 指向一致，迁移后再跑该文件。检查输出中真实执行的用例，跳过不算通过。
3. Web E2E 见 `ly-admin-web/playwright.config.ts` 和 `e2e/global-setup.ts`。准备可用 Chromium 与测试管理员，按需设置 `E2E_ADMIN_PASSWORD`。该配置会复用现有服务，先确认端口上是测试环境。运行 `pnpm --dir ly-admin-web run test:e2e:web`，或用 `pnpm --dir ly-admin-web exec playwright test e2e/mobile.spec.ts --project=mobile-chromium`。桌面项目为 `desktop-chromium`。检查新增页面是否实际在用例覆盖范围内，补充用例或手工交互。
4. `PERF_E2E=1` 的并发回归会改租户开关并写队列，先按[性能与并发](performance.md)准备专用测试库，勿复用普通 E2E 数据或日常开发库。性能比较使用相同数据量、筛选条件和缓存状态。API 记录耗时分布、SQL 次数和响应大小，Web 记录请求数、路由资源和可用时间。无可比测量时只说明实现和预期，不声称具体提升。

## 常见现象与定位顺序

| 现象                           | 先确认                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------ |
| 菜单存在但页面空白、标签不缓存 | 菜单组件标识、路径大小写、动态路由匹配、组件名和 `ROUTE_NAME_OVERRIDES`                    |
| 平台可见，企业不可见           | 总开关、企业状态、功能标识、`tenantMenuFilter`、`allowTenantRoute`、实际角色菜单与用户覆盖 |
| 操作按钮可见但请求失败         | Network 中的实际路径、业务码、权限后缀、详情接口依赖、数据范围和会话状态                   |
| 登录后立刻掉线                 | 同源代理、Cookie 安全属性、会话标记、刷新请求、Redis 可用性及前后端版本                    |
| 本地能跑，干净检出报错         | Git 忽略规则、路径大小写、新模块导入、客户端和文档生成物、锁文件                           |
| 表已建，运行时提示列不存在     | CLI 与运行时的目标库、迁移状态、生成客户端版本、已运行进程                                 |
| 前端构建通过，页面仍是旧版     | `WEB_DIST_DIR`、实际静态服务目录、入口 HTML 缓存以及带哈希资源的发布顺序                   |

## 交付与部署

- 复查 `git status --short`、工作区和暂存差异。保留用户已有改动，排除本地配置、真实密钥、认证文件、日志和测试产物。需要提交时按 `commitlint.config.cjs` 和 `knowledge/Git提交规范/01-提交信息规范.md` 使用 Conventional Commits，例如 `feat(equipment): 新增设备台账`。检查当前分支、远端及授权，避免假定 fork 使用维护者的远端别名。
- 交付说明包括用户实际能做什么、变更范围、验证证据、未覆盖条件、数据库或授权升级要求。涉及不可逆数据变更时明确备份、恢复和兼容顺序。提交与推送分别核实，远端结果以目标仓库的实际提交为准。
- 部署需求再读 `deploy/README.md`、`deploy/docker-compose.yml` 与根 README 的部署章节。检查 MySQL、Redis、一次性迁移及注释同步、API、静态页面的启动依赖。发布后确认 `/api/health/live`、`/api/health/ready`、登录和一条真实业务路径。升级 Web 会话时前后端同步发布，验证旧会话的处理。

进一步参考 `knowledge/后端开发规范/12-工程门禁与自检.md` 和 `knowledge/Git提交规范/03-提交钩子与校验链.md`。
