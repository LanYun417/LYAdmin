# 环境与代码地图

## 第一次运行

- 从根 `package.json` 的 `engines` 和 `packageManager` 取版本。当前为 Node.js 24+、pnpm 12+，根目录有唯一的 `pnpm-lock.yaml`。在干净检出中用 `pnpm install --frozen-lockfile` 安装整个工作区。新增依赖时指定所属包，核对锁文件与依赖基线。
- 只做阅读、定位或前端静态检查时可跳过数据库初始化。需要运行服务时参考根 `README.md` 的“快速开始”。仅在缺失时从 `ly-admin-api/.env.example` 创建本地 `.env`。配置独立的 MySQL 8 开发库、`DB_*`、互不相同的 `JWT_ACCESS_SECRET` 和 `JWT_REFRESH_SECRET`。不要把密钥、登录态、客户数据写到代码、示例或报告中。
- 新空库按 [数据变更](database.md) 部署迁移、生成客户端、同步注释。启动会执行种子，已有库先核实迁移记录。需要共享会话等功能时按环境配置 Redis，生产默认要求 Redis 和同源 HTTPS。
- `pnpm run dev` 由 `scripts/dev.mjs` 先探测 `/api/health/live`，可能复用已有后端，再启动 Web。默认 API 端口 3100、Web 端口 5173。联调前确认已运行实例指向预期环境。独立启动可用 `pnpm run dev:api` 或 `pnpm run dev:web`。存活探针只说明进程能响应，继续看 `/api/health/ready` 和实际请求。
- 后端全局装配在 `ly-admin-api/src/main.ts`、`app.setup.ts`、`app.module.ts`。Web 入口为 `ly-admin-web/src/main.ts`，代理和自动导入查 `ly-admin-web/vite.config.ts`。开发时前端以 `/api` 为默认基础地址，页面代码使用相对业务路径。

## 从需求找到相邻实现

表中后端默认相对 `ly-admin-api/src/modules/`，前端相对 `ly-admin-web/src/`。模块目录名、请求路径、菜单路径经常不同。对后端目录名执行 `node .agents/skills/ly-admin-dev/scripts/locate.mjs users` 可以定位用户模块及共享调用方。

| 需求                               | 后端入口                                 | 前端入口或提示                                                            |
| ---------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------- |
| 标准 CRUD、内置参数、字典下拉      | `config`、`dict`                         | `views/system/config`、`api/dict.ts`、`composables/useDict.ts`            |
| 账号、名单与 CSV、角色授权、部门树 | `users`、`roles`、`depts`                | `views/system/user`、`views/system/role`、`views/system/dept`             |
| 菜单、按钮和额外授权               | `menu`、`roles`、`users`                 | `views/system/menu`、`store/modules/permission.ts`、`utils/permission.ts` |
| 管理企业、功能开关、人数上限       | `tenants`，另看后端 `src/common/tenant/` | `views/tenants`、`api/tenants.ts`                                         |
| 登录、个人中心、二次验证           | `auth`、`profile`、`mfa`                 | `views/login`、`views/profile`、`store/modules/user.ts`                   |
| 外部身份、开放接口和访问控制       | `sso`、`ldap`、`api-key`、`ip-rule`      | `api/sso.ts`、`api/ldap.ts`、`api/open.ts`、`api/ipRule.ts`               |
| 站内信、实时事件、仪表盘           | `notice`、`sse`、`dashboard`             | `views/system/notice`、`composables/useSse.ts`、`views/home`              |
| 文件、分片上传、下载中心           | `files`、`export`、`logs`                | `views/files`、`views/log`、`api/exportTask.ts`                           |
| 任务、监控、告警、健康检查         | `task`、`monitor`、`alert`、`health`     | `views/monitor`、`views/system/task`、`views/system/alert`                |
| 队列和通用导入                     | 后端 `src/common/queue/` 及其 `import/`  | `views/system/queue`、`views/system/import`                               |
| 生成器、在线接口文档               | `gen`、`docs`                            | `views/tool`、`views/docs`                                                |

若 Node 不可用，在源码内搜索 `system:config:edit` 可定位示例的菜单种子、接口和按钮。查 HTTP 路径时同时搜 `@Controller('configs')` 和 `/configs`。避开 `src/generated/`、`*.generated.ts`、`public/vditor/` 和构建输出。脚本只提供静态线索，间接调用、跨模块事件与动态权限仍需读代码。

## 选择已有代码还是代码生成器

- 小改直接沿现有模块做。需求对应一张已有业务表和标准增删改查时，可参考 `ly-admin-api/src/modules/gen/gen.templates.ts` 与 `gen.writer.ts`，先看预览。生成器的“生成到项目”会写源码，检查冲突和覆盖选项，避免覆盖人工改动。
- 检查返回的 `manualSteps` 和实际差异，逐项核对 `app.module.ts` 的模块导入与注册、`prisma/schema/generated.prisma`、`src/prisma/seed.service.ts` 的菜单及页面接口。保留已有 `[GEN-ANCHOR]`。手写业务模型放独立的领域文件。
- 检查生成结果的字段可写性、租户归属、权限码、分页上限、默认排序、移动端和语言包。生成器输出不能替代迁移 SQL、存量授权方案和测试。改模板时也检查 `ly-admin-api/test/gen-i18n.spec.ts`。

更多约定见 `knowledge/前端开发规范/00-导读.md`、`knowledge/后端开发规范/00-导读.md` 和 `knowledge/后端开发规范/11-代码生成器.md`。
