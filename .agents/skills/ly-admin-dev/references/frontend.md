# 前端开发

路径相对 `ly-admin-web/src/`，命令从仓库根执行。先读同类页面及其子组件。普通列表从 `views/system/config/index.vue` 入手，复杂授权看 `views/system/role/components/PermissionDrawer.vue`，跨页面状态看 `store/modules/notice.ts`。

## 页面、路由与状态

- 使用 Vue 3 `<script setup lang="ts">`、Pinia、Vue Router、Element Plus 和项目现有样式。`ly-admin-web/vite.config.ts` 配置 `@/`、Vue、Router、Pinia、VueUse 自动导入以及组件解析。业务模块按邻近文件显式导入。`auto-imports.d.ts`、`components.d.ts` 由插件生成，出现差异检查真实引用和生成环境。
- 业务页面放 `views/<目录>/<页面>/index.vue`，保留单根元素供 Layout 下的过渡使用。局部表单、抽屉放同级 `components/`。通过菜单生成动态路由，`router/routes.ts` 主要处理固定页面和布局。业务菜单的 `component` 写 `system/config/index` 这样的相对标识。
- `store/modules/permission.ts` 通过 `import.meta.glob('/src/views/**/*.vue')` 匹配组件。路径 `/system/config` 默认生成路由名 `SystemConfig`，页面用 `defineOptions({ name: 'SystemConfig' })` 对齐。已有例外查 `ROUTE_NAME_OVERRIDES`。切换标签检查 KeepAlive 缓存、刷新、关闭再打开和直达链接。
- `router/guard.ts`、`store/modules/user.ts`、`utils/menuCache.ts` 管理登录态与菜单装载。按钮用 `v-permission="'system:config:edit'"`，整列或条件组合用 `hasPermission`。多人共用浏览器时验证登出和换企业后，菜单、字典、表格列偏好与请求结果的隔离。
- 页面局部数据留在页面，确需跨页共享再放 store。新增缓存定义所有者、失效条件及上限，特别处理登出、切换企业、切换账号和异步响应晚到。

## 对接接口

1. 先对照后端返回类型，在 `types/api.ts` 或已有领域类型中定义列表项、查询参数、创建和编辑载荷。标清日期格式、空值、枚举、数字与字符串边界。不要把完整列表行回传给更新接口。
2. 在 `api/<领域>.ts` 复用 `api/request.ts` 的 `get/post/put/del`。`get`、`del` 的第二个参数是查询对象，`post`、`put` 为请求体。`get<PageResult<SysConfigItem>>('/configs', params)` 已经返回业务数据。不要重复拼 `/api` 或再读 `res.data.data`。
3. 统一请求层处理会话、时区、刷新、进度和错误。仅后台读数等允许静默失败的请求使用 `silent`，给出失败后的 UI 状态。下载查看 `utils/download.ts` 和已有 Blob 调用方，区分文件与错误响应。避免在页面重复弹出拦截器已给出的错误。
4. 写操作提交期间防重复。成功后按需重取本页、详情、树、关联下拉和角标。改字典后调用 `refreshDictCache` 同步已挂载的选项，退出登录或切换会话时用 `clearDictCache` 清空缓存。若撤销操作或请求失败，保持可继续编辑的状态。

## 按组件定位

1. 登录后打开 `/gallery`，或直接读 `gallery/catalog.ts` 与 `gallery/examples/<Name>Example.vue`。示例用本地数据，接入时替换为业务 API，核对权限、租户归属、数据范围和错误处理。
2. 运行 `node .agents/skills/ly-admin-dev/scripts/locate.mjs --component ProTable` 定位源码、示例、调用方和测试。用 `--components` 列出可查询的组件，嵌套引用仍需继续追踪。
3. 常规列表选 `ProTable`，传 `TableColumn<T>[]`、`FormField<Q>[]`、`initialQuery` 和 `request`。复杂树表、展开行和自定义分页选 `TablePage` + `useTable`。`SearchForm` 已统一处理提交，避免再给同一筛选输入绑定回车。接口返回完整数组时在 `TablePage` 关闭分页。列偏好用独立 `storageKey`。
4. 独立表单用 `ProForm`，放入 `FormDialog` / `FormDrawer` 时启用 `fields-only`，校验与提交交给外层。跨页选取用 `TableSelect`，单选和多选都传行数组。子表草稿用 `EditableTable`，金额用 `AmountInput` 并保留十进制字符串。
5. 已有选项时给 `DictSelect` / `DictRadio` / `DictCheckbox` / `DictTag` 指定 `options`，需要远程字典时传 `dictType`。搜索和回显参考 `RemoteSelect`、`UserSelect`、`RoleSelect`、`DeptSelect`。只有具备用户列表权限的页面才开启 `UserSelect.paged`。
6. 复用 `PermissionButton`、`ConfirmButton` 和 `StatusSwitch` 时核对权限与二次确认，异步回调需返回实际请求的 Promise。导出用 `ExportButton`，附件选 `FileUpload` / `ImageUpload`，导入选 `ImportDialog` 或内嵌 `ImportPanel`。移除附件仅解除引用。日志比较用 `DiffViewer`，展示前由服务端脱敏。
7. 新增公共组件时同步 `gallery/catalog.ts`、可运行示例、接口文档和测试。使用 `pnpm --dir ly-admin-web run test:generated` 校验变更后的生成模板。完整选型见 `knowledge/前端开发规范/20-业务组件封装.md`。

## 列表与表单

```vue
<script setup lang="ts">
import { getConfigListApi } from '@/api/config';
import { useTable } from '@/composables/useTable';

const { loading, list, total, query, search, reset, getList, changePage, changePageSize } = useTable(
  (p) => getConfigListApi({ page: p.page, pageSize: p.pageSize, configName: p.configName.trim() || undefined }),
  { configName: '' },
);
</script>
```

这段只演示数据绑定。完整模板参照 `views/system/config/index.vue`。

- `useTable` 默认挂载取数，内置请求序号保护和重置。筛选调用 `search` 回第一页，连续输入用 `searchInput`，修改后刷新用 `getList`。清空筛选时确保字段恢复初始值。删除最后一行时处理空页，快速切换选择器时防止旧响应覆盖新值。
- `components/TablePage/index.vue` 绑定 `v-model:current-page="query.page"`、`v-model:page-size="query.pageSize"`、`loading/data/total` 及 `search/reset/size-change/current-change` 事件。`#filter` 放筛选，`#toolbar` 放操作，默认插槽放列。需要可选列时看 `useTableColumns` 和 `ColumnSettings`。
- 表单优先复用 `FormDialog`。传 `v-model`、`:form`、`:rules` 和 `:on-confirm="handleSubmit"`，让回调返回提交 Promise。失败需向组件传递拒绝才能保持打开。自定义内容用 `BasicDialog`。危险动作参考 `ConfirmButton`。切换新增与编辑时重置校验、只读字段和旧的详情请求。
- 状态选项和标签优先使用 `useDict`、`useStatusDict` 与 `DictTag`。复用已有格式化器。新增可翻译文案保持 `locales/zh-CN.ts` 与 `locales/en-US.ts` 的键和占位符一致，菜单同步 `menuNameEn`。检查中英文长文本和空值。

## 布局与速度

- 沿用现有 Tailwind、组件样式和主题变量，支持亮暗主题。内容列可收缩，筛选与按钮可换行。表格在自身容器横向滚动，宽操作列用 `useWideActionColumn()` 绑定 `:fixed`。按需复用 `useFillContentHeight` 和 `useResponsiveSize`，避免给页面固定桌面宽度。
- 至少覆盖任务相关的窄屏和桌面。建议另测 320、390、768、1024、1440 像素及手机横屏。实际点开弹窗、下拉、日期选择、分页和确认按钮，检查键盘焦点、滚动、长内容及加载、空态和失败重试。不要仅靠隐藏整页溢出修复布局。
- 页面路由懒加载。命令式 `ElMessage`、`ElMessageBox` 从 `@/utils/element` 引入。图表查 `utils/echarts.ts`、`composables/useChart.ts`。避免从包根全量导入 ECharts、Element Plus 或 lodash。高频请求去重，隐藏或销毁时释放订阅、计时器与图表。
- 工作台内置图标走 `styles/workspace-icons.scss`，自定义菜单仍可触发字体回退。首页图表参考 `views/home/connection.ts` 与 `views/home/components/LiteTrend.vue`，保留手动切换和数值读取。变更拆包后检查首次登录、首页刷新和按需弹出的主题色面板。
- 入口体积与低带宽实测步骤见[性能与并发](performance.md)。性能需求用同一数据规模和环境比较首屏请求、构建产物、交互等待及重复请求。运行 `pnpm run guard:perf` 和构建后的 `pnpm run guard:bundle`。门禁通过不能证明真实加载时间已改善。

扩展阅读见 `knowledge/前端开发规范/` 的 `07-VueRouter路由.md`、`11-Axios请求封装.md`、`17-性能优化规范.md` 和 `20-业务组件封装.md`。
