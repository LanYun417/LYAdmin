<p align="center">
  <img src="ly-admin-web/src/assets/logo.svg" alt="LYAdmin" width="480">
</p>

<p align="center"><em>An out-of-the-box general-purpose admin dashboard foundation</em></p>

<p align="center">
  <a href="./README.md">简体中文</a> | <strong>English</strong>
</p>

> LYAdmin is a ready-to-extend admin foundation featuring JWT dual-token authentication, RBAC + data scopes, optional multi-tenancy and admin MFA, system management (users / roles / menus / departments / dictionaries / configs), three log categories, file management, notification center, online sessions and server monitoring (CPU / memory / disk / network throughput), SSE real-time push (notifications / metrics / sessions), a code generator, ECharts dashboards, and Chinese/English UI. Both frontend and backend are fully typed in TypeScript and follow strict layering and unified engineering conventions.

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-42b883" alt="Vue" height="20">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178c6" alt="TypeScript" height="20">
  <img src="https://img.shields.io/badge/Vite-8-646cff" alt="Vite" height="20">
  <img src="https://img.shields.io/badge/Element%20Plus-2.14-409eff" alt="Element Plus" height="20">
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4.3-38bdf8" alt="Tailwind CSS" height="20">
  <img src="https://img.shields.io/badge/NestJS-12-e0234e" alt="NestJS" height="20">
  <img src="https://img.shields.io/badge/Prisma-7-2d3742" alt="Prisma" height="20">
  <img src="https://img.shields.io/badge/MySQL-8-4479a1" alt="MySQL" height="20">
  <img src="https://img.shields.io/badge/node-%3E%3D24-339933" alt="Node" height="20">
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License" height="20">
</p>

<p align="center">
  <a href="https://admin-d.lanyunx.com/"><strong>Live demo: admin-d.lanyunx.com</strong></a>
  <br>
  <sub>Demo account <code>visitor</code> / <code>a12345678</code></sub>
</p>

## Contents

- [Introduction](#introduction)
- [About this project](#about-this-project)
- [Live demo](#live-demo)
- [Screenshots](#screenshots)
- [Frontend component gallery](#frontend-component-gallery)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Quick start](#quick-start)
- [Default credentials](#default-credentials)
- [Available scripts](#available-scripts)
- [Environment variables](#environment-variables)
- [Deployment](#deployment)
- [API conventions](#api-conventions)
- [AI-assisted development](#ai-assisted-development)
- [Contributing](#contributing)
- [FAQ](#faq)
- [License](#license)

---

## Introduction

LYAdmin targets internal operations and management back offices. It provides a starting point that can be extended directly, turning capabilities commonly rebuilt for every enterprise admin system into ready-made vertical slices: authentication, authorization, system management, logging, file handling, code generation, and dashboards.

Design principles:

- **Separated frontend/backend with strict layering**: backend follows `module → controller → service`, all data access goes through `PrismaService` (no hand-built SQL in the business layer); frontend is organized into `views / api / store / components`.
- **Convention over configuration**: unified response envelope, pagination, error codes, menu-driven dynamic routes, and button-level permission directive.
- **No magic secrets**: JWT secrets and similar sensitive settings have **no default values**; the server refuses to start if they are missing, avoiding "default password" incidents.
- **Responsive by default**: narrow-screen (mobile) adaptation is a baseline requirement, and fixed-size overlays go through responsive wrappers.

## About this project

This project was **developed entirely by AI**: requirements analysis, system design, frontend and backend implementation, tests, and documentation were all produced by AI under human review. The architecture docs, coding standards, and commit history in this repository are artifacts of that process.

- Unified engineering quality gates apply throughout (ESLint / Prettier / Stylelint / type checking / dependency baseline guard) and must be green before committing.
- Please use this repository with the mindset of reviewing AI-generated code — issues and improvements are welcome via Issues and Pull Requests.

## Live demo

| Item         | Value                                                               |
| ------------ | ------------------------------------------------------------------- |
| URL          | <https://admin-d.lanyunx.com/>                                      |
| Demo account | `visitor`                                                           |
| Password     | `a12345678`                                                         |
| Role         | `viewer` (read-only: list / query only; no create, edit, or delete) |

> The demo is deployed on the public internet, its data may be reset at any time. **Do not store any real business data there.**
> The `visitor` account exists only in the demo environment and is **not** part of local seeding. For local development, use the [default credentials](#default-credentials) below.

## Screenshots

![Dashboard](./screenshot/dashboard.png)

| Menu management                                      | Operation logs                                    |
| ---------------------------------------------------- | ------------------------------------------------- |
| ![Menu management](./screenshot/menu-management.png) | ![Operation logs](./screenshot/operation-log.png) |

| Code generator                                     | User profile                              |
| -------------------------------------------------- | ----------------------------------------- |
| ![Code generator](./screenshot/code-generator.png) | ![User profile](./screenshot/profile.png) |

## Frontend component gallery

After signing in, open **Component Gallery** in the sidebar. It ships 24 interactive examples with search by component name or Chinese scenario description, live interaction, copyable Vue source, and API notes. Visit `/gallery?demo=ProTable` to open the equipment ledger example directly. Examples use local mock data; attachment previews and import demos never write to the business database.

![Component gallery and equipment ledger example](./screenshot/component-gallery.png)

| Development scenario                                          | Reference implementation                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Filterable, paginated, column-configurable, editable page     | [Configurable table](./ly-admin-web/src/gallery/examples/ProTableExample.vue), [Free-layout list](./ly-admin-web/src/gallery/examples/TablePageExample.vue)                                                                                                                                                |
| Form validation, submission, dialogs and drawers              | [Configurable form](./ly-admin-web/src/gallery/examples/ProFormExample.vue), [Edit container](./ly-admin-web/src/gallery/examples/FormDialogExample.vue)                                                                                                                                                   |
| Users, departments, roles, dictionaries, cross-page selection | [User & organization](./ly-admin-web/src/gallery/examples/UserSelectExample.vue), [Dictionary controls](./ly-admin-web/src/gallery/examples/DictSelectExample.vue), [Cross-page selection](./ly-admin-web/src/gallery/examples/TableSelectExample.vue)                                                     |
| Attachments, import feedback, permissions and diffs           | [Upload](./ly-admin-web/src/gallery/examples/FileUploadExample.vue), [Import](./ly-admin-web/src/gallery/examples/ImportDialogExample.vue), [Permission button](./ly-admin-web/src/gallery/examples/PermissionButtonExample.vue), [Diff viewer](./ly-admin-web/src/gallery/examples/DiffViewerExample.vue) |

[Mobile view](./screenshot/component-gallery-mobile.png) · [Component guidelines (Chinese)](./knowledge/前端开发规范/20-业务组件封装.md) · [Browse all examples](./ly-admin-web/src/gallery/examples/)

## Features

| Area                     | Capabilities                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication           | Password login, graphical CAPTCHA, JWT dual tokens (access 2h / refresh 7d), silent refresh, instant logout invalidation (Redis blacklist), login rate limiting, forced logout on account disable, **concurrent device cap** (default 3, configurable in system params; oldest session is revoked and the user is notified on overflow; exempt roles such as `viewer` are unlimited)                                                                                       |
| Authorization            | Classic RBAC (user–role–menu) + **data scopes** (all / custom departments / own department and below / self only); menu tree → dynamic routes; button-level `v-permission`                                                                                                                                                                                                                                                                                                 |
| Users                    | Paginated query, CRUD, enable/disable, password reset, role assignment, avatar upload, department membership, batch import by pasting a name list or uploading CSV                                                                                                                                                                                                                                                                                                         |
| Roles                    | CRUD, menu permission tree, data scope selection, unique code validation                                                                                                                                                                                                                                                                                                                                                                                                   |
| Menus                    | Tree-table CRUD, directory / menu / button types, icon picker, ordering, visibility, route and component paths, permission identifiers                                                                                                                                                                                                                                                                                                                                     |
| Departments              | Organization tree CRUD, parent selection, cycle prevention, delete protection                                                                                                                                                                                                                                                                                                                                                                                              |
| Dictionaries             | Two tables for types and items; type code immutable after creation; built-in dictionary protection; `useDict` cached accessor on the frontend                                                                                                                                                                                                                                                                                                                              |
| Configs                  | Single-value system parameters; key immutable after creation; built-in parameters cannot be deleted                                                                                                                                                                                                                                                                                                                                                                        |
| Logs                     | Login / operation / HTTP access logs; filtering, export, single and batch deletion; automatic archiving and cleanup by retention days and row count; file rotation and total disk quota; metadata-only capture for sensitive endpoints; end-to-end `traceId` (`X-Request-Id` response header ties HTTP ↔ operation ↔ error logs together); **async export center** (large exports become background tasks with in-app notification on completion and automatic cleanup)    |
| Files                    | Multi-file upload, hash-based instant upload pre-check, extension-based directory layout, type/size allowlists, multi-condition listing, download, delete, static serving with hotlink protection and on-demand image resizing; **chunked upload** (5 MiB chunks, 3 parallel lanes / 1 on slow networks, transient failure retry, pause/resume, resume from breakpoint, streaming hash check on merge) and **chunked download** (Range requests with retries and progress) |
| Code generator           | Introspect table schema → preview → generate frontend/backend CRUD scaffolding (download ZIP or write into the project, including Prisma model and NestJS module wiring)                                                                                                                                                                                                                                                                                                   |
| Component gallery        | Searchable catalog, interactive demos, Vue SFC source, and API notes; supports both config-driven and slot-based development                                                                                                                                                                                                                                                                                                                                               |
| API docs                 | `GET /api/docs` scans controllers to produce an endpoint catalog (method / path / permission / description); browsable by module in the frontend "API Docs" page                                                                                                                                                                                                                                                                                                           |
| Notifications            | In-app messages with navbar unread badge, listing, mark-read / mark-all-read, per-recipient isolation; **SSE real-time push** delivers new messages immediately without waiting for the next page load                                                                                                                                                                                                                                                                     |
| Online users             | Active session list (deduplicated by `sid`, token refresh does not inflate counts), device details (browser / OS / IP geolocation / login time / duration / last activity), forced logout (deletes the session so tokens carrying that `sid` fail immediately)                                                                                                                                                                                                             |
| Server monitoring        | CPU (overall / per-core, cgroup quota aware), memory, disk, load average, process; **network activity** (rx/tx rate, cumulative traffic, errors / drops); Linux reads `/proc/net/dev` at the 3s sampling cadence, Windows uses NIC counters (15s due to subprocess overhead), loopback excluded; metrics are delivered over **SSE** (one frame every 3s) with automatic polling fallback on disconnect                                                                     |
| Dashboard                | Stat cards, 7-day login trend, operation type distribution, users per role (ECharts)                                                                                                                                                                                                                                                                                                                                                                                       |
| Profile                  | Edit profile, change password (old password verification), avatar; **extended profile** (bio / birthday / company / title / location in a separate `sys_user_profile` table); **user devices** (own browser / IP / geolocation / login & last activity / duration, with self-service sign-out of other devices)                                                                                                                                                            |
| i18n                     | vue-i18n Chinese / English switcher in the navbar; `pnpm run guard:locale` enforces key and placeholder parity across locale files                                                                                                                                                                                                                                                                                                                                         |
| Markdown editor          | Built-in Vditor (lazy-loaded, self-hosted assets, light/dark theme aware)                                                                                                                                                                                                                                                                                                                                                                                                  |
| Layout & UX              | Collapsible sidebar, breadcrumbs, tagsView, keep-alive, dark mode, mobile responsive layout, 403 / 404 / 500 pages                                                                                                                                                                                                                                                                                                                                                         |
| Multi-tenancy (optional) | Disabled by default; platform provisions companies, isolates data, sessions and files by tenant ID, with seat limits, feature entitlements, expiry suspension; mandatory admin MFA (TOTP + recovery codes), tenant-scoped log privacy; see [Multi-tenancy (optional)](#multi-tenancy-optional)                                                                                                                                                                             |

### Multi-tenancy (optional)

Disabled by default after installation or upgrade. Existing accounts, users, permissions, and history remain in the platform space. Companies share one service and database, with isolation by tenant ID. The platform provisions companies; company admins manage their own employees. Self-service registration, subscriptions, and billing are not provided.

1. Sign in with the built-in platform `admin`, change the initial password immediately, and consider enabling MFA. Open **Tenant Management** and turn on **Multi-tenancy**. Company admins, other platform accounts, and API Keys cannot toggle this setting.
2. Click **Create Company** and enter the company name, fixed login code, admin account, and initial password. The default seat limit is 100 (including the admin) and can be customized. Leaving expiry empty means no expiration.
3. Click **Copy Login Link** and hand it to the company admin; deliver the initial password through a separate channel. The link contains only the company code. The generic login page also accepts a code with the platform field left blank. Company accounts must change their password on first login.
4. Company admins can create employees under **System Management → Users** or paste one name per line for batch import. Different companies may use identical account names. Companies manage their own roles, departments, and positions. The platform can independently grant dictionaries, configs, notices, file storage, and log export.
5. To suspend a company, uncheck **Enable Company** in its edit dialog; affected users must sign in again after saving. Turning off the master switch blocks all companies while preserving data and settings. After re-enabling, suspended or expired companies still cannot log in and old tokens are not restored.

**Admin MFA** can be enabled separately in **Tenant Management**. Once `SECRETS_ENCRYPTION_KEY` is configured on the server, a built-in platform admin binds an authenticator app in Profile, stores recovery codes offline, and signs in again with a TOTP code to activate mandatory MFA. This policy is off by default and applies to platform super admins and company admins; regular employees may opt in on their own.

When **Logs & Export** is granted, companies view their own login, operation, and HTTP access logs according to role permissions. The download center lists only export tasks initiated by the current user. Log retention caps are calculated per company. Runtime log files on server disk are managed centrally by the platform.

For existing installations, read the [multi-tenancy upgrade and isolation notes](./deploy/README.md#多租户升级与隔离) first.

## Tech stack

| Layer                   | Technologies                                                                                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend framework      | Vue 3.5 + Vue Router 5 + Pinia 4 (`pinia-plugin-persistedstate`)                                                                                                                                        |
| Frontend UI / ecosystem | Element Plus 2.14 + Tailwind CSS 4.3 + `bootstrap-icons` + ECharts 6 + Vditor 4 + axios + dayjs + vue-i18n 11 + `@vueuse/core` + `lodash-es` + nprogress                                                |
| Frontend tooling        | Vite 8 + TypeScript 5.9 + vue-tsc; `unplugin-auto-import` + `unplugin-vue-components` for on-demand imports; `vite-plugin-compression2` for build-time gzip / brotli                                    |
| Backend framework       | NestJS 12 + TypeScript (pure ESM, Express 5 adapter)                                                                                                                                                    |
| Backend data layer      | Prisma 7 + `@prisma/adapter-mariadb` (driver adapter for runtime connections; CLI connection string in `prisma.config.ts`)                                                                              |
| Backend libraries       | jose (JWT), @node-rs/bcrypt (passwords), class-validator / class-transformer (validation), multer (uploads), sharp (image processing), redis (official node-redis: CAPTCHA / blacklist / rate limiting) |
| Database / cache        | MySQL 8.x (database `ly_admin`, utf8mb4); Redis required by default in production, optional for local development                                                                                       |
| Engineering standards   | ESLint 10 + oxlint 1.88 (backend) + Prettier 3.9 + Stylelint 17 + husky 9 + lint-staged 17 + commitlint 21 + cz-git                                                                                     |

> Code style is enforced by ESLint / oxlint / Prettier / Stylelint and commit messages by commitlint, all intercepted by husky hooks before commit.

## Project structure

```
ly-admin/
├─ ly-admin-web/              # Frontend (Vue 3 + Vite + Element Plus)
├─ ly-admin-api/              # Backend (NestJS 12 + Prisma 7)
│  ├─ web/                    # Built frontend assets served by the backend (not committed)
│  ├─ uploads/                # Uploaded files (not committed)
│  ├─ cache/                  # Image processing cache (runtime artifact, not committed)
│  └─ logs/                   # Log files
├─ .husky/                    # Git hooks (pre-commit / commit-msg / pre-push)
├─ scripts/                   # Quality gates: deps-guard / perf-guard / bundle-budget /
│                             #   check-tracked-imports / check-locale-keys / deps-audit /
│                             #   db-backup / slow-sql-report
├─ package.json               # Root scripts: lint / format / commit / dev
├─ eslint.config.mjs          # ESLint flat config (covers web + api)
├─ .prettierrc.json           # Prettier rules
├─ .stylelintrc.json          # Stylelint rules
├─ commitlint.config.cjs      # Conventional Commits rules
├─ .czrc                      # cz-git interactive commit config
├─ lint-staged.config.cjs     # Staged-file lint / format dispatch
├─ LICENSE                    # MIT
├─ README.md                  # Chinese documentation
└─ README.en.md               # English documentation
```

**Frontend `ly-admin-web/src`**

```
ly-admin-web/src/
├─ api/          # axios instance (request.ts) + endpoint modules
├─ assets/       # Static assets
├─ components/   # Tables, forms, selectors, uploads, permission actions, charts, feedback
├─ directives/   # v-permission button-level directive and registration
├─ composables/  # useTable, useFormSubmit, useDict, useChart, etc.
├─ gallery/      # Component catalog, examples and lazy-loaded entry (/gallery)
├─ layout/       # Main layout (AppMain / Navbar / Sidebar / TagsView)
├─ locales/      # Locale packs (zh-CN / en-US, keys checked by guard:locale)
├─ router/       # Router instance / static routes / global guard
├─ store/        # Pinia stores (user / permission / app / tagsView / notice)
├─ styles/       # index.css (Tailwind v4 entry + @theme tokens) / element.scss (EP overrides)
├─ types/        # Global types / API DTOs / route meta
├─ utils/        # auth / format / permission / validate / echarts (on-demand) / chartTheme / element
├─ views/        # Pages: home, login, system/*, tenants, monitor/*, log/*, files,
│                #   profile, tool/*, docs, gallery, redirect, sso-callback, error/*
├─ App.vue       # Root component
└─ main.ts       # Entry: stylesheet order, Pinia/Router/directives registration
```

**Backend `ly-admin-api/`**

```
ly-admin-api/
├─ prisma/
│  ├─ schema/                 # Directory-based schema, split by domain (/// is the sole source of DB COMMENTs)
│  │  ├─ base.prisma          #   Shared conventions + generator + datasource
│  │  ├─ system.prisma        #   Users / roles / menus / departments + join tables
│  │  ├─ tenant.prisma        #   Companies / platform tenant settings
│  │  ├─ dict-config.prisma   #   Dictionary types / items / system configs
│  │  ├─ log.prisma           #   Login / operation / HTTP access / task execution logs
│  │  ├─ file.prisma          #   File management
│  │  ├─ mfa.prisma / api-key.prisma / user-profile.prisma
│  │  │                       #   TOTP MFA / API keys & webhooks / extended profile
│  │  ├─ export.prisma / import.prisma / task.prisma / queue.prisma
│  │  │                       #   Async export / import / tasks / queue jobs
│  │  ├─ alert.prisma / ip-rule.prisma / ldap.prisma / sso.prisma
│  │  │                       #   Alerts / IP rules / LDAP / SSO
│  │  ├─ entity-history.prisma / feature-flag.prisma
│  │  │                       #   Entity change history / feature flags
│  │  └─ generated.prisma     #   Code generator injection area ([GEN-ANCHOR], do not hand-add models)
│  └─ seed.ts                 # CLI seed (pnpm run seed)
├─ scripts/
│  ├─ prisma-comments.ts      # Sync schema /// comments into database table/column COMMENTs
│  ├─ gen-api-docs.mjs        # Scan controllers to generate API docs (docs:gen / prebuild)
│  └─ update-ip2region.ts     # Download / verify / atomically replace IP geolocation data
├─ src/
│  ├─ common/                 # Shared layer: config / utils / exception / http / auth /
│  │                          #   tenant / log / file / ip / redis / crypto / event / queue / dto
│  ├─ modules/                # Feature modules (module / controller / service / dto):
│  │                          #   auth, menu, users, roles, depts, dict, config, tenants, mfa,
│  │                          #   dashboard, gen, files, profile, logs, notice, monitor, docs,
│  │                          #   health, sse, api-key, security, sso, ldap, alert, export,
│  │                          #   import, ip-rule, task, entity-history, feature-flag, mcp, backup
│  ├─ prisma/                 # PrismaModule / PrismaService (driver adapter) / seed.service (idempotent startup seed)
│  ├─ generated/              # Generated Prisma Client (committed, do not edit manually)
│  ├─ app.module.ts           # Root module (global guards / interceptors / filter)
│  └─ main.ts                 # Entry (response adapter, global pipeline, static hosting)
├─ test/                      # vitest unit + e2e tests (smoke / contract / core CRUD, requires local MySQL)
├─ prisma.config.ts           # Prisma CLI connection string and schema path
└─ package.json
```

## Quick start

### Requirements

| Item    | Requirement                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------- |
| Node.js | >= 24.0.0 (verified on v24.x)                                                                     |
| pnpm    | >= 12 (`packageManager: pnpm@12.23.0`)                                                            |
| MySQL   | 8.x running, with database `ly_admin` (utf8mb4) created in advance                                |
| Redis   | Required by default in production; used for sessions, shared CAPTCHA, blacklist and rate limiting |

### 1. Prepare the database

```sql
CREATE DATABASE IF NOT EXISTS `ly_admin`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_general_ci;
```

> Schema is managed by Prisma. Use `pnpm run migrate:deploy` on a new database to create tables and migration history.
> Seed data is applied **idempotently** on every server startup, or manually with `pnpm run seed`.

### 2. Install dependencies

Install root dependencies (tooling + husky hooks) **first**:

```bash
pnpm install                       # From the repo root; pnpm workspace installs both packages
```

### 3. Configure environment variables

```bash
cd ly-admin-api
cp .env.example .env
```

At minimum, change two things:

- `DB_*`: database connection details.
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`: **required and must differ from each other**; startup fails if either is missing or blank. Generate values with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

See [Environment variables](#environment-variables) for the full list.

### 4. Sync schema and seed data

```bash
cd ly-admin-api
pnpm run migrate:deploy    # New database or database with migration history; verify baseline for legacy db push DBs
pnpm run prisma:generate   # Regenerate Prisma Client
pnpm run prisma:comments   # Sync /// schema docs into DB table/column COMMENTs (idempotent)
pnpm run seed              # Write default data (optional: startup also seeds idempotently)
```

> Prisma does not write schema `///` comments into the database (`db push` does not write them, `db pull` cannot read them back).
> `pnpm run prisma:comments` generates DDL from `///` in `prisma/schema/` and applies it idempotently; run it after changing comments or syncing schema. `pnpm run prisma:comments:check` detects drift (exit code 1 on mismatch, suitable for CI). These comments feed operations tooling and the code generator.

### 5. Start

```bash
# From the repo root: start backend and frontend in order (backend :3100, frontend :5173)
pnpm run dev
```

`pnpm run dev` is orchestrated by `scripts/dev.mjs` (zero third-party dependencies) and **guarantees the frontend starts only after the backend is ready**:

1. Probes `GET /api/health/live` — if a backend is already running, reuses it and only starts the frontend (also avoiding port conflicts);
2. Otherwise launches `nest start --watch` and polls the health check until 200 (process listening and routes mounted);
3. Frontend Vite defaults to port 5173 and is **not locked** (`strictPort: false`): if busy it increments +1 instead of failing; `dev.mjs` warns in advance with the occupying PID, and the actual URL is the `Local` line under `[web]`;
4. Any child exit tears down the whole process tree; Ctrl+C exits cleanly without killing a reused backend.

> **⚠️ The port must agree in three places**: `PORT` in `ly-admin-api/.env`, `proxy.target` in `ly-admin-web/vite.config.ts`, and `API_PORT` in `scripts/dev.mjs` (default **3100**).
> If they diverge, `pnpm run dev` will mistake an unrelated service on that port for the backend.

```bash
pnpm run dev -- --fresh   # Ignore any running backend and force a fresh instance
```

Or start them separately:

```bash
pnpm run dev:api    # Backend http://localhost:3100
pnpm run dev:web    # Frontend http://localhost:5173
```

Once running:

- Frontend: <http://localhost:5173>
- Health probes: `GET http://localhost:3100/api/health/live` (liveness only) and `GET http://localhost:3100/api/health/ready` (checks MySQL / Redis; returns 503 if MySQL or required Redis is unavailable)
- Root probe: `GET http://localhost:3100/api` (service name, status, version, uptime)

> The Vite dev server proxies `/api` and `/static` to `http://localhost:3100`, so development is same-origin with no CORS issues.

## Default credentials

| Account | Password | Role                        |
| ------- | -------- | --------------------------- |
| `admin` | `123456` | Super admin (`super_admin`) |

The first startup automatically seeds this super admin, default roles, and the full menu tree.

> **Security note**: default credentials are for initial local login only. Change the password immediately after deployment and never expose the default password publicly.
>
> The `visitor` account in the [Live demo](#live-demo) is created only in the demo environment and does not exist locally.

## Available scripts

### Root

| Command                      | Description                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------------------- |
| `pnpm run dev`               | Start backend and frontend in order (see `scripts/dev.mjs`)                                        |
| `pnpm run dev:api`           | Start backend only                                                                                 |
| `pnpm run dev:web`           | Start frontend only                                                                                |
| `pnpm run lint`              | ESLint across the repo (`--max-warnings 0`)                                                        |
| `pnpm run lint:fix`          | ESLint autofix                                                                                     |
| `pnpm run format`            | Prettier format across the repo                                                                    |
| `pnpm run format:check`      | Prettier check (no writes)                                                                         |
| `pnpm run stylelint`         | Stylelint check                                                                                    |
| `pnpm run stylelint:fix`     | Stylelint autofix                                                                                  |
| `pnpm run guard:deps`        | Verify runtime dependencies in all three `package.json` files match the baseline                   |
| `pnpm run guard:deps:update` | Regenerate the dependency baseline after an intentional change                                     |
| `pnpm run guard:audit`       | Dependency vulnerability audit (non-blocking warning; `--strict` makes it blocking)                |
| `pnpm run guard:imports`     | Verify relative imports in tracked files resolve (clean clone builds)                              |
| `pnpm run guard:locale`      | Verify zh-CN / en-US locale key and placeholder parity                                             |
| `pnpm run guard:perf`        | Frontend performance anti-pattern gate (root barrel imports / command APIs / static route imports) |
| `pnpm run guard:bundle`      | Budgets for total JS/CSS, chunks, and entry Brotli/gzip size                                       |
| `pnpm run slow-sql`          | Aggregate slow SQL report (reads `ly-admin-api/logs/db-*.log`)                                     |
| `pnpm run backup:db`         | Database backup (`mysqldump → gzip`, keeps 7 copies by default)                                    |
| `pnpm run commit`            | Interactive Conventional Commit via cz-git                                                         |
| `pnpm run prepare`           | Install husky hooks (runs automatically after `pnpm install`)                                      |

### Frontend `ly-admin-web/`

| Command                   | Description                                                                                                                                                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm run dev`            | Vite dev server (:5173)                                                                                                                                                                                                                                            |
| `pnpm run build`          | Type check + production build                                                                                                                                                                                                                                      |
| `pnpm run build:only`     | Build without type check                                                                                                                                                                                                                                           |
| `pnpm run preview`        | Preview production build locally                                                                                                                                                                                                                                   |
| `pnpm run type-check`     | Type check only (`vue-tsc --noEmit`)                                                                                                                                                                                                                               |
| `pnpm run test`           | Vitest unit tests, including component interaction and gallery/source consistency                                                                                                                                                                                  |
| `pnpm run test:generated` | Generate pages and API modules from in-memory samples and run strict type checking, no DB needed                                                                                                                                                                   |
| `pnpm run test:e2e:web`   | Playwright E2E (desktop + 390px mobile layout regression). Prerequisite: backend on 3100 with `CAPTCHA_ENABLED=false`, frontend dev on 5173 (Playwright starts them automatically or reuses running ones); first run needs `pnpm exec playwright install chromium` |

### Backend `ly-admin-api/`

| Command                          | Description                                                                                         |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `pnpm run start:dev`             | Nest watch mode (:3100, per `PORT` in `.env`)                                                       |
| `pnpm run start:debug`           | Same watch mode with Node debug port                                                                |
| `pnpm run build`                 | Compile to `dist/`                                                                                  |
| `pnpm run start:prod`            | Run compiled output `node dist/main`                                                                |
| `pnpm run migrate:dev`           | Generate and apply a migration (development; commit the generated SQL)                              |
| `pnpm run migrate:deploy`        | Apply existing migrations (production / containers)                                                 |
| `pnpm run migrate:status`        | Show migration status                                                                               |
| `pnpm run prisma:push`           | Push schema (only for verifying baseline on legacy `db push` DBs; use `migrate:deploy` for new DBs) |
| `pnpm run prisma:comments`       | Sync `///` schema comments to DB table/column COMMENTs                                              |
| `pnpm run prisma:comments:check` | Detect DB comment drift (exit code 1 on mismatch)                                                   |
| `pnpm run prisma:generate`       | Regenerate Prisma Client                                                                            |
| `pnpm run prisma:studio`         | Launch Prisma Studio                                                                                |
| `pnpm run docs:gen`              | Rescan controllers to regenerate API docs (automatic `prebuild` of `build`)                         |
| `pnpm run ip2region:update`      | Download / update IP geolocation data (~10MB, not committed)                                        |
| `pnpm run seed`                  | Run seed data separately (idempotent)                                                               |
| `pnpm run typecheck`             | Type check only (`tsc --noEmit`)                                                                    |
| `pnpm run lint`                  | oxlint (type-aware)                                                                                 |
| `pnpm run test`                  | Vitest unit tests                                                                                   |
| `pnpm run test:e2e`              | Vitest e2e contract tests (requires local MySQL; recommended in CI and before commits)              |

## Environment variables

> **Single source of truth**: `ly-admin-api/.env.example` is authoritative; detailed explanations are in [Backend conventions / 03 Environment & config (Chinese)](./knowledge/后端开发规范/03-环境与配置.md).
> The table below covers required and frequently tuned variables; keep all three in sync when adding a variable (they previously drifted when multiple lists existed).

### Backend `ly-admin-api/.env`

| Variable                            | Example                              | Description                                                                                                                                                                                                    |
| ----------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                          | `development`                        | Runtime environment                                                                                                                                                                                            |
| `PORT`                              | `3100`                               | Backend port (must match frontend proxy and `dev.mjs`)                                                                                                                                                         |
| `DB_HOST` / `DB_PORT`               | `localhost` / `3306`                 | MySQL host / port                                                                                                                                                                                              |
| `DB_NAME` / `DB_USER`               | `ly_admin` / `root`                  | Database name / user                                                                                                                                                                                           |
| `DB_PASSWORD`                       | `your_password`                      | Database password (set to your real value)                                                                                                                                                                     |
| `DATABASE_URL`                      | `mysql://…`                          | Optional full connection string for Prisma CLI (takes precedence over `DB_*`)                                                                                                                                  |
| `DB_LOGGING`                        | `true`                               | Subscribe to Prisma query events (slow SQL logs `db-*.log`)                                                                                                                                                    |
| `DB_CONNECTION_LIMIT`               | `10`                                 | Connection pool cap (1–100)                                                                                                                                                                                    |
| `API_MAX_CONCURRENT`                | auto                                 | Per-process concurrency for normal endpoints; connection limit × 8, clamped to 12–64                                                                                                                           |
| `API_QUEUE_LIMIT`                   | auto                                 | Waiting queue for normal endpoints, concurrency × 4; `0` disables queueing                                                                                                                                     |
| `API_QUEUE_TIMEOUT_MS`              | `2000`                               | Max wait before entering business logic (ms)                                                                                                                                                                   |
| `API_TRANSFER_CONCURRENCY`          | auto                                 | Separate concurrency for uploads, chunk merges, sync exports and downloads (1–4)                                                                                                                               |
| `JWT_ACCESS_SECRET`                 | `<32-byte random hex>`               | accessToken secret (**required**, no default)                                                                                                                                                                  |
| `JWT_REFRESH_SECRET`                | `<32-byte random hex>`               | refreshToken secret (**required**, must differ from the above)                                                                                                                                                 |
| `JWT_ACCESS_EXPIRES_IN`             | `2h`                                 | accessToken lifetime                                                                                                                                                                                           |
| `JWT_REFRESH_EXPIRES_IN`            | `7d`                                 | refreshToken lifetime                                                                                                                                                                                          |
| `SECRETS_ENCRYPTION_KEY`            | `<32-byte random hex>`               | AES-256-GCM envelope key for TOTP seeds, SSO client secrets, LDAP and alert channel credentials (**required**; related features are disabled if absent; must match across instances and be backed up securely) |
| `SEED_ADMIN_PASSWORD`               | empty                                | Initial super admin password; empty uses the development default (warns in production)                                                                                                                         |
| `CAPTCHA_ENABLED`                   | `true`                               | Enable login CAPTCHA                                                                                                                                                                                           |
| `CAPTCHA_TTL_MS` / `CAPTCHA_LENGTH` | `300000` / `4`                       | CAPTCHA TTL (ms) / character count                                                                                                                                                                             |
| `TRUST_PROXY`                       | `1`                                  | Reverse proxy trust hops (only set when behind a proxy)                                                                                                                                                        |
| `UPLOAD_DIR`                        | `uploads`                            | Upload root directory (relative to `ly-admin-api/`)                                                                                                                                                            |
| `UPLOAD_MAX_SIZE`                   | `10485760`                           | Max single file size (bytes, 10MB)                                                                                                                                                                             |
| `UPLOAD_MAX_COUNT`                  | `10`                                 | Max files per request                                                                                                                                                                                          |
| `UPLOAD_USER_QUOTA_MB`              | `512`                                | Per-user cumulative upload quota (MB); `0` = unlimited                                                                                                                                                         |
| `UPLOAD_CHUNK_SIZE`                 | `5242880`                            | Chunk size (bytes, 5 MiB default; update frontend `CHUNK_SIZE` together)                                                                                                                                       |
| `UPLOAD_CHUNK_DIR`                  | `cache/chunks`                       | Temporary chunk directory (must be outside `UPLOAD_DIR` so partial files are never public)                                                                                                                     |
| `UPLOAD_CHUNK_TTL_HOURS`            | `24`                                 | Chunk retention hours; expired chunks are cleaned by a scheduled task                                                                                                                                          |
| `UPLOAD_CHUNK_MAX_TOTAL_SIZE`       | `2147483647`                         | Per-file byte cap for chunked uploads; values beyond signed INT range of `sys_file.size` are clamped to the column limit; user quota applies separately                                                        |
| `UPLOAD_CHUNK_SWEEP_ENABLED`        | `true`                               | Enable the chunk cleanup task                                                                                                                                                                                  |
| `UPLOAD_CHUNK_SWEEP_INTERVAL_HOURS` | `6`                                  | Chunk cleanup interval (hours)                                                                                                                                                                                 |
| `UPLOAD_CACHE_DIR`                  | `cache/images`                       | Image resize cache directory (must be outside `UPLOAD_DIR`)                                                                                                                                                    |
| `UPLOAD_ALLOWED_REFERERS`           | `http://localhost:5173`              | Hotlink Referer allowlist (comma separated; not needed for same-origin deployment)                                                                                                                             |
| `CORS_ORIGIN`                       | localhost:5173 in dev, empty in prod | Origin allowlist for CORS; wildcards cannot carry credentials                                                                                                                                                  |
| `LOG_DIR`                           | `logs`                               | Log directory                                                                                                                                                                                                  |
| `LOG_FILE_MAX_SIZE_MB`              | `100`                                | Initial per-file size cap (MiB), maps to `sys.log.file.maxSizeMiB`                                                                                                                                             |
| `LOG_TOTAL_MAX_SIZE_MB`             | `2048`                               | Initial total cap for logs and archives (MiB), maps to `sys.log.file.totalMaxSizeMiB`                                                                                                                          |
| `LOG_ARCHIVE_DIR`                   | `logs/archive`                       | Archive root (default `<LOG_DIR>/archive`)                                                                                                                                                                     |
| `LOG_ARCHIVE_HOUR/MINUTE`           | `0` / `5`                            | Archive time (local time)                                                                                                                                                                                      |
| `LOG_ARCHIVE_KEEP_SOURCE`           | `false`                              | Keep source `.log` files after archiving                                                                                                                                                                       |
| `LOG_SLOW_SQL_MS`                   | `200`                                | Slow SQL threshold (ms)                                                                                                                                                                                        |
| `LOG_HTTP_QUEUE_MAX_SIZE`           | `5000`                               | In-memory HTTP log queue cap; oldest pending entries are dropped when full                                                                                                                                     |
| `LOG_HTTP_MAX_ROWS`                 | `50000`                              | Initial HTTP log row cap, maps to `sys.log.http.maxRows`                                                                                                                                                       |
| `LOG_OPERATION_MAX_ROWS`            | `50000`                              | Initial operation log row cap, maps to `sys.log.operation.maxRows`                                                                                                                                             |
| `LOG_LOGIN_MAX_ROWS`                | `50000`                              | Initial login log row cap, maps to `sys.log.login.maxRows`                                                                                                                                                     |
| `LOG_TASK_MAX_ROWS`                 | `50000`                              | Initial finished task log row cap, maps to `sys.log.task.maxRows` (running records excluded)                                                                                                                   |
| `LOG_HTTP_RETENTION_DAYS`           | `7`                                  | HTTP access log retention (days)                                                                                                                                                                               |
| `LOG_OPERATION_RETENTION_DAYS`      | `180`                                | Operation log retention (days)                                                                                                                                                                                 |
| `LOG_LOGIN_RETENTION_DAYS`          | `180`                                | Login log retention (days)                                                                                                                                                                                     |
| `LOG_RETENTION_HOUR/MINUTE`         | `0` / `10`                           | Retention cleanup schedule                                                                                                                                                                                     |
| `LOG_RETENTION_ENABLED`             | `true`                               | Master switch for DB retention by days and row count; file quota control works independently                                                                                                                   |
| `TAR_BIN`                           | `tar`                                | Custom tar executable (defaults to PATH lookup)                                                                                                                                                                |
| `IP2REGION_DB_PATH`                 | `data/ip2region_v4.xdb`              | Offline IP geolocation database path (silently degrades to empty string if missing)                                                                                                                            |
| `REDIS_HOST` / `REDIS_PORT`         | `127.0.0.1` / `6379`                 | Redis address (empty `REDIS_HOST` disables Redis)                                                                                                                                                              |
| `REDIS_PASSWORD` / `REDIS_DB`       | empty / `0`                          | Redis password / DB index                                                                                                                                                                                      |
| `WEB_DIST_DIR`                      | `web`                                | Frontend asset directory relative to `ly-admin-api/` (hosting skipped if absent)                                                                                                                               |
| `SECURITY_COOKIE_SECURE`            | follows production                   | Force Secure cookies in production; always set Secure on HTTPS requests                                                                                                                                        |
| `SECURITY_REQUIRE_SESSION_STORE`    | follows production                   | Require successful Redis session registration and verification in production                                                                                                                                   |
| `SECURITY_HSTS`                     | follows production                   | Send HSTS header (enabled by default when `NODE_ENV=production`)                                                                                                                                               |
| `CSP_POLICY`                        | empty                                | Empty uses the same-origin script baseline; a value replaces the entire policy                                                                                                                                 |
| `APP_VERSION` / `GIT_COMMIT`        | `dev` / empty                        | Version and commit hash shown in `/api` and `/api/health/live`                                                                                                                                                 |
| `NET_DEV_PATH`                      | empty                                | Override NIC counters file path (defaults to `/proc/net/dev` on Linux); useful for non-Linux integration tests or containers using a mounted host file                                                         |

**Adjusting log file capacity**　Sign in as the built-in platform admin `admin`, open **System Management → Configs**, and search for `sys.log.file.`. Default per-file cap is 100 MiB and total cap for logs plus compressed archives is 2048 MiB. All companies share the file quota; each service instance measures its own log directory.

Values are initialized from environment variables on first startup, after which system configs take precedence. Changes apply immediately on the current instance and sync to other instances every 30 seconds without a restart. Lowering the per-file cap affects only subsequent writes; existing files are not re-split. Lowering the total cap removes the oldest files and archives — back up first.

**Adjusting log row limits**　In **System Management → Configs**, search for `sys.log.` to set row caps for the four log categories independently (default 50,000 rows per table). `LOG_*_MAX_ROWS` is used only when built-in config entries are first created; existing settings are not overwritten by restarts or re-seeding. Changes take effect without a restart and are checked even when no new logs arrive.

**Upgrade note**　File and database caps are enabled by default. Export audit records needed for long-term retention before lowering limits or performing a first upgrade. Checks within 10 seconds are coalesced per table, keeping the newest records by time and primary key, deleting at most 1,000 rows per batch. Brief overshoot is allowed during write spikes or cleanup backlogs. A daily task still cleans HTTP, operation and login logs by retention days; whichever condition triggers first wins. Capacity and row settings must be positive integers, and total capacity must be at least the per-file cap. See [Logging & observability (Chinese)](./knowledge/后端开发规范/09-日志与可观测.md).

### Frontend `ly-admin-web/.env.development` / `.env.production`

| Variable               | Example            | Description                                                           |
| ---------------------- | ------------------ | --------------------------------------------------------------------- |
| `VITE_APP_TITLE`       | `蓝云后台管理系统` | Site title                                                            |
| `VITE_API_BASE_URL`    | `/api`             | axios baseURL (proxy / same-origin)                                   |
| `VITE_UPLOAD_BASE_URL` | `/static`          | Static asset prefix                                                   |
| `VITE_PORT`            | `5173`             | Preferred dev server port (development only; auto-increments if busy) |

## Deployment

### Low bandwidth and small servers

- When the browser enables data saver, detects a slow network, or first-screen asset transfer is slow, the dashboard prefers lightweight charts. Full charts can be switched on at any time from the home page. Statistical scope and data sources remain identical.
- Same-origin deployment negotiates Brotli or gzip; releases include raw files alongside `.br` and `.gz`. Custom menu icons, rich text editor, and full charts are lazy-loaded.
- `DB_CONNECTION_LIMIT=3` is a reasonable starting point for a small single-process instance. With concurrency settings left blank, normal endpoints handle up to 24 concurrent requests plus 96 queued, and file transfers handle 2 concurrently. Saturation or queue timeout returns 503 with `Retry-After` before entering business logic. Re-measure with your CPU, memory, DB latency, and instance count.
- File transfer requests time out after 240 seconds. Temporary chunks are isolated by company and uploader; **when upgrading from an older version, unmerged uploads must be restarted**, while saved files are unaffected.
- See [Deployment & tuning (Chinese)](./deploy/README.md#低配服务器与并发保护) and [Performance & concurrency guide](./.agents/skills/ly-admin-dev/references/performance.md). Restart the API service after changing these settings.

### Option 1: Same-origin deployment (recommended)

Build the frontend directly into the backend directory and let the backend serve it:

```bash
cd ly-admin-web
# Output must land in ly-admin-api/web/: the backend reads path.resolve(ROOT_DIR, 'web')
# (ROOT_DIR is ly-admin-api/). Writing to <repo>/web/ makes the backend skip static hosting.
pnpm run build:only -- --outDir ../ly-admin-api/web --emptyOutDir

cd ../ly-admin-api
pnpm run build
NODE_ENV=production node dist/main.js
```

- On startup, if `web/` exists the backend serves it and falls back to `index.html` for frontend history routes.
- The asset directory can be overridden with `WEB_DIST_DIR` (relative to `ly-admin-api/`).
- Same-origin static assets pass hotlink protection automatically; no `UPLOAD_ALLOWED_REFERERS` configuration is needed.
- The backend serves `.br` and `.gz` variants directly. Hashed `assets/` files are cached for 1 year; root files such as `index.html` are revalidated every time. Public uploads may be cached for 30 days; company files require session and ownership checks and must never be shared-cached.

### Option 2: Separate frontend/backend deployment

- Deploy frontend assets to any static server / Nginx.
- Backend: set `CORS_ORIGIN` to the frontend origin and `UPLOAD_ALLOWED_REFERERS` to the frontend origin (otherwise `/static` requests are rejected as hotlinks with 403).
- Set frontend `VITE_API_BASE_URL` to the backend address (or unify prefixes at the gateway).

> In production, set `NODE_ENV=production` and run under a process manager (systemd / pm2 / container); ensure `UPLOAD_DIR`, `LOG_DIR`, and `cache` are writable and persistent.
> For first deployment, run `pnpm run migrate:deploy` to create tables and migration history (verify baseline on legacy `db push` DBs, see [Multi-tenancy upgrade & isolation](./deploy/README.md#多租户升级与隔离)), then `pnpm run prisma:comments` (Prisma 7 does not create tables at startup).

### Database backup (required for operations)

```bash
pnpm run backup:db                # mysqldump → gzip → ly-admin-api/backups/, keeps 7 copies by default
pnpm run backup:db -- --keep 14   # Override retention count
pnpm run backup:db -- --list      # List existing backups
```

- Password is read from `ly-admin-api/.env` and never passed on the command line; requires `mysqldump` on the host; output is `*.sql.gz` (`/backups` is gitignored).
- Schedule daily via crontab / Task Scheduler (retention based on your RPO), and keep the backup directory writable and off-host like `UPLOAD_DIR`.
- Slow query triage: `pnpm run slow-sql` aggregates `logs/db-*.log` (Prisma slow SQL events) into top normalized statements for index tuning (`SLOW_SQL_MS` sets the recording threshold).

## API conventions

- **Unified response envelope**: success `{ "code": 200, "message": "success", "data": <T> }`; failure `{ "code": <business code>, "message": "<description>", "data": null }`.
- **Pagination**: request `{ page, pageSize }`; response `data = { list, total, page, pageSize }`.
- **Error codes** (excerpt): `400` validation failure · `401` unauthenticated / invalid credentials / disabled account · `403` forbidden · `404` not found · `409` conflict · `500` server error.
- **Browser sessions** use HttpOnly, SameSite=Strict access and refresh cookies. The page holds only a session marker that cannot be used to log in on its own, and requests pair `X-Ly-Session` with the cookie. Upgrades require deploying frontend and backend together and signing in again. Production requires same-origin HTTPS and Redis by default; see [Deployment notes](./deploy/README.md).
- **API clients** continue to use `Authorization: Bearer <accessToken>`. Omitting browser-specific headers on login yields the original dual-token response. Real-time push also uses headers or same-origin cookies; tokens in URLs are no longer read.
- **Static assets**: `GET /static/:filename` (hotlink protection and on-demand image resizing enabled).

The code is the source of truth for endpoints: `src/modules/*/*.controller.ts` on the backend and `ly-admin-web/src/api/*.ts` on the frontend.

Online API catalog: `GET /api/docs` returns a structured public endpoint list, browsable in the frontend "API Docs" page. The list is generated automatically from controller source (see [Backend conventions / 14 API docs (Chinese)](./knowledge/后端开发规范/14-接口文档.md)).

## AI-assisted development

The repository includes the [ly-admin-dev skill](./.agents/skills/ly-admin-dev/SKILL.md), covering module location, frontend/backend development, database migrations, menus and permissions, multi-tenancy, performance tuning, concurrency verification, and test delivery. After opening the repository root with an AI assistant, tools that support `$` skill invocation can use `$ly-admin-dev`. Tools that can read repository files can use the prompt below directly.

> Read `.agents/skills/ly-admin-dev/SKILL.md` first, then follow the reference files it links as needed. Add an "is built-in" filter to system configs, reusing the existing pagination and permissions; verify filtering, reset, and mobile layout, and report which checks actually ran.

You can also run `node .agents/skills/ly-admin-dev/scripts/locate.mjs config` from the root to locate the relevant controller, menu permission, and frontend call sites. Replace `config` with `--list` to see available module names. The locator reads local source only — no dependency install or database connection required.

For frontend work, run `node .agents/skills/ly-admin-dev/scripts/locate.mjs --components` to list component names, then `node .agents/skills/ly-admin-dev/scripts/locate.mjs --component ProTable` to find the implementation, examples, consuming pages, and related tests.

## Contributing

Issues and Pull Requests are welcome.

1. **Environment**: bring the project up via [Quick start](#quick-start); run `pnpm install` at the repo root to install husky hooks.
2. **Branching**: branch off `main` (`feature/*` / `fix/*` / `hotfix/*`).
3. **Coding**: follow the [Frontend conventions (Chinese)](./knowledge/前端开发规范/00-导读.md), [Backend conventions (Chinese)](./knowledge/后端开发规范/00-导读.md), and [Git commit conventions (Chinese)](./knowledge/Git提交规范/00-导读.md); commit messages follow Conventional Commits (`pnpm run commit` generates them interactively).
4. **Pre-commit self-check** (all must pass):

   ```bash
   pnpm run format:check      # Prettier
   pnpm run lint              # ESLint (--max-warnings 0)
   pnpm run stylelint         # Stylelint
   pnpm run guard:deps        # Dependency baseline
   pnpm run guard:perf        # Frontend performance anti-patterns (automatic pre-push)
   pnpm run guard:locale      # Locale key / placeholder parity
   (cd ly-admin-api && pnpm run typecheck && pnpm run lint && pnpm run test && pnpm run test:e2e)
   (cd ly-admin-web && pnpm run type-check)
   ```

5. **PR**: explain the background and changes, link related issues, and ensure all checks above pass.
6. **Push**: this repository has **two remotes** (`origin` = Gitee, primary: `https://gitee.com/lanyun417/ly-admin.git`; `github` = GitHub mirror: `https://github.com/LanYun417/LanYun-Admin.git`). Use `git pushall` to push both at once; fetch / pull only from `origin`. See [Git conventions / 02 Branching & release (Chinese)](./knowledge/Git提交规范/02-分支与发布.md).

> New backend modules should follow NestJS layering (module → controller → service → dto) with all data access via `PrismaService`.
> For schema changes, edit the domain file under `prisma/schema/` (see "File layout" in `base.prisma`), apply migrations with `pnpm run migrate:deploy` (use `pnpm run migrate:dev` to generate and commit migration SQL for new features), then run `pnpm run prisma:comments` to sync `///` comments into database COMMENTs.

## FAQ

**Q1: Ports 3100 / 5173 already in use?**
Backend port 3100 is fixed and must match in three places: `PORT` in `ly-admin-api/.env`, `proxy.target` in `vite.config.ts`, and `API_PORT` in `scripts/dev.mjs` — change all three together.
Frontend port 5173 is **not locked** (`strictPort: false`): if busy it automatically moves to 5174 / 5175… and startup succeeds; use the `Local` line under `[web]`. To pin it, change `VITE_PORT` in `ly-admin-web/.env.development`.

> Backend port is fixed at **3100**, matching `proxy.target` in `vite.config.ts` and `API_PORT` in `scripts/dev.mjs`.

**Q2: JWT errors immediately on startup?**
`JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are **required and must differ**. Generate random values as in [Step 3](#3-configure-environment-variables) and put them in `ly-admin-api/.env`.

**Q3: Cannot connect to the database (`ECONNREFUSED` / `Access denied` / `Unknown database`)?**
Verify MySQL is running and database `ly_admin` exists; check `DB_*` (or `DATABASE_URL`) in `ly-admin-api/.env`. Create the database with the SQL in [Step 1](#1-prepare-the-database).

**Q4: Missing table / `Table 'ly_admin.xxx' doesn't exist`?**
Prisma 7 does not create tables at startup. On a new database run `cd ly-admin-api && pnpm run migrate:deploy` (then `pnpm run prisma:comments` to restore comments); on a legacy `db push` database, verify the migration baseline as described in [Multi-tenancy upgrade & isolation](./deploy/README.md#多租户升级与隔离).

**Q5: Login works, but logout blacklist and login rate limiting don't take effect?**
Both depend on Redis. Production also requires Redis to register and verify sessions by default. Start Redis and configure `REDIS_*`; without Redis in development these enhancements degrade gracefully.

**Q6: Tailwind utilities have no effect?**
Tailwind is configured CSS-first in v4 and **intentionally omits preflight** (to avoid breaking Element Plus), so there is no global reset by design. If utilities fail wholesale, check that `ly-admin-web/src/styles/index.css` contains `@import url('tailwindcss/utilities.css')` and is imported at the end of `main.ts`. After editing `@theme` tokens, restart the dev server once to refresh the output.

**Q7: Husky hooks don't run on commit?**
Run `pnpm install` from the **repo root** (triggers `prepare` → `husky`) and confirm `pre-commit` and `commit-msg` exist under `.husky/`. Installing only inside `ly-admin-web/` or `ly-admin-api/` does not set up the hooks.

**Q8: Login succeeds but the menu is empty?**
Menus are delivered by the backend according to the user's roles. If `super_admin` still has an empty menu, seed data was not written — run `cd ly-admin-api && pnpm run seed` (idempotent). For regular roles, assign menus under **Role Management → Menu Permissions**.

**Q9: Uploaded files return 404?**
Confirm `ly-admin-api/uploads/` exists and is writable; ensure the backend is running and the frontend proxy forwards `/static`. For separate deployment, also add the frontend origin to `UPLOAD_ALLOWED_REFERERS`.

**Q10: Repeated 401 responses redirecting back to login?**
Expired accessTokens are refreshed automatically by the frontend (`ly-admin-web/src/api/request.ts`); if the refreshToken is also invalid, the user is logged out. Check `JWT_*` configuration consistency and server clock accuracy.

## License

Released under the [MIT License](./LICENSE).
