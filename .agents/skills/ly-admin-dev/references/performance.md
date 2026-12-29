# 性能、低带宽与并发验证

从仓库根目录执行命令。前端路径相对 `ly-admin-web/src/`，后端路径相对 `ly-admin-api/src/`。先确认要改善的是哪个操作，再记录改动前的同一操作。接口快、页面资源少、并发结果正确分别验收。

## 从症状定位

| 现象                     | 先看哪里                                                                                                                                 | 至少核对什么                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 登录白屏、刷新慢         | `main.ts`、`router/guard.ts`、`store/modules/permission.ts`、`ly-admin-web/vite.config.ts`                                               | 生产包的 HTML、modulepreload、路由资源、首次可操作时间、控制台错误 |
| 工作台加载字体或大图表   | `styles/workspace-icons.scss`、`views/home/connection.ts`、`composables/useChart.ts`                                                     | 内置与自定义图标、节流网络、节省流量、手动切换完整图表             |
| 接口峰值延迟、连接池等待 | `app.setup.ts`、`common/http/request-capacity.ts`、`common/config/config.ts`                                                             | 在途数、等待时间、排队超限、SQL 次数、连接池大小、实例数           |
| 多家公司登录后并发读     | `common/auth/auth-user.service.ts`、`common/auth/auth-cache.service.ts`、`common/auth/effective-menu.ts`、`modules/menu/menu.service.ts` | 同账号、不同账号、同名不同公司、角色撤销和缓存失效                 |
| 任务重复或更新互相覆盖   | `common/queue/queue.service.ts`、`modules/files/files.service.ts`                                                                        | 唯一约束、事务边界、条件更新的影响行数、失败后重试和清理           |
| 后台标签页耗流量         | `modules/sse/`、`utils/sse.ts`、`views/monitor/server/index.vue`                                                                         | 连接数、可见性、订阅范围、心跳、断线回退与取消订阅                 |

## 前端测量

```sh
pnpm --dir ly-admin-web exec vitest run test/views/home.spec.ts test/views/home/lite.spec.ts test/utils/sse.spec.ts test/store/modules/user.spec.ts
pnpm --dir ly-admin-web exec vitest run test/utils/chunkedFile.spec.ts test/utils/fileTransfer.spec.ts test/views/files/ChunkUploadDialog.spec.ts
pnpm --dir ly-admin-web run type-check
pnpm --dir ly-admin-web exec vite build
pnpm run guard:perf
node scripts/bundle-budget.mjs --json
```

1. 使用前端 `dist` 配合同源 API 或专用静态测试服务。开发服务器按模块即时编译，不能代替生产包测量。确认大资源有 `.br` 或 `.gz` 副本，检查响应 `Content-Encoding`、`Vary`、缓存头与 `Content-Type`。验证禁用某编码、缺少首选副本、刷新深链接以及 `/api` 不受静态文件遮挡。
2. 区分退出状态的 `/login` 和已有会话的 `/home`。保持浏览器版本、角色、数据、服务端缓存和网络条件相同。每组至少 3 次新建浏览器上下文，另测热缓存。示例条件为下行 1 Mbps、往返延迟 120 ms。分别记录登录按钮可见、首页统计可见、图表渲染、请求数、编码后响应体字节数和错误。若接口使用固定样本，在报告中明确说明。
3. `entryBytes` 统计 HTML 直接引用的 JS/CSS，包含模块预加载。预算来自 `scripts/bundle-budget.json` 的 `entryKb`，缺少相应压缩副本按原文件计。路由增量、字体、图片、接口和网络头需另行测量。检查依赖图中的反向引用与循环，不能只看文件名或单块体积。
4. 验证 `saveData`、低速、无网络信息且无有效样本三种情况。轻量趋势保留逐日值，手动切换、7/30 日快速切换、触摸、键盘、主题色与深色模式均应可用。自定义图标仍支持完整字体回退。手机检查 320px 与 390px，首屏立刻打开弹窗时遮罩仍覆盖视口。
5. `e2e/desktop.spec.ts` 和 `e2e/mobile.spec.ts` 使用不同浏览器项目，执行方式见[验证与交付](verification.md)。生产包需单独验证，尤其是首次加载的异步组件。

6. 会话初始化只为 `GET /auth/profile` 和 `GET /auth/menus` 做一次短暂故障重试。模拟断网和 `503` 携带 `Retry-After`（0～2 秒），确认重试失败后保留会话、可返回原目标页。换号后不能重放旧请求或覆盖新菜单。
7. 文件传输超时为每次请求 240 秒。用上下行各 1 Mbps 上传超过 5 MiB 的合法文件，核对各片确认序号、暂停与续传、取消、切换账号及合并次数。再检查 `206` 的 `Content-Range`、拼接后逐字节一致、忽略 Range 的 `200` 仅下载一次。通用请求超时保持不变，避免所有请求一起变慢。

## 低配部署与过载

- `DB_CONNECTION_LIMIT` 是单个 API 进程的连接池上限。按实例数计算总连接预算，给管理、迁移与后台任务留余量。可用 3 个连接作为起始试验，再验证 1 个连接时是否仍能完成业务。勿在持有交互事务时借用事务外的 Prisma 客户端查询同一库。
- `API_MAX_CONCURRENT` 缺省取连接数乘 8，限制在 12 到 64。`API_QUEUE_LIMIT` 默认其 4 倍，设 0 表示不排队。`API_QUEUE_TIMEOUT_MS` 默认 2000，约束的是入场等待时间。上传、分片合并、同步导出和下载走独立的 `API_TRANSFER_CONCURRENCY`，等待数最多为其 4 倍且受普通队列上限约束。当前生效规则以 `createRequestCapacity` 为准。
- 过载时在正文解析前返回 HTTP 503 和 `Retry-After`。先看重试提示、错误消息和依赖就绪状态，区分排队拒绝、会话存储不可用和数据库故障。429 走原有频率限制。保留生产限流、会话和租户策略。对可重试读取设置退避与上限，写操作先核实幂等性。
- 请求排队后要恢复原请求的异步上下文。断开、超时和结束只能释放一次。长连接在鉴权完成后释放普通名额。推送连接表和分片互斥状态都在当前进程，多实例部署需规划连接路由与文件存储。
- 观察 P95、错误数、CPU、进程内存、数据库等待和磁盘延迟。每次只改一组参数，重启对应进程复测。等待加长但吞吐没有增加时，优先找占用连接的慢查询与大事务。

## 并发正确性

```sh
pnpm --dir ly-admin-api exec vitest run test/request-capacity.spec.ts test/query-performance.spec.ts test/cache.spec.ts test/effective-menu.spec.ts test/queue.spec.ts test/sse.spec.ts
```

- 相同鉴权请求只共享在途查询，企业和策略版本必须参与分组。权限批量查询后按账号分别合并角色菜单与用户授权、撤销。每个请求仍校验令牌和企业状态。权限变更后检查旧请求晚返回、用户缓存和菜单树。
- 队列业务键按任务类型、操作者和业务范围设计。未传键的任务彼此独立。并发抢占、重放、完成都要检查更新条件和结果。进程可能在产生外部副作用后、记录完成前退出，处理器仍要自行保证幂等。
- 直传和分片共用元数据入库流程。校验与流式哈希在事务外，去重、额度核算与写入在同一空间的短事务内。分片按企业、上传者和文件标识隔离。检查批内重复、并发秒传、最后一份配额、缺片、大小不符和取消。变更文件处理要运行 `test/files-chunk.e2e-spec.ts`。
- 监控指标依赖 `monitor:server:list` 与当前 `streamId`。测试一个账号两个标签、切换页面、断网、慢写入和收回权限。订阅关闭后停止指标推送，通知、在线人数与心跳各自验证。

## 可选的真实数据库并发回归

`ly-admin-api/test/performance.e2e-spec.ts` 会执行种子、打开多租户、创建公司与用户、改密、写入日志和队列。只使用本次专门创建的本地临时实例和空库，测试结束后由创建者清理。勿复用个人开发库或生产连接。不要提交本地密码、密钥、会话、浏览器状态或数据文件。

1. 主机必须为 `localhost`，库名匹配 `^ly_admin_tenant_test_lyperf[a-z0-9]+$`。核对 `DB_HOST`、`DB_PORT`、`DB_NAME`、`DB_USER` 和 `DATABASE_URL` 指向同一测试实例。配置独立的 JWT 与二次验证密钥、测试种子密码、上传、缓存、归档与日志目录。确保后台任务不会触达真实渠道。
2. 通过当前终端设置 `NODE_ENV=test`、`PERF_E2E=1`、`CAPTCHA_ENABLED=false`、`DB_LOGGING=true`、`DB_CONNECTION_LIMIT=3`。首轮使用空的 `REDIS_HOST` 和 `SECURITY_REQUIRE_SESSION_STORE=false`。这两项仅适用于隔离的无 Redis 测试。需要验证会话存储时再显式设置 `PERF_E2E_REDIS=1`、`REDIS_HOST=127.0.0.1`、独立的非 6379 端口、正数 `REDIS_DB`、对应口令和 `SECURITY_REQUIRE_SESSION_STORE=true`。
3. 在确认临时库目标后执行以下命令。`vitest.config.e2e.ts` 会关闭测试进程的频率与登录失败限制。普通接口契约回归另备独立库与 Redis，表注释检查依赖 `prisma:comments`。

```sh
pnpm --dir ly-admin-api exec prisma migrate deploy
pnpm --dir ly-admin-api run prisma:comments
pnpm --dir ly-admin-api exec vitest run --config vitest.config.e2e.ts --disableConsoleIntercept test/performance.e2e-spec.ts
```

4. 确认测试实际执行。`mixed` 交替请求两家企业的资料、菜单、统计、趋势、未读数和人员列表。`distinct` 使用 24 个独立账号校验企业、身份和权限。每组 24 并发、每轮 240 次、共 3 轮。记录各轮 SELECT 数、吞吐量、P50/P95/P99 与失败数，用同口径的中位数比较。队列用例另验同键 12 次、无键 6 次和 3 个消费者的实际执行次数。
5. 对照时固定提交、机器、数据量、池大小、Redis 模式和缓存预热步骤。小样本只说明已覆盖场景。生产容量还需按真实负载、资源配额和运行时长验证。
