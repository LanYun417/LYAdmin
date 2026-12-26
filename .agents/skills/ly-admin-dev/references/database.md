# 数据变更与存量升级

路径相对 `ly-admin-api/`，命令从仓库根运行。先区分只改查询、改模型、改初始数据三类需求。仅新增已有字段的筛选时通常无需迁移。

## 连接和模型

- CLI 入口 `prisma.config.ts` 指向 `prisma/schema/` 和 `prisma/migrations/`。CLI 优先使用 `DATABASE_URL`，未设置时由 `DB_*` 组装。运行期 `src/prisma/prisma.service.ts` 使用数据库适配器，从 `src/common/config/db-config.ts` 读取 `DB_*`。还要核对注释脚本与运行时是否连接同一库。检查实际生效的环境和目标库，确认是获准使用的开发或测试实例。不要展示连接串和口令。
- `prisma/schema/base.prisma` 定义生成器和 MySQL 数据源。按领域改已有文件或新建独立 `.prisma`。`generated.prisma` 留给生成器。模型和字段写 `///` 注释，沿用 `@map`、`@@map`、时间戳和长度约定。对 MySQL 的 JSON、TEXT、BLOB 等字段核对目标版本允许的默认值，必要时由创建逻辑显式赋值。
- 可归属企业的数据参照 `prisma/schema/system.prisma`，使用 `tenantId BigInt @default(0) @map("tenant_id") @db.BigInt`。业务编号通常按 `@@unique([tenantId, code])` 唯一。父子表可通过父表 `@@unique([tenantId, id])` 与同租户复合外键保持一致，明确中间表和删除语义。为常用范围、排序和关联建匹配索引。
- 新增非空列、收窄类型、改名、改唯一范围前，检查旧值、重复值和历史数据归属。对于带数据的表先兼容扩展，分批回填，核对计数与归属，再收紧约束。不要把无法确定所属公司的旧记录直接归入某个公司。

## 按目标选择命令

### 只校验模型或更新客户端

```sh
pnpm --dir ly-admin-api exec prisma validate
pnpm --dir ly-admin-api run prisma:generate
pnpm --dir ly-admin-api run typecheck
```

客户端输出在 `src/generated/prisma/`。仓库跟踪生成代码，使用工作区锁定的版本生成并检查差异。不要手改生成文件来消除类型错误。新模型加入后同步核对 `src/prisma/tenant-query.ts` 的模型识别。

### 开发新迁移

在独立开发库检查 `pnpm --dir ly-admin-api run migrate:status`。先有可用的迁移基线和影子库权限。示例使用描述性迁移名称。

```sh
pnpm --dir ly-admin-api exec prisma migrate dev --name add_equipment --create-only
```

审查生成的 `prisma/migrations/<时间戳>_add_equipment/migration.sql`，重点核对意外删表、列重建、索引、外键、锁表和数据回填。确认后在开发库用 `pnpm --dir ly-admin-api run migrate:dev` 应用，再生成客户端并同步注释。提交模型、迁移和应跟踪的生成物。已部署的迁移以新迁移修正。

### 全新空库、已有完整迁移历史的环境与 CI 验证库

以下操作中 `migrate:deploy` 和 `prisma:comments` 会改库。在目标和操作都已明确时执行。CI 的漂移检查应在应用迁移后运行。

```sh
pnpm --dir ly-admin-api run migrate:deploy
pnpm --dir ly-admin-api run prisma:generate
pnpm --dir ly-admin-api exec prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code
pnpm --dir ly-admin-api run prisma:comments
pnpm --dir ly-admin-api run prisma:comments:check
```

`prisma:comments` 会把 `///` 转为库内 COMMENT，`prisma:comments:check` 只查漂移。启动服务会执行种子，也可在目标明确时用 `pnpm --dir ly-admin-api run seed`。区分结构已同步和种子已执行两个结果。

### 历史 db push 库或迁移漂移

查看 `migrate:status`、已应用的迁移、当前库与仓库模型差异，核实备份与恢复方式。遇到重置提示、未知数据损失或基线不明时保留原库，在副本上确认修复路径。`prisma:push` 直接同步表结构，无法替代迁移历史。不要用重置库、强制丢弃数据或把未执行迁移标为已应用来通过校验。

## 种子升级

- `prisma/seed.ts` 是手动入口，实际逻辑在 `src/prisma/seed.service.ts`。`seedMenu` 按名称、父 ID、菜单类型复用节点，已有英文名为空时可补齐。修改现有节点的路径、权限码或中文名要给出存量升级办法，避免重复节点和悬空角色绑定。
- `seedRole` 对已有内置角色调用 `grantMissingSeedMenus`，按当前种子补齐缺失关联，保留额外授权。把新权限加入默认角色会影响已有同名角色，先核对授权范围。显式恢复默认授权属于独立操作。自定义角色、已开通企业和新企业分别验证。
- 默认参数和字典也要检查既有值是否保留，确认平台与企业初始化入口。验证空库初始化、含自定义值的旧库升级、重复执行三种状态，比较授权和数据结果。

参考 `knowledge/后端开发规范/07-数据层与Prisma.md`、`ly-admin-api/scripts/prisma-comments.ts` 和 `.github/workflows/ci.yml`。
