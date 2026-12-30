<p align="center">
  <img src="ly-admin-web/src/assets/logo.svg" alt="LYAdmin 蓝云后台管理系统" width="480">
</p>

<p align="center"><em>开箱即用的通用后台管理基座</em></p>

<p align="center">
  <strong>简体中文</strong> | <a href="./README.en.md">English</a>
</p>

> 一套开箱即用的通用后台管理基座：JWT 双 Token 鉴权、RBAC + 数据权限、可选多租户与管理员二次验证、系统管理（用户 / 角色 / 菜单 / 部门 / 字典 / 参数）、三类日志、文件管理、通知中心、在线用户与系统监控（CPU / 内存 / 磁盘 / 网络吞吐）、SSE 实时推送（通知 / 监控 / 在线会话）、代码生成器、ECharts 仪表盘与中英双语。前后端 TypeScript 全覆盖，遵循严格分层与统一工程规范。

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-42b883" alt="Vue" height="20">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178c6" alt="TypeScript" height="20">
  <img src="https://img.shields.io/badge/Vite-8-646cff" alt="Vite" height="20">
  <img src="https://img.shields.io/badge/Element%20Plus-2.14-409eff" alt="Element Plus" height="20">
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4.3-38bdf8" alt="Tailwind CSS" height="20">
  <img src="https://img.shields.io/badge/NestJS-12-e0234e" alt="NestJS" height="20">
  <img src="https://img.shields.io/badge/Prisma-7-2d3748" alt="Prisma" height="20">
  <img src="https://img.shields.io/badge/MySQL-8-4479a1" alt="MySQL" height="20">
  <img src="https://img.shields.io/badge/node-%3E%3D24-339933" alt="Node" height="20">
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License" height="20">
</p>

<p align="center">
  <a href="https://admin-d.lanyunx.com/"><strong>在线预览：admin-d.lanyunx.com</strong></a>
  <br>
  <sub>演示账号 <code>visitor</code> / <code>a12345678</code></sub>
</p>

## 目录

- [项目简介](#项目简介)
- [关于本项目](#关于本项目)
- [在线预览](#在线预览)
- [界面预览](#界面预览)
- [前端组件库](#前端组件库)
- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [目录结构](#目录结构)
- [快速开始](#快速开始)
- [默认账号](#默认账号)
- [可用脚本](#可用脚本)
- [环境变量](#环境变量)
- [部署](#部署)
- [接口约定](#接口约定)
- [AI 辅助二次开发](#ai-辅助二次开发)
- [贡献指南](#贡献指南)
- [常见问题](#常见问题)
- [许可](#许可)

---

## 项目简介

LYAdmin 面向企业内部运营 / 管理场景，提供一套可直接二次开发的中后台起点。它把「企业后台常见但每次都重复造」的能力沉淀为开箱可用的垂直切片：鉴权、权限、系统管理、日志、文件、代码生成、仪表盘。

设计取向：

- **前后端分离 + 严格分层**：后端 `module → controller → service`，数据访问统一走 `PrismaService`，业务层不直接拼 SQL；前端按 `views / api / store / components` 组织。
- **约定优先**：统一响应体、统一分页、统一错误码、菜单驱动动态路由、按钮级权限指令。
- **零魔法密钥**：JWT 密钥等敏感配置**无默认值**，缺失将拒绝启动，避免「默认口令」事故。
- **响应式优先**：窄屏（移动端）适配是默认要求，固定尺寸弹层一律走响应式封装。

## 关于本项目

本项目**完全由 AI 开发**：从需求梳理、系统设计、前后端编码到测试与文档，均在人工把关下由 AI 完成；仓库内的架构文档、代码规范与提交历史即这一过程的产物。

- 全程遵循统一的工程质量门禁（ESLint / Prettier / Stylelint / 类型检查 / 依赖基线守卫），提交前须全绿。
- 请以审阅 AI 生成代码的心态使用本仓库——欢迎通过 Issue / PR 指出问题与可改进之处。

## 在线预览

| 项       | 值                                                      |
| -------- | ------------------------------------------------------- |
| 地址     | <https://admin-d.lanyunx.com/>                          |
| 演示账号 | `visitor`                                               |
| 密码     | `a12345678`                                             |
| 角色     | `viewer`（只读：仅列表 / 查询权限，无新增、编辑、删除） |

> 演示环境部署在公网，数据可能随时被重置，**请勿存放任何真实业务数据**。
> 该账号仅用于体验，本地开发请使用下文 [默认账号](#默认账号) 中的超管账号。

## 界面预览

![首页仪表盘](./screenshot/dashboard.png)

| 菜单管理                                      | 操作日志                                    |
| --------------------------------------------- | ------------------------------------------- |
| ![菜单管理](./screenshot/menu-management.png) | ![操作日志](./screenshot/operation-log.png) |

| 代码生成                                     | 个人中心                              |
| -------------------------------------------- | ------------------------------------- |
| ![代码生成](./screenshot/code-generator.png) | ![个人中心](./screenshot/profile.png) |

## 前端组件库

登录后打开侧栏的 **组件库**。内置 24 个示例，支持按组件名和中文场景搜索、在线操作、复制当前 Vue 源码和查看接口说明。通过 `/gallery?demo=ProTable` 可直接打开设备台账示例。示例使用本地模拟数据，附件预览与导入演示不会写入业务库。

![组件库与设备台账示例](./screenshot/component-gallery.png)

| 开发场景                         | 参考实现                                                                                                                                                                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 新建筛选、分页、列设置和编辑页面 | [配置式表格](./ly-admin-web/src/gallery/examples/ProTableExample.vue)、[自由布局列表](./ly-admin-web/src/gallery/examples/TablePageExample.vue)                                                                                                                                            |
| 表单校验与提交、弹窗和抽屉       | [配置式表单](./ly-admin-web/src/gallery/examples/ProFormExample.vue)、[编辑容器](./ly-admin-web/src/gallery/examples/FormDialogExample.vue)                                                                                                                                                |
| 用户、岗位、角色、字典及跨页选择 | [用户与组织](./ly-admin-web/src/gallery/examples/UserSelectExample.vue)、[字典控件](./ly-admin-web/src/gallery/examples/DictSelectExample.vue)、[跨页选择](./ly-admin-web/src/gallery/examples/TableSelectExample.vue)                                                                     |
| 附件预览、导入反馈、权限和日志   | [上传](./ly-admin-web/src/gallery/examples/FileUploadExample.vue)、[导入](./ly-admin-web/src/gallery/examples/ImportDialogExample.vue)、[操作按钮](./ly-admin-web/src/gallery/examples/PermissionButtonExample.vue)、[变更对比](./ly-admin-web/src/gallery/examples/DiffViewerExample.vue) |

[查看手机效果](./screenshot/component-gallery-mobile.png) · [阅读组件开发指南](./knowledge/前端开发规范/20-业务组件封装.md) · [浏览全部示例](./ly-admin-web/src/gallery/examples/)

## 功能特性

| 模块            | 能力                                                                                                                                                                                                                                                                                                                              |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 登录鉴权        | 账号密码登录、图形验证码、JWT 双 Token（access 2h / refresh 7d）、无感刷新、登出即时失效（Redis 黑名单）、登录频率限制、账号禁用强制下线、**并发设备上限**（默认 3 台，参数管理可调；超限自动回收最旧会话并通知本人；豁免角色（如 `viewer` 访客）不限制并发登录）                                                                 |
| 权限管理        | RBAC 三段式（用户—角色—菜单）+ **数据权限**（数据范围：全部 / 自定义部门 / 本部门及以下 / 仅本人）；菜单树 → 动态路由；按钮级 `v-permission`                                                                                                                                                                                      |
| 用户管理        | 分页查询、增删改、启用 / 禁用、重置密码、分配角色、头像上传、部门归属、粘贴名单或上传 CSV 批量导入                                                                                                                                                                                                                                |
| 角色管理        | 角色 CRUD、菜单授权（权限树勾选）、数据范围设置、编码唯一校验                                                                                                                                                                                                                                                                     |
| 菜单管理        | 树形表格 CRUD、目录 / 菜单 / 按钮三类、图标选择、排序、显隐、路由与组件路径、权限标识                                                                                                                                                                                                                                             |
| 部门管理        | 组织树 CRUD、上级部门选择、防成环校验、删除保护                                                                                                                                                                                                                                                                                   |
| 字典管理        | 字典类型 + 字典项两表；类型编码创建后不可改；内置字典保护；业务侧 `useDict` 缓存取数                                                                                                                                                                                                                                              |
| 参数管理        | 单值可调的系统参数；键名创建后不可改；内置参数禁删                                                                                                                                                                                                                                                                                |
| 日志管理        | 登录日志 / 操作日志 / HTTP 访问日志；条件筛选 + 导出 + 单条 / 多选删除；自动归档 + 按保留天数与条数清理、磁盘日志分片与总容量限制；敏感接口仅采集元数据；traceId 全链路贯穿（响应头 `X-Request-Id` 回带，HTTP ↔ 操作 ↔ 错误日志同号可对齐）；**异步导出中心**（大数据量导出转后台任务，完成后站内通知领取，文件按保留期自动清理） |
| 文件管理        | 多文件上传、哈希秒传预检、按扩展名分目录存储、类型 / 大小白名单、列表多条件筛选、下载、删除、静态访问（防盗链 + 图片按需缩放）；**大文件分片上传**（5 MiB 切片、常规 3 路 / 弱网 1 路、短暂故障重试、暂停 / 恢复、断点续传、合并时流式哈希秒传）与**分片下载**（Range 分段重试 + 进度）                                           |
| 代码生成        | 读取数据表结构 → 预览 → 生成前后端 CRUD 骨架（下载 ZIP 或写入项目目录，含 Prisma model 与 NestJS 模块接线）                                                                                                                                                                                                                       |
| 前端组件库      | 可搜索的组件目录、交互演示、Vue 单文件源码和接口说明，支持配置式和插槽式开发                                                                                                                                                                                                                                                      |
| 接口文档        | `GET /api/docs` 扫描控制器自动生成接口清单（方法 / 路径 / 权限码 / 说明）；前端「接口文档」页按模块检索浏览                                                                                                                                                                                                                       |
| 通知中心        | 站内通知：导航栏未读数、列表查询、标记已读 / 全部已读、按接收人隔离；**SSE 实时推送**——发布即达，铃铛未读数即时更新（无需等下次进页面）                                                                                                                                                                                           |
| 在线用户        | 在线会话列表（按 sid 去重，刷新令牌不会翻倍）、设备维度信息（浏览器 / 操作系统 / IP 归属地 / 登录时间 / 在线时长 / 最后活跃）、强制下线（删会话记录，携带该 sid 的令牌立即失效）                                                                                                                                                  |
| 系统监控        | CPU（整体 / 分核，cgroup 配额感知）、内存、磁盘、系统负载、进程；**网络活动**（上下行速率、累计流量、错误 / 丢包）。网络口径：Linux 读 `/proc/net/dev`（与采样同频 3s），Windows 走网卡统计（15s，因需起子进程），均排除环回网卡；指标经 **SSE 推送**（3s 一帧）驱动实时刷新，断线自动回退轮询兜底                                |
| 仪表盘          | 统计卡片、近 7 日登录趋势、操作类型分布、各角色用户数（ECharts）                                                                                                                                                                                                                                                                  |
| 个人中心        | 修改资料、修改密码（旧密码校验）、更换头像；**扩展资料**（简介 / 生日 / 公司 / 职位 / 所在地，独立 `sys_user_profile` 表）；**用户画像**（我的在线设备：浏览器 / IP / 归属地 / 登录与活跃时间 / 在线时长，可自助下线其他设备）                                                                                                    |
| 多语言          | vue-i18n 中 / 英 双语，导航栏切换；语言包 key 由 `pnpm run guard:locale` 门禁对齐（缺 key / 占位符不一致直接拦截）                                                                                                                                                                                                                |
| Markdown 编辑器 | 内置 Vditor（懒加载、资源自托管、随主题切换亮 / 暗）                                                                                                                                                                                                                                                                              |
| 布局与体验      | 侧边栏折叠、面包屑、标签页（tagsView）、keep-alive、暗黑模式、移动端响应式、403 / 404 / 500 错误页                                                                                                                                                                                                                                |
| 多租户（可选）  | 默认关闭；平台统一开通企业，按企业 ID 隔离数据、会话与文件，支持人数上限、功能授权、到期停用；管理员强制二次验证（TOTP + 恢复码）、企业日志隐私采集；详见[多租户（可选）](#多租户可选)                                                                                                                                            |

### 多租户（可选）

安装或升级后默认关闭。原账号、用户、权限和历史记录留在平台空间。企业共用一套服务和数据库，按企业 ID 隔离。平台负责开通公司，企业管理员负责管理本公司的员工。暂不提供自助注册、订阅或计费。

1. 用平台内置 `admin` 登录，先修改初始密码，建议同时启用二次验证。打开「租户管理」，确认开启「多租户」。企业管理员、平台其他账号和 API Key 都不能切换。
2. 点击「开通企业」，填写企业名称、固定登录编码、管理员账号和初始密码。默认人数上限为 100 人，含管理员，可自定义。到期时间留空表示长期有效。
3. 点击「复制登录链接」交给企业管理员，通过单独渠道交付初始密码。链接只包含企业编码。通用登录页也可填写编码，平台账号留空。企业账号首次登录须修改密码。
4. 企业管理员可在「系统管理 → 用户管理」创建员工，或粘贴一行一个姓名批量导入。不同公司可以使用相同的账号。企业可管理本公司的角色、部门和岗位。平台可分别开放字典、参数、公告、文件和日志导出等功能。
5. 需要暂停一家企业时，在该企业的「编辑」中关闭「启用企业」。保存设置后该企业用户需重新登录。关闭总开关会停止所有企业访问，保留数据和原有企业设置。重新开启后，已停用或已到期的企业仍然不能登录，旧令牌不会恢复。

**管理员二次验证**可在「租户管理」单独开启。服务器配置好 `SECRETS_ENCRYPTION_KEY` 后，平台内置管理员先在个人中心绑定验证器、离线保存恢复码，再使用动态码重新登录，即可开启强制验证。此策略默认关闭，适用于平台超级管理员和企业管理员。普通员工可自行选择绑定。

开通「日志与导出」后，企业按角色权限查看本公司的登录、操作和 HTTP 访问日志。下载中心只列出当前用户自己发起的导出任务。各企业的日志保留上限单独计算。服务器磁盘上的运行日志由平台统一管理。

已有安装请先阅读[多租户升级与隔离说明](deploy/README.md#多租户升级与隔离)。

## 技术栈

| 层             | 技术                                                                                                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 前端框架       | Vue 3.5 + Vue Router 5 + Pinia 4（`pinia-plugin-persistedstate`）                                                                                                      |
| 前端 UI / 生态 | Element Plus 2.14 + Tailwind CSS 4.3 + `bootstrap-icons` + ECharts 6 + Vditor 4 + axios + dayjs + vue-i18n 11 + `@vueuse/core` + `lodash-es` + nprogress               |
| 前端工程       | Vite 8 + TypeScript 5.9 + vue-tsc；`unplugin-auto-import` + `unplugin-vue-components` 按需引入；`vite-plugin-compression2` 构建期 gzip / brotli 压缩                   |
| 后端框架       | NestJS 12 + TypeScript（纯 ESM，Express 5 适配层）                                                                                                                     |
| 后端数据层     | Prisma 7 + `@prisma/adapter-mariadb`（driver adapter 提供运行期连接；CLI 连接串见 `prisma.config.ts`）                                                                 |
| 后端能力       | jose（JWT）+ @node-rs/bcrypt（口令）+ class-validator / class-transformer（校验）+ multer（上传）+ sharp（图片处理）+ redis（官方 node-redis：验证码 / 黑名单 / 限流） |
| 数据库 / 缓存  | MySQL 8.x（库 `ly_admin`，utf8mb4）；生产默认要求 Redis，开发环境可单机运行                                                                                            |
| 工程规范       | ESLint 10 + oxlint 1.88（后端）+ Prettier 3.9 + Stylelint 17 + husky 9 + lint-staged 17 + commitlint 21 + cz-git                                                       |

> 代码规范由 ESLint / oxlint / Prettier / Stylelint 统一约束，提交信息由 commitlint 校验，均由 husky 钩子在提交前自动拦截。

## 目录结构

```
ly-admin/
├─ ly-admin-web/              # 前端工程（Vue3 + Vite + Element Plus）
├─ ly-admin-api/              # 后端工程（NestJS 12 + Prisma 7）
│  ├─ web/                    # 前端构建产物映射目录（同源部署时由后端托管，产物不入库）
│  ├─ uploads/                # 上传文件目录（内容不入库）
│  ├─ cache/                  # 图片处理缓存（运行时产物，不入库）
│  └─ logs/                   # 日志文件目录
├─ .husky/                    # Git Hooks（pre-commit / commit-msg / pre-push）
├─ scripts/                   # 工程门禁脚本：deps-guard（依赖基线）/ perf-guard（前端性能反模式）/ bundle-budget（包体积）/ check-tracked-imports / check-locale-keys / deps-audit / db-backup / slow-sql-report
├─ package.json               # 根脚本：lint / format / commit / dev（并行启动）
├─ eslint.config.mjs          # ESLint flat config（覆盖 ly-admin-web + ly-admin-api）
├─ .prettierrc.json           # Prettier 规则
├─ .stylelintrc.json          # Stylelint 规则
├─ commitlint.config.cjs      # 约定式提交校验规则
├─ .czrc                      # cz-git 交互式提交配置
├─ lint-staged.config.cjs     # 暂存区分派 lint / format
├─ LICENSE                    # MIT
└─ README.md
```

**前端 `ly-admin-web/src`**

```
ly-admin-web/src/
├─ api/          # axios 实例(request.ts) + 各模块接口(auth/user/role/menu/dept/dict/config/log/file/gen/dashboard/profile/docs/notice/monitor/tenants/mfa/sse/open/sso/ldap/alert/exportTask/import/ipRule/queue/task)
├─ assets/       # 静态资源
├─ components/   # 表格、表单、选择器、附件、权限操作、图表与反馈组件
├─ directives/   # v-permission 按钮权限指令及注册
├─ composables/  # useTable、useFormSubmit、useDict、useChart 等
├─ gallery/      # 组件目录、示例及按需加载入口（/gallery）
├─ layout/       # 主布局（AppMain / Navbar / Sidebar / TagsView）
├─ locales/      # 语言包（zh-CN / en-US，key 由 guard:locale 校验）
├─ router/       # 路由实例 / 静态路由表 / 全局守卫
├─ store/        # Pinia（user / permission / app / tagsView / notice）
├─ styles/       # index.css（Tailwind v4 入口 + @theme 令牌）/ element.scss（EP 覆盖）
├─ types/        # 全局类型 / 接口 DTO / 路由 meta
├─ utils/        # auth / format / permission / validate / echarts(按需注册) / chartTheme(图表配色与约定) / element(命令式 API 桶) 等
├─ views/        # 页面：home / login / system（user、role、menu、dept、dict、config、notice）/ tenants / monitor（online、server）/ log / files / profile / tool / docs / gallery / redirect
├─ App.vue       # 根组件
└─ main.ts       # 入口：样式引入顺序、注册 Pinia/Router/指令
```

**后端 `ly-admin-api/`**

```
ly-admin-api/
├─ prisma/
│  ├─ schema/                 # 数据模型（目录式 schema，按域拆分；/// 是库内 COMMENT 的唯一来源）
│  │  ├─ base.prisma          #   公共约定 + generator + datasource
│  │  ├─ system.prisma        #   用户 / 角色 / 菜单 / 部门 + 关联表
│  │  ├─ tenant.prisma        #   企业 / 平台租户设置（多租户）
│  │  ├─ dict-config.prisma   #   字典类型 / 字典项 / 系统参数
│  │  ├─ log.prisma           #   登录 / 操作 / HTTP 访问 / 任务执行日志
│  │  ├─ file.prisma          #   文件管理
│  │  ├─ mfa.prisma / api-key.prisma / user-profile.prisma   #   TOTP 二次验证 / API Key 与 Webhook / 扩展资料
│  │  ├─ export.prisma / import.prisma / task.prisma / queue.prisma  #   异步导出 / 导入 / 任务 / 队列
│  │  ├─ alert.prisma / ip-rule.prisma / ldap.prisma / sso.prisma    #   告警 / IP 规则 / LDAP / SSO
│  │  └─ generated.prisma     #   代码生成器注入区（[GEN-ANCHOR]，勿手工放业务模型）
│  └─ seed.ts                 # CLI 种子（pnpm run seed）
├─ scripts/
│  ├─ prisma-comments.ts      # 把 schema 的 /// 同步为数据库表/字段 COMMENT
│  ├─ gen-api-docs.mjs        # 扫描控制器生成接口文档数据（docs:gen / build 的 prebuild）
│  └─ update-ip2region.ts     # 下载 / 校验 / 原子替换 IP 归属地数据文件
├─ src/
│  ├─ common/                 # 公共层（按职责分组）：config 配置常量 / utils 工具 / exception 异常 /
│  │                          #   http 适配与响应 / auth 鉴权体系 / tenant 租户上下文 / log 日志 /
│  │                          #   file 文件 / ip 归属地 / redis / crypto 密钥信封
│  ├─ modules/                # 业务模块（各含 module / controller / service / dto）：
│  │                          #   auth / menu / users / roles / depts / dict / config / tenants / mfa /
│  │                          #   dashboard / gen / files / profile / logs / notice / monitor / docs /
│  │                          #   health / sse / api-key / security / sso / ldap / alert / export /
│  │                          #   import / ip-rule / task
│  ├─ prisma/                 # PrismaModule / PrismaService（driver adapter）/ seed.service（启动即幂等种子）
│  ├─ generated/              # Prisma Client 生成产物（提交入库，勿手改）
│  ├─ app.module.ts           # 根模块（全局守卫 / 拦截器 / 过滤器装配）
│  └─ main.ts                 # 入口（响应适配器、全局管道、静态资源托管）
├─ test/                      # vitest 单测 + e2e（冒烟 / 契约 / 核心 CRUD，需本地 MySQL）
├─ prisma.config.ts           # Prisma CLI 的连接串与 schema 路径
└─ package.json
```

## 快速开始

### 环境要求

| 项      | 要求                                                 |
| ------- | ---------------------------------------------------- |
| Node.js | >= 24.0.0（验证于 v24.x）                            |
| pnpm    | >= 12（`packageManager: pnpm@12.23.0`）              |
| MySQL   | 8.x 运行中，需提前创建数据库 `ly_admin`（utf8mb4）   |
| Redis   | 生产默认必需。用于登录会话、验证码共享、黑名单与限流 |

### 1. 准备数据库

```sql
CREATE DATABASE IF NOT EXISTS `ly_admin`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_general_ci;
```

> 表结构由 Prisma 管理。新库用 `pnpm run migrate:deploy` 建表并建立迁移记录。
> 种子数据在每次服务启动时**幂等**执行，也可用 `pnpm run seed` 手动执行。

### 2. 安装依赖

根依赖（工程规范工具 + husky 钩子）**务必先装**：

```bash
pnpm install                       # 根目录（pnpm workspace，一次装齐前后端与工程工具）
```

### 3. 配置环境变量

```bash
cd ly-admin-api
cp .env.example .env
```

至少需要改两处：

- `DB_*`：数据库连接信息。
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`：**必填且必须互不相同**，缺失或为空将拒绝启动。生成方式：

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

完整变量清单见 [环境变量](#环境变量)。

### 4. 同步表结构并写入种子数据

```bash
cd ly-admin-api
pnpm run migrate:deploy    # 新库或已有迁移历史的库。历史 db push 库先核对基线
pnpm run prisma:generate   # 更新 Prisma 客户端
pnpm run prisma:comments   # 把 schema 里的 /// 文档注释同步为表/字段 COMMENT（幂等）
pnpm run seed              # 写入默认数据（可选：服务启动时也会自动幂等执行）
```

> Prisma 不会把 schema 的 `///` 注释写进数据库（`db push` 不写、`db pull` 也读不回），
> 表/字段 COMMENT 由 `pnpm run prisma:comments` 负责落库——它从 `prisma/schema/` 下各文件的 `///` 生成 DDL，
> 幂等可重复执行，改完注释或同步完表结构跑一次即可。用 `pnpm run prisma:comments:check` 可检查
> 库内注释是否漂移（有差异时退出码 1，可用于 CI）。这些注释是运维与代码生成器的数据源。

### 5. 启动

```bash
# 根目录：有序启动前后端（后端 :3100，前端 :5173）
pnpm run dev
```

`pnpm run dev` 由 `scripts/dev.mjs` 编排（零第三方依赖），**保证前端一定在后端就绪之后才启动**：

1. 先探 `GET /api/health/live`——已有后端在跑就直接复用，只起前端（顺带避开端口占用报错）；
2. 否则拉起 `nest start --watch`，轮询健康检查直到 200（进程已监听、路由已挂载）才继续；
3. 前端 vite 端口默认 5173 且**不锁死**（vite 默认 `strictPort: false`）：被占用时自动顺延 +1，不会启动失败；dev.mjs 会提前告警并提示占用者 PID，实际地址以 [web] 输出的 Local 行为准；
4. 任一子进程退出即整棵进程树回收；Ctrl+C 干净退出，复用的后端不会被误杀。

> **⚠️ 端口必须三处一致**：`ly-admin-api/.env` 的 `PORT`、`ly-admin-web/vite.config.ts` 的 `proxy.target`、`scripts/dev.mjs` 的 `API_PORT`（默认 **3100**）。
> 三者不一致时，`pnpm run dev` 会把端口上已有的服务当成后端复用。

```bash
pnpm run dev -- --fresh   # 忽略已在运行的后端，强制新起一个
```

或分别启动：

```bash
pnpm run dev:api    # 后端 http://localhost:3100（等价 cd ly-admin-api && pnpm run start:dev）
pnpm run dev:web   # 前端 http://localhost:5173（等价 cd ly-admin-web && pnpm run dev）
```

启动后可访问：

- 前端页面：<http://localhost:5173>
- 健康检查（探针）：`GET http://localhost:3100/api/health/live`（只证明进程可响应）、
  `GET http://localhost:3100/api/health/ready`（探测 MySQL / Redis，MySQL 或必需的 Redis 不可用时返回 503）
- 根探活：`GET http://localhost:3100/api`（返回服务名、状态、版本、uptime）

> 前端 dev server 通过 Vite 代理把 `/api`、`/static` 转发到 `http://localhost:3100`，开发期同源、无跨域。

## 默认账号

| 账号    | 密码     | 角色                        |
| ------- | -------- | --------------------------- |
| `admin` | `123456` | 超级管理员（`super_admin`） |

首次启动会自动写入上述超管账号、默认角色与完整菜单树。

> **安全提示**：默认凭据仅用于本地初始登录。部署后请立即修改密码，并避免在公网环境使用默认口令。
>
> 上文 [在线预览](#在线预览) 的 `visitor` 账号是演示环境单独创建、**不参与本地种子**，本地启动后并不存在。

## 可用脚本

### 根目录

| 命令                         | 说明                                                         |
| ---------------------------- | ------------------------------------------------------------ |
| `pnpm run dev`               | 有序启动前后端（后端就绪后才起前端，见 `scripts/dev.mjs`）   |
| `pnpm run dev:api`           | 仅启动后端                                                   |
| `pnpm run dev:web`           | 仅启动前端                                                   |
| `pnpm run lint`              | 全仓 ESLint 检查（`--max-warnings 0`）                       |
| `pnpm run lint:fix`          | 全仓 ESLint 自动修复                                         |
| `pnpm run format`            | 全仓 Prettier 格式化                                         |
| `pnpm run format:check`      | 全仓 Prettier 格式校验（不写文件）                           |
| `pnpm run stylelint`         | 全仓 Stylelint 检查                                          |
| `pnpm run stylelint:fix`     | 全仓 Stylelint 自动修复                                      |
| `pnpm run guard:deps`        | 校验三处 `package.json` 的运行时依赖与基线一致               |
| `pnpm run guard:deps:update` | 依赖基线有变更时，先生成新基线再提交                         |
| `pnpm run guard:audit`       | 依赖漏洞审计（非阻断告警；`--strict` 转阻断）                |
| `pnpm run guard:imports`     | 校验已入库文件的相对导入可解析（干净克隆可构建）             |
| `pnpm run guard:locale`      | 校验 zh-CN / en-US 语言包 key 与占位符一致                   |
| `pnpm run guard:perf`        | 前端性能反模式门禁（包根全量引入 / 命令 API / 路由静态引用） |
| `pnpm run guard:bundle`      | 前端 JS/CSS 总量、分包和入口 Brotli/gzip 体积预算            |
| `pnpm run slow-sql`          | 慢 SQL 聚合报告（读 `ly-admin-api/logs/db-*.log`）           |
| `pnpm run backup:db`         | 数据库备份（mysqldump → gzip，默认保留 7 份）                |
| `pnpm run commit`            | cz-git 交互式生成规范提交                                    |
| `pnpm run prepare`           | 装配 husky 钩子（`pnpm install` 后自动执行）                 |

### 前端 `ly-admin-web/`

| 命令                      | 说明                                                                                                                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm run dev`            | Vite 开发服务（:5173）                                                                                                                                                                               |
| `pnpm run build`          | 类型检查 + 生产构建                                                                                                                                                                                  |
| `pnpm run build:only`     | 跳过类型检查，直接构建                                                                                                                                                                               |
| `pnpm run preview`        | 本地预览构建产物                                                                                                                                                                                     |
| `pnpm run type-check`     | 仅类型检查（`vue-tsc --noEmit`）                                                                                                                                                                     |
| `pnpm run test`           | Vitest 单元测试，含组件交互、目录与示例源码一致性检查                                                                                                                                                |
| `pnpm run test:generated` | 用内存样本生成页面和请求模块，执行严格类型检查，无需连接数据库                                                                                                                                       |
| `pnpm run test:e2e:web`   | Playwright E2E（桌面 + 390px 移动端布局回归）。前置：后端以 `CAPTCHA_ENABLED=false` 起在 3100，前端 dev 在 5173（Playwright 会自动拉起，已起则复用）；首次需 `pnpm exec playwright install chromium` |

### 后端 `ly-admin-api/`

| 命令                             | 说明                                                                   |
| -------------------------------- | ---------------------------------------------------------------------- |
| `pnpm run start:dev`             | Nest watch 模式热重载（:3100，随 `.env` 的 `PORT`）                    |
| `pnpm run start:debug`           | 同样的 watch 模式，附带 Node 调试端口                                  |
| `pnpm run build`                 | 编译到 `dist/`                                                         |
| `pnpm run start:prod`            | 运行编译产物 `node dist/main`                                          |
| `pnpm run migrate:dev`           | 生成并应用迁移（开发环境，产出的 SQL 需入库）                          |
| `pnpm run migrate:deploy`        | 应用已有迁移（生产 / 容器）                                            |
| `pnpm run migrate:status`        | 查看迁移状态                                                           |
| `pnpm run prisma:push`           | 同步表结构（仅用于 `db push` 历史库核对基线；新库用 `migrate:deploy`） |
| `pnpm run prisma:comments`       | 把 schema 的 `///` 同步为库内表 / 字段 COMMENT                         |
| `pnpm run prisma:comments:check` | 检查库内注释是否漂移（有差异退出码 1）                                 |
| `pnpm run prisma:generate`       | 重新生成 Prisma Client                                                 |
| `pnpm run prisma:studio`         | 启动 Prisma Studio 可视化                                              |
| `pnpm run docs:gen`              | 扫描控制器重新生成接口文档（`build` 的 prebuild 自动执行）             |
| `pnpm run ip2region:update`      | 下载 / 更新 IP 归属地数据文件（约 10MB，不入库）                       |
| `pnpm run seed`                  | 单独执行种子数据（幂等）                                               |
| `pnpm run typecheck`             | 仅类型检查（`tsc --noEmit`）                                           |
| `pnpm run lint`                  | oxlint（type-aware）                                                   |
| `pnpm run test`                  | vitest 单元测试                                                        |
| `pnpm run test:e2e`              | vitest e2e 契约测试（需本地 MySQL；CI 与提交前建议跑）                 |

## 环境变量

> **单一事实源**：模板以 `ly-admin-api/.env.example` 为准，逐项说明见
> [后端开发规范/03-环境与配置](./knowledge/后端开发规范/03-环境与配置.md)。
> 下表是「必填 + 高频」清单，新增变量请同步这三处（本表曾因三份清单并存而漂移）。

### 后端 `ly-admin-api/.env`

| 变量                                | 示例值                        | 说明                                                                                                                                               |
| ----------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                          | `development`                 | 运行环境                                                                                                                                           |
| `PORT`                              | `3100`                        | 后端服务端口（与前端 proxy、`dev.mjs` 保持一致）                                                                                                   |
| `DB_HOST` / `DB_PORT`               | `localhost` / `3306`          | MySQL 主机 / 端口                                                                                                                                  |
| `DB_NAME` / `DB_USER`               | `ly_admin` / `root`           | 数据库名 / 账号                                                                                                                                    |
| `DB_PASSWORD`                       | `your_password`               | 数据库密码（改成实际值）                                                                                                                           |
| `DATABASE_URL`                      | `mysql://…`                   | 可选。Prisma CLI 用的完整连接串（优先于 `DB_*` 拼装）                                                                                              |
| `DB_LOGGING`                        | `true`                        | 是否订阅 Prisma 查询事件（慢 SQL 日志 `db-*.log`）                                                                                                 |
| `DB_CONNECTION_LIMIT`               | `10`                          | 数据库连接池上限（1~100）                                                                                                                          |
| `API_MAX_CONCURRENT`                | 自动                          | 单进程普通接口并发。默认连接数 × 8，自动值范围 12～64                                                                                              |
| `API_QUEUE_LIMIT`                   | 自动                          | 普通等待队列默认并发数 × 4，设为 0 关闭排队                                                                                                        |
| `API_QUEUE_TIMEOUT_MS`              | `2000`                        | 请求进业务逻辑前的最长等待时间（毫秒）                                                                                                             |
| `API_TRANSFER_CONCURRENCY`          | 自动                          | 上传、分片合并、同步导出和下载的独立并发，自动值为 1～4                                                                                            |
| `JWT_ACCESS_SECRET`                 | `<32 字节随机 hex>`           | accessToken 密钥（**必填**，无默认值）                                                                                                             |
| `JWT_REFRESH_SECRET`                | `<32 字节随机 hex>`           | refreshToken 密钥（**必填**，须与上方不同）                                                                                                        |
| `JWT_ACCESS_EXPIRES_IN`             | `2h`                          | accessToken 有效期                                                                                                                                 |
| `JWT_REFRESH_EXPIRES_IN`            | `7d`                          | refreshToken 有效期                                                                                                                                |
| `SECRETS_ENCRYPTION_KEY`            | `<32 字节随机 hex>`           | 密钥信封（AES-256-GCM）密钥，加密 TOTP 种子 / SSO clientSecret / LDAP 与告警渠道机密（**必填**，缺失时相关功能整体禁用；所有实例须一致且妥善备份） |
| `SEED_ADMIN_PASSWORD`               | 空                            | 超管初始口令；留空用开发默认弱口令（production 打 warn 提示）                                                                                      |
| `CAPTCHA_ENABLED`                   | `true`                        | 是否启用登录图形验证码                                                                                                                             |
| `CAPTCHA_TTL_MS` / `CAPTCHA_LENGTH` | `300000` / `4`                | 验证码有效期（ms）/ 字符数                                                                                                                         |
| `TRUST_PROXY`                       | `1`                           | 反向代理信任跳数（仅部署在代理后设置）                                                                                                             |
| `UPLOAD_DIR`                        | `uploads`                     | 上传根目录（相对 `ly-admin-api/`）                                                                                                                 |
| `UPLOAD_MAX_SIZE`                   | `10485760`                    | 单文件上限（字节，10MB）                                                                                                                           |
| `UPLOAD_MAX_COUNT`                  | `10`                          | 单次最多文件数                                                                                                                                     |
| `UPLOAD_USER_QUOTA_MB`              | `512`                         | 单用户累计上传配额（MB），`0` = 不限                                                                                                               |
| `UPLOAD_CHUNK_SIZE`                 | `5242880`                     | 分片上传单片大小（字节，默认 5 MiB，调整时同步修改前端 CHUNK_SIZE）                                                                                |
| `UPLOAD_CHUNK_DIR`                  | `cache/chunks`                | 分片暂存目录（须位于 `UPLOAD_DIR` 之外，半成品不可公开访问）                                                                                       |
| `UPLOAD_CHUNK_TTL_HOURS`            | `24`                          | 分片暂存保留小时数，超过视为废弃由定时任务清理                                                                                                     |
| `UPLOAD_CHUNK_MAX_TOTAL_SIZE`       | `2147483647`                  | 分片上传的单文件字节上限，超过 `sys_file.size` 的有符号 INT 范围会按字段上限计算，用户配额另计                                                     |
| `UPLOAD_CHUNK_SWEEP_ENABLED`        | `true`                        | 分片清理任务开关                                                                                                                                   |
| `UPLOAD_CHUNK_SWEEP_INTERVAL_HOURS` | `6`                           | 分片清理间隔（小时）                                                                                                                               |
| `UPLOAD_CACHE_DIR`                  | `cache/images`                | 图片缩放缓存目录（须位于 `UPLOAD_DIR` 之外）                                                                                                       |
| `UPLOAD_ALLOWED_REFERERS`           | `http://localhost:5173`       | 防盗链 Referer 白名单（逗号分隔；同源部署无需配置）                                                                                                |
| `CORS_ORIGIN`                       | 开发 localhost:5173，生产留空 | 按来源白名单允许跨域，通配符不允许携带凭据                                                                                                         |
| `LOG_DIR`                           | `logs`                        | 日志目录                                                                                                                                           |
| `LOG_FILE_MAX_SIZE_MB`              | `100`                         | 单文件上限初始值（MiB），对应 `sys.log.file.maxSizeMiB`                                                                                            |
| `LOG_TOTAL_MAX_SIZE_MB`             | `2048`                        | 日志和归档总容量初始值（MiB），对应 `sys.log.file.totalMaxSizeMiB`                                                                                 |
| `LOG_ARCHIVE_DIR`                   | `logs/archive`                | 归档根目录（默认 `<LOG_DIR>/archive`）                                                                                                             |
| `LOG_ARCHIVE_HOUR/MINUTE`           | `0` / `5`                     | 日志归档时刻（本地时间）                                                                                                                           |
| `LOG_ARCHIVE_KEEP_SOURCE`           | `false`                       | 归档后是否保留源 `.log`                                                                                                                            |
| `LOG_SLOW_SQL_MS`                   | `200`                         | 慢 SQL 阈值（ms）                                                                                                                                  |
| `LOG_HTTP_QUEUE_MAX_SIZE`           | `5000`                        | HTTP 日志内存队列上限，满时淘汰最早的待写记录                                                                                                      |
| `LOG_HTTP_MAX_ROWS`                 | `50000`                       | HTTP 访问日志条数初始上限，对应 `sys.log.http.maxRows`                                                                                             |
| `LOG_OPERATION_MAX_ROWS`            | `50000`                       | 操作日志条数初始上限，对应 `sys.log.operation.maxRows`                                                                                             |
| `LOG_LOGIN_MAX_ROWS`                | `50000`                       | 登录日志条数初始上限，对应 `sys.log.login.maxRows`                                                                                                 |
| `LOG_TASK_MAX_ROWS`                 | `50000`                       | 已结束任务的执行日志条数初始上限，对应 `sys.log.task.maxRows`，运行中的记录另计                                                                    |
| `LOG_HTTP_RETENTION_DAYS`           | `7`                           | HTTP 访问日志保留天数                                                                                                                              |
| `LOG_OPERATION_RETENTION_DAYS`      | `180`                         | 操作日志保留天数                                                                                                                                   |
| `LOG_LOGIN_RETENTION_DAYS`          | `180`                         | 登录日志保留天数                                                                                                                                   |
| `LOG_RETENTION_HOUR/MINUTE`         | `0` / `10`                    | 保留清理触发时刻                                                                                                                                   |
| `LOG_RETENTION_ENABLED`             | `true`                        | 数据库按天数及条数清理总开关，文件容量控制独立生效                                                                                                 |
| `TAR_BIN`                           | `tar`                         | 自定义 tar 可执行文件（默认取 PATH）                                                                                                               |
| `IP2REGION_DB_PATH`                 | `data/ip2region_v4.xdb`       | IP 归属地离线库路径（文件缺失时静默降级为空串）                                                                                                    |
| `REDIS_HOST` / `REDIS_PORT`         | `127.0.0.1` / `6379`          | Redis 地址（留空 `REDIS_HOST` 即视为不启用）                                                                                                       |
| `REDIS_PASSWORD` / `REDIS_DB`       | 空 / `0`                      | Redis 密码 / 库号                                                                                                                                  |
| `WEB_DIST_DIR`                      | `web`                         | 前端产物托管目录（相对 `ly-admin-api/`；不存在则跳过托管）                                                                                         |
| `SECURITY_COOKIE_SECURE`            | 跟随 production               | 生产默认强制 HTTPS Cookie，HTTPS 请求始终设置 Secure                                                                                               |
| `SECURITY_REQUIRE_SESSION_STORE`    | 跟随 production               | 生产默认要求成功登记并校验 Redis 会话                                                                                                              |
| `SECURITY_HSTS`                     | 跟随 production               | 是否下发 HSTS 头（默认 `NODE_ENV=production` 时开启）                                                                                              |
| `CSP_POLICY`                        | 空                            | 留空使用同源脚本基线，指定时覆盖整条策略                                                                                                           |
| `APP_VERSION` / `GIT_COMMIT`        | `dev` / 空                    | 版本与提交号，出现在 `/api` 与 `/api/health/live` 响应里                                                                                           |
| `NET_DEV_PATH`                      | 空                            | 网卡计数文件路径覆盖（默认 Linux 读 `/proc/net/dev`）。用于非 Linux 集成测试，或容器使用 host 网络命名空间时指向挂载进来的宿主机文件               |

**调整日志文件容量**　用平台内置管理员 `admin` 登录，在「系统管理 → 参数管理」按键名搜索 `sys.log.file.`。单文件上限默认 100 MiB，日志与压缩归档的总容量默认 2048 MiB。所有企业共用文件容量，每个服务实例按自己的日志目录计算用量。

首次启动时从环境变量初始化，之后以参数管理为准。保存后本实例立即应用，其他实例每 30 秒同步一次，无需重启。下调单文件上限只影响后续写入，已有文件不重新切分。下调总容量会清理最旧的文件和归档，请提前备份。

**调整日志保留条数**　在「系统管理 → 参数管理」按键名搜索 `sys.log.`，可以分别设置四类日志的上限，默认每表 5 万条。
首次创建内置参数时使用 `LOG_*_MAX_ROWS`，已有设置不会被重启或重新初始化覆盖。保存后无需重启，即使没有新日志也会检查对应表。

**升级提示**　文件和数据库的容量限制默认启用。调低上限或首次升级前，请先导出需要长期保留的审计记录。
启动、写入或调整上限后，按表合并 10 秒内的检查，按时间和主键保留最新记录，每批最多删 1000 条。
写入高峰或清理积压时允许短暂超额。每日任务仍按天数清理 HTTP、操作、登录日志，任一条件满足就会淘汰。
容量和条数配置须为正整数，总容量不得小于单文件上限。详见[日志与可观测](./knowledge/后端开发规范/09-日志与可观测.md)。

### 前端 `ly-admin-web/.env.development` / `.env.production`

| 变量                   | 示例值             | 说明                                                     |
| ---------------------- | ------------------ | -------------------------------------------------------- |
| `VITE_APP_TITLE`       | `蓝云后台管理系统` | 站点标题                                                 |
| `VITE_API_BASE_URL`    | `/api`             | axios baseURL（走代理 / 同源）                           |
| `VITE_UPLOAD_BASE_URL` | `/static`          | 静态资源前缀                                             |
| `VITE_PORT`            | `5173`             | dev server 首选端口（仅 development；被占用自动顺延 +1） |

## 部署

### 低带宽与小规格服务器

- 浏览器开启节省流量、检测到慢速网络或首屏资源传输较慢时，工作台优先用轻量图表。可在首页随时切换到完整图表。统计范围与数据来源保持一致。
- 同源部署会协商 Brotli 或 gzip，发布前端时同时保留原文件、`.br` 和 `.gz`。自定义菜单图标、富文本和完整图表按需加载。
- 可用 `DB_CONNECTION_LIMIT=3` 作为小规格单进程的试测起点。留空并发配置时，普通接口最多同时处理 24 个，另有 96 个等待位置，文件传输同时处理 2 个。队满或等待超时会在执行前返回 503 和 `Retry-After`。请按实际 CPU、内存、数据库延迟与实例数复测后定值。
- 文件传输单次请求超时为 240 秒。临时分片按企业和上传账号隔离，**从旧版升级时，尚未合并的文件需重新上传**，已保存的文件不受影响。
- 详见[部署与调优](./deploy/README.md#低配服务器与并发保护)和[性能与并发测试指南](./.agents/skills/ly-admin-dev/references/performance.md)。配置调整后需重启 API 服务。

### 方式一：同源部署（推荐）

前端产物直接构建进后端目录，由后端一并托管：

```bash
cd ly-admin-web
# 产物必须落在 ly-admin-api/web/：后端按 path.resolve(ROOT_DIR, 'web') 读取（ROOT_DIR 即 ly-admin-api/），
# 写到仓库根 web/ 会导致后端找不到产物、跳过静态托管。
pnpm run build:only -- --outDir ../ly-admin-api/web --emptyOutDir

cd ../ly-admin-api
pnpm run build
NODE_ENV=production node dist/main.js
```

- 后端启动时若 `web/` 存在，会自动托管该目录，并对前端 history 路由做 `index.html` 回退。
- 产物目录可用 `WEB_DIST_DIR` 覆盖（相对 `ly-admin-api/`）。
- 同源部署下静态资源的防盗链「同源放行」天然成立，无需配置 `UPLOAD_ALLOWED_REFERERS`。
- 后端可直接提供 `.br` 和 `.gz` 副本。带哈希的 `assets/` 文件缓存 1 年，`index.html` 等根目录文件每次校验。公开上传文件可缓存 30 天，企业文件需要会话和归属校验，禁止共享缓存。

### 方式二：前后端分离部署

- 前端产物部署到任意静态服务器 / Nginx。
- 后端配置：`CORS_ORIGIN` 填前端地址；`UPLOAD_ALLOWED_REFERERS` 填前端 origin（否则 `/static` 静态资源会被判为外链 403）。
- 前端 `VITE_API_BASE_URL` 指向后端地址（或由网关统一前缀）。

> 生产环境建议将 `NODE_ENV=production`，并通过进程管理器（systemd / pm2 / 容器）托管；`UPLOAD_DIR`、`LOG_DIR`、`cache` 目录需保证可写与持久化。
> 首次部署用 `pnpm run migrate:deploy` 建表并建立迁移记录（历史 `db push` 库先核对基线，见 [多租户升级与隔离](./deploy/README.md#多租户升级与隔离)），再执行 `pnpm run prisma:comments`（Prisma 7 不在启动时建表）。

### 数据库备份（运维必配）

```bash
pnpm run backup:db                # mysqldump → gzip → ly-admin-api/backups/，默认保留 7 份
pnpm run backup:db -- --keep 14   # 覆盖保留份数
pnpm run backup:db -- --list      # 查看已有备份
```

- 口令从 `ly-admin-api/.env` 读，不进命令行；依赖机器上有 `mysqldump`；产物 `*.sql.gz`（`/backups` 已 gitignore）。
- 建议配 crontab / 计划任务每日执行（保留份数按 RPO 定），备份目录与 `UPLOAD_DIR` 一样保证可写、异地留存。
- 慢查询治理：`pnpm run slow-sql` 聚合 `logs/db-*.log`（Prisma 慢 SQL 事件）出 TOP N 归一化语句，按报告补索引（`SLOW_SQL_MS` 控制记录阈值）。

## 接口约定

- **统一响应体**：成功 `{ "code": 200, "message": "success", "data": <T> }`；失败 `{ "code": <业务码>, "message": "<描述>", "data": null }`。
- **分页**：请求 `{ page, pageSize }`；响应 `data = { list, total, page, pageSize }`。
- **错误码**（节选）：`400` 参数校验失败 · `401` 未认证 / 账密错误 / 账号禁用 · `403` 无权限 · `404` 资源不存在 · `409` 数据冲突 · `500` 服务器错误。
- **网页会话**使用 HttpOnly、SameSite=Strict 的访问和刷新 Cookie。页面只保留无法独立登录的会话标记，请求通过 `X-Ly-Session` 与 Cookie 匹配。升级需同步发布前后端并重新登录。生产默认要求同源 HTTPS 和 Redis，详见[部署说明](deploy/README.md)。
- **API 客户端**继续使用 `Authorization: Bearer <accessToken>`。登录时不传网页专用头即可使用原有双令牌响应。实时推送也使用请求头或同源浏览器 Cookie，接口不再读取 URL 中的令牌。
- **静态资源**：`GET /static/:filename`（启用防盗链与图片按需缩放）。

接口清单以代码为准：后端各模块的 `src/modules/*/*.controller.ts`，前端调用见 `ly-admin-web/src/api/*.ts`。

在线接口文档：`GET /api/docs` 返回结构化接口清单（公开接口），前端「接口文档」页可视化检索浏览。
清单由控制器源码自动生成（详见 [后端开发规范/14-接口文档](./knowledge/后端开发规范/14-接口文档.md)）。

## AI 辅助二次开发

仓库自带 [ly-admin-dev 开发技能](./.agents/skills/ly-admin-dev/SKILL.md)，覆盖模块定位、前后端开发、数据库迁移、菜单权限、多租户、性能调优、并发验证和测试交付。用 AI 打开仓库根目录后，支持 `$` 技能调用的工具可以使用 `$ly-admin-dev`。其他能读取仓库文件的工具可直接使用下面的提示词。

> 请先阅读 `.agents/skills/ly-admin-dev/SKILL.md`，按需查看它链接的参考文件。给参数管理增加“是否内置”筛选，沿用现有分页和权限，验证筛选、重置和手机布局，说明实际运行的检查。

也可以在根目录运行 `node .agents/skills/ly-admin-dev/scripts/locate.mjs config`，查找对应的控制器、菜单权限和前端调用位置。把 `config` 换成 `--list` 可查看模块名。定位脚本只读本地源码，无需安装依赖或连接数据库。

开发前端时，使用 `node .agents/skills/ly-admin-dev/scripts/locate.mjs --components` 查看组件名，再运行 `node .agents/skills/ly-admin-dev/scripts/locate.mjs --component ProTable` 查找组件实现、示例、引用页面与相关测试。

## 贡献指南

欢迎提交 Issue 与 Pull Request。

1. **环境**：按[快速开始](#快速开始)拉起项目；根目录 `pnpm install` 以装配 husky 钩子。
2. **分支**：从 `main` 切出特性分支（命名 `feature/*` / `fix/*` / `hotfix/*`）。
3. **编码**：遵循 [前端开发规范](./knowledge/前端开发规范/00-导读.md)、[后端开发规范](./knowledge/后端开发规范/00-导读.md) 与 [Git 提交规范](./knowledge/Git提交规范/00-导读.md)；提交信息使用 Conventional Commits（`pnpm run commit` 可交互生成）。
4. **提交前自检**（务必全绿）：

   ```bash
   pnpm run format:check      # Prettier
   pnpm run lint              # ESLint（--max-warnings 0）
   pnpm run stylelint         # Stylelint
   pnpm run guard:deps        # 依赖基线
   pnpm run guard:perf        # 前端性能反模式（pre-push 自动执行）
   pnpm run guard:locale      # 语言包 key / 占位符一致
   (cd ly-admin-api && pnpm run typecheck && pnpm run lint && pnpm run test && pnpm run test:e2e)
   (cd ly-admin-web && pnpm run type-check)
   ```

5. **PR**：说明背景与改动点，关联相关 Issue，并确保上述检查通过。
6. **推送**：本仓库是**双远端**（`origin` = Gitee，主远端 `https://gitee.com/lanyun417/ly-admin.git`；
   `github` = GitHub 镜像 `https://github.com/LanYun417/LanYun-Admin.git`），
   用 `git pushall` 一次推两边；fetch / pull 只走 `origin`。细节见
   [Git 提交规范/02-分支与发布](./knowledge/Git提交规范/02-分支与发布.md)。

> 新增后端业务模块请遵循 NestJS 分层（module → controller → service → dto），数据访问统一走 `PrismaService`；
> 表结构变更改 `prisma/schema/` 下对应的模型文件（按域分文件，见 base.prisma 的「文件划分」）后，
> 用 `pnpm run migrate:deploy` 应用迁移（新功能改模型后先 `pnpm run migrate:dev` 生成迁移 SQL 并入库），再执行 `pnpm run prisma:comments`（后者把 `///` 同步为库内表/字段 COMMENT）。

## 常见问题

**Q1：端口被占用（3100 / 5173）？**
后端 3100 是固定端口，三处必须一致：`ly-admin-api/.env` 的 `PORT`、`vite.config.ts` 中 proxy 的 `target`、`scripts/dev.mjs` 的 `API_PORT`——被占需改这三处并同步换掉。
前端 5173 **不锁死**（vite 默认 `strictPort: false`）：被占用时自动顺延到 5174 / 5175…，启动不会失败，以 [web] 输出的 Local 行为准；想固定端口就改 `ly-admin-web/.env.development` 的 `VITE_PORT`。

> 端口固定 **3100**，与 `vite.config.ts` 的 proxy `target`、`scripts/dev.mjs` 的 `API_PORT` 保持一致。

**Q2：启动即报 JWT 相关错误？**
`JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` 为**必填**且需互不相同。按[第 3 步](#3-配置环境变量)生成随机值填入 `ly-admin-api/.env`。

**Q3：数据库连不上（`ECONNREFUSED` / `Access denied` / `Unknown database`）？**
确认 MySQL 已启动、`ly_admin` 库已创建；核对 `ly-admin-api/.env` 的 `DB_*`（或 `DATABASE_URL`）。库不存在时执行[第 1 步](#1-准备数据库)的建库 SQL。

**Q4：报缺表 / `Table 'ly_admin.xxx' doesn't exist`？**
Prisma 7 不在启动时建表。新库执行 `cd ly-admin-api && pnpm run migrate:deploy`（如需恢复注释，再跑 `pnpm run prisma:comments`）；历史 `db push` 库先按[多租户升级与隔离](./deploy/README.md#多租户升级与隔离)核对迁移基线。

**Q5：登录 / 鉴权正常，但登出黑名单、登录限流没生效？**
这两项依赖 Redis。生产环境默认还要求 Redis 登记与核对会话，请启动 Redis 并配置 `REDIS_*`。开发环境未启用 Redis 时，相关增强功能会降级。

**Q6：Tailwind 样式不生效？**
本项目 Tailwind 采用 v4 的 CSS 优先配置，**刻意不引入 preflight**（避免破坏 Element Plus），**不做全局重置**属预期行为。若工具类整体失效，检查 `ly-admin-web/src/styles/index.css` 是否含 `@import url('tailwindcss/utilities.css')`、是否在 `main.ts` 末尾引入。改动 `@theme` 令牌后建议重启一次 dev server 确保产物刷新。

**Q7：提交时 husky 钩子不执行？**
在**根目录**执行 `pnpm install`（会触发 `prepare` → `husky`），确认 `.husky/` 下存在 `pre-commit` 与 `commit-msg`。只在 `ly-admin-web/` 或 `ly-admin-api/` 装依赖不会装配钩子。

**Q8：登录成功但菜单为空？**
菜单由后端按当前用户角色下发。`super_admin` 仍为空说明种子未写入，执行 `cd ly-admin-api && pnpm run seed`（幂等）；普通角色请在「角色管理 → 菜单授权」中勾选。

**Q9：上传文件后访问 404？**
确认 `ly-admin-api/uploads/` 存在且可写；确保后端已启动、前端代理已转发 `/static`。分离部署时还需把前端 origin 配进 `UPLOAD_ALLOWED_REFERERS`。

**Q10：接口 401 且反复跳登录？**
accessToken 过期会由前端自动刷新（`ly-admin-web/src/api/request.ts`）；refreshToken 也失效则登出。检查 `JWT_*` 配置一致性与服务器时间是否准确。

## 许可

本项目基于 [MIT 许可证](./LICENSE) 开源。
