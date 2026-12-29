# LYAdmin 部署说明（Docker Compose）

## 1. 前置要求

- Docker 24+ 与 Docker Compose v2（`docker compose` 子命令）
- 2GB 以上可用内存（MySQL 8 + Node 各占一份）；Windows / Docker Desktop 建议给到 4GB+
- **国内网络注意**：Docker Hub（`registry-1.docker.io` / `auth.docker.io`）经常连不通，
  拉取 `node:24-*` 等基础镜像会超时。两条路选一条：
  1. Docker Desktop → Settings → Docker Engine，加 `"registry-mirrors": ["https://docker.m.daocloud.io"]` 后重启；
  2. 或先手动拉取再打标签（build 时命中本地镜像，不再走远端）：
     ```bash
     docker pull docker.m.daocloud.io/library/node:24-bookworm-slim
     docker pull docker.m.daocloud.io/library/node:24-alpine
     docker tag docker.m.daocloud.io/library/node:24-bookworm-slim node:24-bookworm-slim
     docker tag docker.m.daocloud.io/library/node:24-alpine      node:24-alpine
     ```
     （`mysql:8.4` / `redis:7-alpine` 一般能直接拉；本仓库需要的三个基础镜像见 `deploy/Dockerfile`。）

## 2. 首次部署

```bash
# 1) 准备环境变量（模板见下方第 4 节；该文件已被 .gitignore 忽略，不会进仓库）
cp deploy/.env.example deploy/.env
vi deploy/.env          # 必改：DB_PASSWORD / JWT_ACCESS_SECRET / JWT_REFRESH_SECRET；建议设 SEED_ADMIN_PASSWORD

# 2) 构建并启动（含一次性迁移服务）
docker compose -f deploy/docker-compose.yml up -d --build

# 3) 验证（注意本机 shell 可能走代理，curl 需加 --noproxy）
curl --noproxy '*' http://localhost:3000/api/health/live
curl --noproxy '*' http://localhost:3000/api/health/ready
# 期望：live → status ok；ready → status ready 且 checks.db.status = up
```

> 一键生成 `.env`（随机 JWT 密钥 + 本地口令），适合本机试跑：
>
> ```bash
> node -e "
> const fs=require('fs'),crypto=require('crypto');
> const gen=()=>crypto.randomBytes(32).toString('hex');
> let s=fs.readFileSync('deploy/.env.example','utf8');
> s=s.replace(/^DB_PASSWORD=.*/m,'DB_PASSWORD=local-mysql-root')
>  .replace(/^JWT_ACCESS_SECRET=.*/m,'JWT_ACCESS_SECRET='+gen())
>  .replace(/^JWT_REFRESH_SECRET=.*/m,'JWT_REFRESH_SECRET='+gen())
>  .replace(/^SEED_ADMIN_PASSWORD=.*/m,'SEED_ADMIN_PASSWORD=Admin@2026');
> fs.writeFileSync('deploy/.env',s);
> "
> ```
>
> 然后 `admin` / `Admin@2026` 登录。**仅限本机试跑**，生产必须用强口令。

启动顺序由 compose 的依赖条件保证：`mysql`/`redis` 健康 → `migrate` 执行
`prisma migrate deploy` **并补齐表/字段注释**后成功退出 → `api` 启动
（启动时自动跑幂等种子，建出超管与菜单）。

> **初始口令治理（硬规则）**：生产环境首次启动未配置 `SEED_ADMIN_PASSWORD` 时，
> 种子会**拒绝启动**——默认弱口令（`123456`）不允许进入生产库。用配置口令创建的账号
> 不受影响；开发环境用默认口令创建的 `admin` 会被标记「登录后强制改密」，
> 登录后前端自动收敛到个人中心，改密成功需重新登录。管理员「重置密码」同样会标记
> 强制改密（临时口令不长期共用）。

## 3. Nginx / 反代与缓存（必读，2026-11-24 线上事故复盘）

SPA 项目开反代缓存会出页面 404，本仓库已把安全配置模板固化到
[`deploy/nginx/ly-admin-site.conf`](./nginx/ly-admin-site.conf)，要点：

1. **API 与页面一律 `proxy_cache off`**：宝塔全局 `proxy.conf` 默认给所有反代站点开
   `proxy_cache cache_one`，HTML 与 Brotli/Gzip 压缩变体按 URL 缓存约 1 小时，
   快速刷新时浏览器可能拿到另一压缩算法的响应体 → 页面 404；
2. **如果面板装了「站点加速 / 页面缓存」类插件**（宝塔 site_speed 等 Lua 缓存），
   确认对该站点**关闭**——它比 proxy_cache 更隐蔽（`proxy_cache off` 都拦不住它）；
3. **SSE 单独 location**：`proxy_buffering off` + 长 `proxy_read_timeout`，
   否则实时推送变成「连上了但收不到帧」；
4. **真实 IP**：`set_real_ip_from` + 后端 `.env` 的 `TRUST_PROXY` 配套设置，
   否则限流、审计日志、IP 黑白名单拿到的全是 127.0.0.1。

> 为什么迁移后还要补注释：Prisma 生成的 `migration.sql` **不含 `COMMENT` 语句**
> （列注释是本项目用 `scripts/prisma-comments.ts` 单独维护的，见 `prisma/schema/*.prisma` 里的
> `///` 注释）。若只跑 `migrate deploy`，线上库一条注释都没有，
> `pnpm run prisma:comments:check` 也会报差异——所以 compose 的 `migrate` 服务把两件事串在一起做。

浏览器访问 `http://<host>:3000`（api 容器同时托管前端产物并做 history 回退）。

## 3. 常用运维命令

```bash
# 查看迁移状态 / 手动补迁移（手动执行时记得把注释一起补上，与 compose 内的默认流程保持一致）
docker compose -f deploy/docker-compose.yml run --rm migrate pnpm exec prisma migrate status
docker compose -f deploy/docker-compose.yml run --rm migrate sh -c   'pnpm --filter ly-admin-api exec prisma migrate deploy && pnpm --filter ly-admin-api run prisma:comments'

# 部署后自检：注释与 schema 是否一致（无输出即一致，有差异时退出码非 0）
docker compose -f deploy/docker-compose.yml run --rm migrate pnpm run prisma:comments:check

# 重新构建并滚动重启（只重建 api，不动数据库）
docker compose -f deploy/docker-compose.yml up -d --build api

# 日志（容器内同时写文件到 logs 卷，便于归档）
docker compose -f deploy/docker-compose.yml logs -f --tail=200 api

# 备份数据库（卷内数据用 mysqldump）
docker compose -f deploy/docker-compose.yml exec mysql \
  sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --databases "$MYSQL_DATABASE"' > backup.sql

# 升级前端（改了 web 源码后必须重建镜像：产物是构建期烘焙进镜像的）
docker compose -f deploy/docker-compose.yml up -d --build
```

## 4. 必需 / 关键环境变量（写入 `deploy/.env`）

| 变量                                                | 必需 | 说明                                                                           |
| --------------------------------------------------- | ---- | ------------------------------------------------------------------------------ |
| `DB_PASSWORD`                                       | ✅   | MySQL root 口令；compose 里用 `${DB_PASSWORD:?}` 强制，缺失直接报错退出        |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`          | ✅   | 两个密钥无默认值，缺失后端拒绝启动（刻意如此）；用 `openssl rand -hex 32` 生成 |
| `SEED_ADMIN_PASSWORD`                               | 建议 | 超管初始口令。**不设置时用开发默认弱口令，并在 production 打 warn**            |
| `DB_NAME`                                           | 否   | 默认 `ly_admin`                                                                |
| `DB_CONNECTION_LIMIT`                               | 否   | 单进程连接池上限，默认 10                                                      |
| `API_MAX_CONCURRENT` / `API_QUEUE_LIMIT`            | 否   | 普通接口在途与等候上限，留空自动计算                                           |
| `API_QUEUE_TIMEOUT_MS` / `API_TRANSFER_CONCURRENCY` | 否   | 排队超时默认 2000 毫秒，文件传输并发留空自动计算                               |
| `HOST_PORT`                                         | 否   | 宿主机映射端口，默认 `3000`                                                    |
| `CORS_ORIGIN`                                       | 否   | 同源部署留空，其他同站来源需逐个列出完整来源地址                               |
| `APP_VERSION` / `GIT_COMMIT`                        | 否   | 会出现在 `/api/health/live` 里，便于确认线上跑的是哪个提交                     |
| `UPLOAD_MAX_SIZE`                                   | 否   | 默认 10MB；改了要同步 nginx 的 `client_max_body_size`                          |
| `UPLOAD_USER_QUOTA_MB`                              | 否   | 单用户累计上传配额（MB），默认 512，`0` = 不限；防止单个账号塞满磁盘           |
| `CAPTCHA_ENABLED`                                   | 否   | 默认开启登录图形验证码                                                         |
| `SECURITY_HSTS` / `CSP_POLICY`                      | 否   | 生产默认启用 HSTS，CSP 默认仅允许同源脚本                                      |

其余可调项见 `knowledge/后端开发规范/03-环境与配置.md`。

## 5. 数据与备份

| 卷           | 内容                       | 备份方式                                                |
| ------------ | -------------------------- | ------------------------------------------------------- |
| `mysql-data` | 业务数据                   | `mysqldump`（见上）                                     |
| `uploads`    | 上传文件（按扩展名分目录） | 归档卷目录或用 `docker cp` 拉出                         |
| `logs`       | 应用日志与归档 `tar.gz`    | 总容量由 `LOG_TOTAL_MAX_SIZE_MB` 控制，超限删除最旧文件 |
| `cache`      | 图片缩略图缓存             | **无需备份**（可再生）                                  |
| `redis-data` | 黑名单 / 限流计数 / 验证码 | 无需备份（AOF 只为平滑重启）                            |

升级前请导出需要长期保留的历史日志。默认每个原始文件 100 MiB，分片和归档共用 2 GiB，压缩时需要额外临时空间。
单个日志目录应只交给一个 API 进程写入，多副本部署时请分开挂载。Docker 标准输出由宿主机的日志驱动另行管理。

在「系统管理 → 参数管理」按键名搜索 `sys.log.`，可分别调整 HTTP 访问、操作、登录和任务执行日志的保留条数，默认每表 5 万条。
启动时用 `LOG_*_MAX_ROWS` 补齐缺失的内置参数，重新创建容器不会覆盖已有值。保存后无需重启，后台按 10 秒窗口合并检查，
按时间和主键优先保留最新记录。每日任务还会按 `LOG_*_RETENTION_DAYS` 删除过期记录。

### 低配服务器与并发保护

下表按单个进程给出自动值。数据库还要为迁移、维护和其他实例保留连接。先在隔离环境按真实读写比例复测，观察接口 P95、队列拒绝数、连接等待、内存与磁盘延迟，再调整配置并重启 API。

| DB_CONNECTION_LIMIT | 普通接口并发 | 普通队列 | 文件传输并发 | 文件传输队列 |
| ------------------- | ------------ | -------- | ------------ | ------------ |
| 1                   | 12           | 48       | 1            | 4            |
| 3                   | 24           | 96       | 2            | 8            |
| 10                  | 64           | 256      | 4            | 16           |

- `API_MAX_CONCURRENT` 可设 1～1024，自动值取数据库连接数乘 8 并限制在 12～64。`API_QUEUE_LIMIT` 可设 0～4096，默认并发乘 4，设为 0 时没有等候位置。`API_QUEUE_TIMEOUT_MS` 可设 1～30000，默认 2000。
- `API_TRANSFER_CONCURRENCY` 可设 1～64，自动值取数据库连接数的一半向上取整，至多 4。multipart 上传、分片合并、同步导出和下载单独排队，等待上限取传输并发乘 4 和普通队列上限中的较小值。慢速网络下如大量用户同时上传，应同时观察代理超时与磁盘负载。
- 超出容量时服务会在开始业务处理前返回 503、`Retry-After: 1` 与繁忙提示。过载拒绝发生在访问日志入队之前，建议在反代按状态码统计。遇到 503 同时核对 `/api/health/ready`、Redis 和数据库。避免对有副作用的请求盲目重试，429 仍按频率限制处理。
- 文件上传、合并和下载的浏览器超时为单次请求 240 秒。默认每片 5 MiB，在 1 Mbps 网络下纯传输约需 42 秒。`deploy/nginx.conf` 示例限制整次请求体为 11 MiB，多文件直传需按总大小调整，给 multipart 留出余量，并检查读写超时及暂存盘空间。`UPLOAD_CHUNK_MAX_TOTAL_SIZE` 超过 `sys_file.size` 有符号 INT 上限时按 2,147,483,647 字节执行，累计用户配额另计。
- **升级时请先完成在途分片上传。** 新版按企业和上传账号隔离暂存目录，旧版未合并文件需重新选择上传。已保存的文件不受影响。旧目录由分片清理任务按 `UPLOAD_CHUNK_TTL_HOURS` 回收，须开启清理并设置正数。
- 监控推送按连接订阅，浏览器切到后台会暂停刷新。多实例时开启粘性会话，让 `/api/sse/stream` 与 `/api/sse/topics` 到达同一进程。分片写入、合并和取消也依赖进程内互斥，须为同一批分片保持路由一致并规划共享存储。
- 同源托管自动使用可用的 `.br`、`.gz`。`deploy/nginx.conf` 直出前端的示例使用 `gzip_static`，自编译 Nginx 需确认含 `ngx_http_gzip_static_module`。无该模块时可去掉此指令并保留常规 gzip。禁止共享缓存用户接口、企业文件或带认证信息的响应。
- 性能测试使用[专用临时库和测试目录](../.agents/skills/ly-admin-dev/references/performance.md)，勿在业务库运行。

### 多租户性能与数据刷新

- 首页统计按企业、配置版本和日期在每个 API 实例内缓存 10 秒。不同日期范围分别缓存，同时请求相同统计时共用一次查询。HTTP 日志总数沿用 30 秒缓存，当前实例清空或删除 HTTP 日志后只刷新对应企业的计数。日志列表内容直接查询数据库。
- 日志分页跳过 1000 条及以上记录时，在同一数据库快照内先取当前页主键再取内容。企业状态、到期时间、配置版本与管理员二次验证策略每次请求仍会复核。
- 后台维护每批取 100 家企业。日志清理在数据库连接池上限小于 6 时串行执行，否则最多并行两项。单次最多删除 1000 条，企业之间单独应用保留上限。
- 评估上线容量时要分别记录首次加载和缓存命中时的耗时，并在与生产相同的 Redis、网络和数据库配置下验证。前端按需加载工作台及表格、日期控件等资源，部署时需同步发布所有构建产物。

### 升级前检查 API Key 归属

迁移 `20261225000300_api_key_owner_fk` 会补齐 API Key 与用户之间的外键。已有 `sys_api_key` 表的旧库可在迁移前检查是否有失去所属用户的记录。

```sql
SELECT k.id, k.user_id
FROM sys_api_key AS k
LEFT JOIN sys_user AS u ON u.id = k.user_id
WHERE u.id IS NULL;
```

若有结果，请先备份并逐条核实这些记录的归属和处置方式。迁移不会自动删除或转移密钥，存在无主记录时会停止。升级后，删除用户前需先处理其名下的 API Key。

### 多租户升级与隔离

1. 先完整备份数据库和上传卷，核对备份可恢复。在维护窗口内暂停旧 API 实例和后台写入。迁移 `20261225000100_tenants` 会为已有记录加上默认值为 0 的企业 ID，并重建账号、角色、参数和字典的唯一约束及关联外键。大表改索引可能锁表。
2. 在 `ly-admin-api` 执行 `pnpm run migrate:status`。新库或已有完整迁移历史的库运行 `pnpm run migrate:deploy`，再执行 `pnpm run prisma:generate`。若旧库只使用过 `db push`，先用备份副本核对历史表结构，按实际已存在的迁移建立基线。不要直接重置生产库或接受丢弃数据的提示。
3. 同步部署前后端并重启所有实例，启动时会补齐「租户管理」菜单。先验证原账号、角色和历史数据，再由平台内置管理员决定是否开启。企业登录以编码区分，SSO、LDAP、应用密钥、代码生成、异步导入中心和运维功能保留在平台。企业可直接以名单或 CSV 导入员工。
4. 通过同源 HTTPS 提供页面、API 和文件。保留 `/static/` 到 API 的反向代理，转发 Cookie 和外部协议。禁止直接公开上传卷或在 CDN 共享缓存企业文件。企业原图和缩略图位于 `/static/companies/<企业ID>/`，请求会验证登录状态和所属企业。原平台的公开静态文件仍按原规则提供，不应存放私密文件。
5. 数据库日志按空间分别计数，文件日志与磁盘仍由整个实例共享。生产环境请启用 Redis、限制跨域来源并监控总磁盘容量。停用企业和关闭多租户不会删除企业数据，也不会停止按保留策略清理旧日志。多实例的已有推送连接最迟在下次 30 秒复核时断开。

已产生企业数据后，不能直接切回忽略企业 ID 的旧版 API。需要退回单企业使用时关闭开关即可。若必须回滚程序，先停写并协调恢复与旧版匹配的数据库及上传文件备份。

新增业务模型时显式定义 `tenantId`、企业内唯一键和复合关联，在 `tenant-context.ts` 审查开放的接口与菜单。Prisma 扩展约束顶层模型操作。手写 SQL 必须显式带企业条件，关联查询依赖复合外键，后台任务使用 `withinTenant` 恢复范围。

### 管理员二次验证与日志隐私

- 迁移 `20261225000200_admin_mfa` 添加默认关闭的管理员策略开关。首次使用前，向全部 API 实例注入相同的 `SECRETS_ENCRYPTION_KEY`（独立生成的 32 字节随机值，编码成 64 个十六进制字符），然后重启。该密钥也用于 SSO、LDAP、告警渠道及 Webhook。已有密钥务必沿用，按环境单独托管并安全备份，不要提交到仓库。
- 平台内置管理员先在个人中心确认绑定、单独保存恢复码，并使用动态码重新登录。「租户管理 → 强制管理员二次验证」独立于企业登录开关。使用管理员 API Key 的集成请先迁移到权限最小的普通服务账号。开启后，平台超级管理员和企业管理员需要完成二次验证，管理员名下的 API Key 暂停使用。仅通过单点登录的管理员需要再通过本系统二次验证登录。关闭策略不会自动解除个人绑定。
- 强制验证开启时，尚未验证的管理员只能进行登录初始化、修改初始密码和绑定等必要操作。绑定后需保存恢复码并重新登录。已绑定者可使用一次性恢复码。启用前应确保管理员保有验证器及离线恢复码。
- 应用新记录的访问与操作日志只在 URL 字段保存路径。登录、二次验证及名单导入等请求省略参数和请求响应正文，仍保留时间、结果和操作摘要。升级不会改写历史记录。反向代理和外部日志采集器需分别配置，避免记录查询串或认证信息。

## 5.5 非 Docker 部署（pm2 直跑）注意事项

若不走 compose、而是把产物直接放到宿主机用 pm2 跑（如 `pm2 start dist/main.js`），
**除 `dist/` 与 `web/` 之外，依赖必须单独同步**——容器镜像有 `pnpm install` 兜底，
直跑部署没有，这是最容易踩的坑（症状：进程 online 但端口拒连，error.log 里是
`ERR_MODULE_NOT_FOUND: Cannot find package 'xxx'`）。

清单：

1. **依赖**：`cd <部署目录> && pnpm install --frozen-lockfile --filter ly-admin-api...`（或按 `package.json` 增量装新依赖）。
   只推 `dist/` + `web/` 而不同步依赖，新增依赖（如 `ldapjs`、`nodemailer`）必然启动失败。
2. **Prisma 客户端**：`pnpm --filter ly-admin-api exec prisma generate`（业务生成物已随 `dist/generated` 打包，
   但 `@prisma/client` 包的 `.prisma/client` 内部解析仍需生成物存在）。
3. **迁移与注释**：`pnpm --filter ly-admin-api exec prisma migrate deploy && pnpm --filter ly-admin-api run prisma:comments`，与 compose 的 `migrate` 服务同口径。
4. **ip2region 离线库**：同第 7 节，缺失时归属地静默降级。
5. **排查建议**：不要只信 `pm2 status` 的 `online`——它只表示进程没退出。
   以 `curl :<port>/api/health/ready` 为准；且 `~/.pm2/logs/*-error.log` 是**追加**的，
   会混入历史失败条目，判断本次启动问题前先 `: > ` 清空再重启。

## 6. 反向代理与 HTTPS

### 浏览器会话升级

- 同步发布前端和后端，清理代理中旧的 HTML 缓存。旧版网页用户首次打开后需重新登录。访问 Cookie 仅发往 `/api`，刷新 Cookie 仅发往 `/api/auth/refresh`。代理须透传 Cookie、Set-Cookie、X-Ly-Session 和浏览器来源头。
- 生产使用同源 HTTPS，确保站点、API、文件和实时推送位于同一来源。默认 `SECURITY_COOKIE_SECURE=true`，HTTP 非本机站点无法保留登录状态。仅本地调试时可关闭此开关，HTTPS 请求始终使用 Secure。
- 默认 `SECURITY_REQUIRE_SESSION_STORE=true`。上线前确认 Redis 就绪，服务不可用时登录和需要校验会话的请求会返回 503。生产环境请保留此设置。关闭开关会允许在 Redis 不可用时进入降级模式，此时无法保证强制下线及时生效。
- SSE 的 URL 固定为 `/api/sse/stream`。非浏览器调用方使用 Bearer 请求头，不再接受查询串令牌。单独由 Nginx 托管前端时请同步更新 `nginx.conf` 中的脚本策略。

`deploy/nginx.conf` 是可直接套用的示例：nginx 托管前端产物、反代 `/api` 与 `/static`。
两个必须注意的点：

1. `/static/` 要**反代给 api**，不要把 uploads 目录映射成 nginx 静态目录 —— 否则绕过防盗链与缩放；
2. 反代后必须在 api 侧设置 `TRUST_PROXY=1`（compose 已内置），否则限流与审计日志记录的是网关 IP。

## 7. 已知限制

- **ip2region 离线库不进镜像**：`ly-admin-api/data/ip2region_v4.xdb`（约 10MB）未入库，
  compose 以只读方式挂载宿主目录；缺失时归属地解析静默降级为空串（不影响登录与日志写入）。
  需要时先在宿主机执行 `pnpm --dir ly-admin-api run ip2region:update`。
- **镜像不含 `prisma` CLI**：运行时阶段只装 `dependencies`，迁移由 `migrate` 服务
  （`api-builder` 阶段镜像，含 devDependencies）执行，这也是它能用 `pnpm exec prisma` 的原因。
- **前端产物是构建期烘焙的**：改了前端代码必须重新 `--build`，没有「挂载宿主 dist 热更」的用法。
- **本地原生同源部署**：`pnpm --dir ly-admin-web run build`（或 `build:only`）会自动把产物同步到
  `ly-admin-api/web/`（后端 `WEB_DIST_DIR` 默认值），无需手工复制，`dist/` 本身也保留；
  只改了产物想单独重同步时执行 `pnpm --dir ly-admin-web run sync:api`。
- **部署链路由 CI 的 `compose-smoke` job 持续验证**：它会在每次 push 时真的把整套 compose 跑起来
  （构建镜像 → 迁移 → api 就绪 → 登录冒烟 → 前端 index.html 可达），失败即红。
  本地同样可以直接跑：`docker compose -f deploy/docker-compose.yml up -d --build` 后按第 2 节探活。
  这条路径曾经只有"构建镜像"的覆盖，导致 `migrate` 服务里一个"缺 JWT 密钥即抛错"的问题
  在本地从未被发现（见 `ly-admin-api/src/common/config/db-config.ts` 的注释）。
- **`deploy/.env.example` 是唯一模板**：仓库根没有 `.env.example`，
  本地开发用的模板在 `ly-admin-api/.env.example`（后端 `cp .env.example .env`）。
