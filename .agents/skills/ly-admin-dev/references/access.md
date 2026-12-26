# 权限与多租户

后端路径相对 `ly-admin-api/src/`，前端路径相对 `ly-admin-web/src/`。对一个新动作分别回答谁能登录、企业是否开通、角色是否获准、对象是否可见，以及修改后哪些缓存需要失效。

## 登录与身份

- `common/auth/auth.guard.ts` 负责身份、强制改密、MFA 和企业路由限制，随后 `permission.guard.ts` 判断权限码。保留 `app.setup.ts` 与 `app.module.ts` 的安全头、请求来源、IP 策略、限流及全局异常处理。只有明确公开的接口才用 `@Public()`。
- 浏览器入口在前端 `api/request.ts` 和 `utils/auth.ts`，服务端对应 `common/auth/browser-session.ts`。登录、MFA 验证、SSO 兑换发送 `X-Ly-Session: start`，后续携带会话标记并配合 HttpOnly、SameSite=Strict Cookie。保持刷新、跨标签退出和旧请求失效语义。Web 存储只保存会话标记，令牌不写入前端持久化存储、URL、日志或错误提示。
- API 客户端遵循原有 Bearer 契约，API Key 有自己的范围限制。原生 EventSource 的同源只读通道由现有 SSE 会话逻辑处理。上线时前后端会话协议需兼容，维持生产 HTTPS、可信代理和 Redis 会话校验配置。
- 平台管理操作参考 `modules/tenants/tenants.controller.ts` 的 `PlatformAdminGuard` 和 `isPlatformAdmin(req)`。平台内置管理员、平台超管角色、企业管理员 `tenant_admin` 和普通员工权限有别，不要用客户端布尔值、用户名或单个角色判断替代平台管理校验。

## 权限、菜单与数据范围

1. 在 `prisma/seed.service.ts` 的 `MENU_TREE` 定义目录、菜单和按钮。统一菜单 key、页面路径、组件标识和权限码。常见后缀为 `list/query/add/edit/remove`，导出、批量操作或敏感设置按实际授权单独定义。核对 `ROLE_SEEDS` 和已有角色的增量授权影响。
2. 接口声明 `@RequirePermissions('system:config:edit')`。多个权限码按任意一个命中处理。方法元数据可以覆盖类声明。未声明时权限守卫不附加权限码要求，管理动作要显式保护。个人资源还需校验当前用户归属。平台专用功能可有额外守卫。
3. `common/auth/effective-menu.ts` 统一角色菜单并集与用户额外授予或撤销。前端路由、按钮、后端权限均应遵循相同有效授权。不能只测试具有通配权限的超管。更改授权后按 `AuthCacheService.invalidate(userId?)` 的作用范围失效缓存，部门树变化检查 `DataScopeService.invalidateDeptCache()`，同步刷新前端菜单与权限。
4. `DataScopeService.getDataScope(authUser)` 返回 `all`、`dept` 或 `self`。根据业务将它映射为部门、经办人、创建人等实际归属字段。用户筛选条件只能缩小范围。列表、总数、详情、修改、删除、导出、关联选择器和批量操作使用同一可见性规则。`all` 仍受企业边界限制。

## 新增企业可选功能

多租户总开关由平台“租户管理”维护，`modules/tenants/tenants.service.ts` 的 `setMode` 更新 `TenantSetting` 和版本，未开启时保留单平台使用。业务代码不要再加另一套总开关。

| 位置                                                     | 需要同步的内容                                                                                                   |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `common/tenant/tenant-context.ts` 的 `FEATURES`          | 定义新的可选功能标识。当前有 `dict/config/notice/files/logs`。沿用已有功能时复用其标识                           |
| `tenantMenuFilter`                                       | 明确父目录、页面路径及按钮权限前缀，避免误授相邻业务                                                             |
| `allowTenantRoute`                                       | 以 `@Controller` 路径和处理函数名决定可用动作。重命名函数也要查引用。保留只开放部分方法的例外                    |
| `modules/tenants/tenants.dto.ts` 与 `tenants.service.ts` | 校验开通参数和默认功能。新企业按功能菜单模板创建角色，实际使用仍受开关过滤。核对既有企业的角色菜单并设计升级处理 |
| 前端 `api/tenants.ts` 和 `views/tenants/index.vue`       | 更新 `featureNames`、类型、开通和编辑表单，明确默认是否开启，验证保存回显                                        |

仅平台可用的模块保留平台限制。对个人通知、字典取数等已有例外，逐个核对控制器规则，不扩大整组接口的开放范围。

## 数据隔离

- `currentTenant()` 来源是认证后绑定的上下文。`tenantId()` 在平台为 `0n`，不代表所有企业。普通业务请求不接收客户端提供的企业归属作为可信查询条件。开通、切换和管理企业走专门的平台入口。
- `prisma/prisma.service.ts` 通过 `prisma/tenant-query.ts` 的 `scopeQuery` 识别带 `tenantId` 的模型，约束顶层查询与写入，禁止变更归属。企业对无此字段的模型默认受限，`Menu` 和 `Tenant` 的部分读取有专门规则。复合唯一查询要显式提供正确的复合键。
- 嵌套写入、关联 ID、表间关系、原生 SQL、文件路径、搜索索引及缓存都需分别核实归属。原生 SQL 使用参数绑定和明确的企业条件。业务代码复用注入的 PrismaService，避免另建无范围约束的客户端。企业新增用户的事务参考 `common/tenant/tenant-limits.ts`，在首次读取前调用 `checkUserLimit`，批量入口同样遵守人数上限。
- 缓存键可用 `tenantKey`，再按业务加入用户、数据范围和过滤条件。后台任务使用可信上下文，`withinTenant(scope, async () => …)` 内等待查询执行完毕。平台维护任务需要遍历工作区时查 `common/tenant/tenant-directory.service.ts` 的 `forEachWorkspace`，它先处理当前空间，平台调用才继续遍历企业。

## 验收

在隔离测试环境用平台、企业 A、企业 B 的数据夹具验证。覆盖总开关关闭与开启、功能关闭与开启、普通角色和管理员、同名业务编号、本人及部门范围、角色变更、企业停用或到期。确认每个入口的列表和总数一致，独立作用域的数据与文件互不混用，未获准动作不改变数据。重点测试 `tenant.spec.ts`、`effective-menu.spec.ts`、`permission-coverage.spec.ts`、`browser-session.spec.ts` 及 [真实租户测试条件](verification.md)。

更多历史约定见 `knowledge/后端开发规范/05-鉴权与权限.md`。
