# 两个二次开发实例

以下为示范需求，描述如何在当前工程中落地。只实施用户实际要求的功能。命令从仓库根运行。下文的 API 目录指 `ly-admin-api/src/`，Web 目录指 `ly-admin-web/src/`。

## 实例一，在参数管理增加“是否内置”筛选

先运行 `node .agents/skills/ly-admin-dev/scripts/locate.mjs config`。从 `system:config:list` 和 `/configs` 核实入口。此例复用现有 `SysConfig.systemFlag`，无需新表、菜单、角色或写入权限。

| 位置                                      | 示例改动                                                                                                                     |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Web `types/api.ts`                        | `SysConfigItem` 已有 `systemFlag`。在 `ConfigQuery` 增加 `systemFlag?: 0 \| 1`，保持创建和更新载荷的只读边界                 |
| Web `views/system/config/index.vue`       | 在 `useTable` 的默认查询中声明可清空的 `systemFlag`。在 `#filter` 中添加选择器，内置传数字 1，自定义传数字 0，全部省略该字段 |
| Web `api/config.ts`                       | 确认 `getConfigListApi` 已透传查询对象。无需再写一套请求或在当前页手工过滤                                                   |
| API `modules/config/config.controller.ts` | 沿用 `@Get()` 和 `@RequirePermissions('system:config:list')`，更新真实查询说明                                               |
| API `modules/config/config.service.ts`    | 在 `listConfigs` 对可选值显式解析，添加到列表和总数共用的 `where`。不改变按键取值和编辑逻辑                                  |

后端示意代码适用于该控制器当前使用的原始查询对象。这里约定空串即不筛选，其他非 0/1 值返回参数错误。

```ts
const flag = query.systemFlag;
if (flag !== undefined && flag !== '' && flag !== '0' && flag !== '1') {
  throw AppException.badRequest('是否内置只能是 0 或 1');
}
const where = {
  ...(configName ? { configName: { contains: configName } } : {}),
  ...(configKey ? { configKey: { contains: configKey } } : {}),
  ...(flag === '0' || flag === '1' ? { systemFlag: Number(flag) } : {}),
};
```

前端直接传 `systemFlag: p.systemFlag`。不要写 `p.systemFlag || undefined`，否则自定义参数会被当成没有筛选。清空时把选择器的空值归一到 `undefined`。测试至少放一条内置、一条自定义和另一企业的数据。检查全部、0、1、非法值、组合查询、第一页和第二页的总数、清空后回第一页。验证窄屏可操作性和无管理权限时的既有行为。

## 实例二，新增按企业开通的设备台账

示例范围为设备编号、名称、所属部门、负责人、启用状态和备注。平台可独立使用，企业按功能开通，同一企业内编号唯一。这里采用部门和负责人作为数据范围依据，实际需求若采用其他归属字段，先调整下面的范围映射。

### 1. 先固定跨端约定

| 层           | 示例值                                                                                                            |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| 模型与表     | `Equipment`、`biz_equipment`，独立领域文件 `ly-admin-api/prisma/schema/equipment.prisma`                          |
| API 模块     | `modules/equipment/`，`EquipmentModule`，`@Controller('equipment')`                                               |
| 菜单         | 目录 `/business`，页面 `/business/equipment`，组件 `business/equipment/index`，路由与组件名 `BusinessEquipment`   |
| Web          | `api/equipment.ts`、`views/business/equipment/index.vue`、`views/business/equipment/components/EquipmentForm.vue` |
| 企业功能标识 | `equipment`，与现有企业开关、角色绑定分开处理                                                                     |

| 操作 | HTTP                        | 权限码                      |
| ---- | --------------------------- | --------------------------- |
| 分页 | `GET /api/equipment`        | `business:equipment:list`   |
| 详情 | `GET /api/equipment/:id`    | `business:equipment:query`  |
| 新增 | `POST /api/equipment`       | `business:equipment:add`    |
| 编辑 | `PUT /api/equipment/:id`    | `business:equipment:edit`   |
| 删除 | `DELETE /api/equipment/:id` | `business:equipment:remove` |

若编辑需要先加载详情，确保具有编辑权的角色也能调用相应读取接口。部门、负责人选择应复用面向业务的受限选项接口，避免为一个下拉框开放整个用户管理模块。

### 2. 建立数据与业务逻辑

1. 按 [数据变更](database.md) 定义 `tenantId`、主键、`code`、`name`、`deptId`、`ownerId`、`status`、`remark` 和时间戳。示例用 `@@unique([tenantId, code])`，按常用查询检查 `[tenantId, deptId, id]` 等索引。关联部门与人员同时校验归属。生成迁移并检查新库与升级库。
2. 在 API 模块中建立 DTO、Controller、Service、Module，在 `app.module.ts` 注册。复用 [服务端开发](backend.md) 中的分页与异常。入参不接受租户归属，编号去空白、长度与库列一致，状态明确允许值。创建和编辑复用关联校验，处理并发编号冲突。
3. 将 `DataScopeService.getDataScope` 的结果映射成不可被前端覆盖的查询条件。`dept` 限定 `deptId`，`self` 限定 `ownerId`。详情、删除和编辑检查原数据的范围，转移部门或负责人还要检查目标范围。检查写操作的审计记录、事务和异常。
4. 给接口补说明，运行 `pnpm --dir ly-admin-api run docs:gen`。同步列表项、`PageResult`、编辑与新增类型。对外只返回页面真正需要的字段。

### 3. 让功能在正确的用户界面出现

1. 在 `prisma/seed.service.ts` 的菜单树增加或复用目录、页面与按钮，写中英文菜单名。确认哪些内置角色应该得到授权。按 [权限与多租户](access.md) 接入 `FEATURES`、`tenantMenuFilter`、`allowTenantRoute`、企业表单和现有企业的升级方案。验证关闭功能后企业不可再调用。
2. 按 [前端开发](frontend.md) 连接 `useTable`、`TablePage`、`FormDialog` 和 `ConfirmButton`。筛选按名称、状态、可见部门组合，创建和编辑提交不同载荷。删除后刷新当前页，正确处理末行与失败。路由来自菜单，避免重复注册静态页面。
3. 验证角色改变、功能切换、刷新和直接访问页面时的菜单、按钮与接口结果。检查窄屏筛选、长编号、表单校验、禁用状态、确认操作和只读状态。

### 4. 定义能说明功能成立的测试

- 同一企业两条同编号记录只有一条创建成功。不同企业可使用同编号，查询、总数、修改和删除各自独立。
- 本人、部门、全部三个范围的数据集合符合示例约定，越出范围的操作不修改数据。普通只读用户只有查看能力。
- 空库首次启动、已有角色和自定义权限升级、企业开通前后、功能关闭后各验证一次。重复启动不产生重复菜单。
- `pnpm --dir ly-admin-api run typecheck`、两端相关测试、前端类型检查、权限与文档检查、必要的真实数据库和浏览器测试见 [验证与交付](verification.md)。
