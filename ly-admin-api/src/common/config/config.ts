/**
 * 环境配置中心。
 * 统一读取项目根 `.env`，导出强类型配置对象，供全局引用。
 * 模块职责：唯一的环境变量读取入口，禁止在其它模块直接读取 process.env。
 * 安全校验一律 fail-fast：缺失必填项即抛错，服务拒绝启动。
 */
import path from 'node:path';
import { ROOT_DIR, toBoolean, toNumber } from './env-parse.js';
import { dbConfig } from './db-config.js';
import { secretsEncryptionAvailable } from '../crypto/secret-box.js';

/**
 * 项目根目录（定义在 `env-parse.ts`，本文件仅转发导出以保持对外 API 稳定）。
 * `.env` 的加载也发生在 `env-parse.ts` 模块顶层——务必早于任何读取 process.env 的配置模块求值，
 * 否则 `dbConfig` 会在 `.env` 解析前被算成空密码（本地原生启动必现）。
 */
export { ROOT_DIR } from './env-parse.js';

/** 日志根目录（绝对路径）。 */
const LOG_DIR = path.resolve(ROOT_DIR, process.env.LOG_DIR ?? 'logs');

/** 容量配置会触发删除，禁止把空串、0、负数或小数解释成清空。 */
function logLimit(name: string, fallback: number): number {
  const max = 2_147_483_647;
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (Number.isSafeInteger(value) && value > 0 && value <= max) return value;
  throw new Error(`[LogRetention] ${name} 必须是 1 到 ${max} 之间的整数`);
}

function capacityLimit(name: string, fallback: number, max: number, min = 1): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (Number.isSafeInteger(value) && value >= min && value <= max) return value;
  throw new Error(`[RequestCapacity] ${name} 必须是 ${min} 到 ${max} 之间的整数`);
}

const API_CONCURRENT = capacityLimit(
  'API_MAX_CONCURRENT',
  Math.min(64, Math.max(12, Math.floor(dbConfig.connectionLimit) * 8)),
  1024,
);

// sys_file.size 当前使用 MySQL 有符号 INT。先限制请求，避免大文件传完才在入库时报错。
const MAX_STORED_FILE_BYTES = 2_147_483_647;

const LOG_FILE_BYTES = logLimit('LOG_FILE_MAX_SIZE_MB', 100) * 1024 ** 2;
const LOG_TOTAL_BYTES = logLimit('LOG_TOTAL_MAX_SIZE_MB', 2048) * 1024 ** 2;
if (LOG_TOTAL_BYTES < LOG_FILE_BYTES) {
  throw new Error('[LogRetention] LOG_TOTAL_MAX_SIZE_MB 不能小于 LOG_FILE_MAX_SIZE_MB');
}

/**
 * 口令长度边界：先夹下限（6~32），再让上限不小于下限——
 * 若只写 `max(env, 8)`，把 PASSWORD_MIN_LENGTH 配成 32 而上限用默认 20 时，
 * 会出现「min > max」导致任何口令都校验不过。
 */
const PASSWORD_MIN_LENGTH = Math.min(Math.max(toNumber(process.env.PASSWORD_MIN_LENGTH, 8), 6), 32);
const PASSWORD_MAX_LENGTH = Math.min(Math.max(toNumber(process.env.PASSWORD_MAX_LENGTH, 20), PASSWORD_MIN_LENGTH), 64);

/**
 * 解析防盗链 Referer 白名单：接受逗号分隔的 origin（`http://a.com`）或裸 host（`a.com`），
 * 统一归一为小写的 host（含端口）。未配置时返回空数组（仅放行「无 Referer」与「同源」）。
 */
function parseRefererHosts(value: string | undefined): string[] {
  if (!value) {
    return [];
  }
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      try {
        return new URL(item).host.toLowerCase();
      } catch {
        return item.toLowerCase();
      }
    });
}

/** 保留天数合理性上界提示阈值（超过仅告警，不拒绝）。 */
const RETENTION_DAYS_MAX_HINT = 3650;

/**
 * 解析「日志保留天数」：必须为**正整数**。
 *
 * 安全背景（下界保护）：`retention = 0` 会让 `cutoff = now - 0 = now` → 删除**整张日志表**；
 * 一个环境变量的笔误即可造成数据事故。因此对 `≤ 0` / 非整数 / 非数字 / 空串一律**拒绝该值、
 * 回退到默认值**并打印明确告警。同时对上界做合理性提示。
 */
function parseRetentionDays(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed <= 0) {
    console.warn(`[LogRetention] ${name}=${raw} 非法（保留天数须为正整数），已回退默认 ${fallback} 天`);
    return fallback;
  }
  if (parsed > RETENTION_DAYS_MAX_HINT) {
    console.warn(
      `[LogRetention] ${name}=${parsed} 超出常见合理范围（> ${RETENTION_DAYS_MAX_HINT} 天），请确认是否有意为之`,
    );
  }
  return parsed;
}

/** 生成 32 字节随机密钥的命令（用于必填项报错信息与 .env.example 说明）。 */
const SECRET_GEN_HINT = `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`;

/** 两个 JWT 密钥：均为必填，且必须互不相同（否则 refreshToken 可直接当 accessToken 使用）。 */
const JWT_ACCESS_SECRET = requireEnv('JWT_ACCESS_SECRET', `请执行以下命令生成后写入 .env：${SECRET_GEN_HINT}`);
const JWT_REFRESH_SECRET = requireEnv('JWT_REFRESH_SECRET', `请执行以下命令生成后写入 .env：${SECRET_GEN_HINT}`);
if (JWT_ACCESS_SECRET === JWT_REFRESH_SECRET) {
  throw new Error('[Config] JWT_ACCESS_SECRET 与 JWT_REFRESH_SECRET 必须不同，服务拒绝启动。');
}

/**
 * 读取必填的环境变量；缺失或为空时抛出清晰错误并终止启动（fail-fast）。
 *
 * 安全背景：JWT 密钥绝不允许回退默认值——硬编码默认值等于把签名密钥公开给全网，
 * 任何人均可伪造 Token。缺失即抛错，配合 Nest 启动流程直接退出。
 */
function requireEnv(name: string, hint?: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    const lines = [`[Config] 缺少必填环境变量 ${name}，服务拒绝启动。`];
    if (hint) {
      lines.push(`  提示：${hint}`);
    }
    throw new Error(lines.join('\n'));
  }
  return value;
}

/** 全局配置对象。 */
export const config = {
  /** 运行环境 */
  env: process.env.NODE_ENV ?? 'development',
  /** 服务端口（默认 3100，与 ly-admin-api/.env、前端 proxy、dev.mjs 保持一致） */
  port: toNumber(process.env.PORT, 3100),
  /**
   * 反向代理信任跳数。默认 0 = 不信任 `X-Forwarded-For`，仅当服务确实部署在
   * 反向代理之后才设置。默认不启用可避免攻击者伪造来源 IP、绕过频率限制并污染审计日志。
   */
  trustProxy: toNumber(process.env.TRUST_PROXY, 0),
  /** 项目根目录（绝对路径） */
  rootDir: ROOT_DIR,
  /** 数据库配置 */
  /**
   * 数据库连接配置。单独放在 `db-config.ts`，好让只用到数据库的 CLI 脚本
   * （`prisma:comments` 等）不必 import 本文件、从而不被下面的 JWT fail-fast 拦住。
   */
  db: dbConfig,
  requestCapacity: {
    concurrent: API_CONCURRENT,
    queueLimit: capacityLimit('API_QUEUE_LIMIT', API_CONCURRENT * 4, 4096, 0),
    timeoutMs: capacityLimit('API_QUEUE_TIMEOUT_MS', 2000, 30000),
    transfers: capacityLimit(
      'API_TRANSFER_CONCURRENCY',
      Math.max(1, Math.min(4, Math.ceil(dbConfig.connectionLimit / 2))),
      64,
    ),
  },
  /** JWT 配置（密钥必填：缺失、为空或两者相同均抛错拒绝启动） */
  jwt: {
    accessSecret: JWT_ACCESS_SECRET,
    refreshSecret: JWT_REFRESH_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '2h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  },
  /** 登录图形验证码 */
  captcha: {
    enabled: toBoolean(process.env.CAPTCHA_ENABLED, true),
    /** 验证码有效期（ms，默认 5 分钟） */
    ttlMs: toNumber(process.env.CAPTCHA_TTL_MS, 5 * 60 * 1000),
    /** 验证码字符数（默认 4） */
    length: toNumber(process.env.CAPTCHA_LENGTH, 4),
  },
  /** 文件上传配置 */
  upload: {
    /** 上传根目录（绝对路径，磁盘上的真实物理存储路径） */
    dir: path.resolve(ROOT_DIR, process.env.UPLOAD_DIR ?? 'uploads'),
    /** 相对项目根的存储目录名，用于拼接 DB 中记录的 filePath 并解析磁盘文件。 */
    dirName: process.env.UPLOAD_DIR ?? 'uploads',
    /**
     * 对外静态资源路由前缀（URL 上的挂载路径），默认 `static`。
     * 物理存储目录仍为 dirName(uploads)，二者刻意分离——存储路径不变，仅路由改名。
     */
    route: process.env.UPLOAD_ROUTE ?? 'static',
    /**
     * 图片缩放缓存目录（绝对路径），默认 <root>/cache/images。
     * 必须位于静态服务根目录（upload.dir）之外，避免缓存文件被公开访问。
     */
    cacheDir: path.resolve(ROOT_DIR, process.env.UPLOAD_CACHE_DIR ?? 'cache/images'),
    /** 缩略图缓存保留天数（默认 30；0 表示不按时间清理） */
    cacheTtlDays: toNumber(process.env.UPLOAD_CACHE_TTL_DAYS, 30),
    /** 缩略图缓存体积上限（MB，默认 512；超出按最久未访问淘汰；0 表示不限） */
    cacheMaxMb: toNumber(process.env.UPLOAD_CACHE_MAX_MB, 512),
    /** 是否启用缓存清理任务（false 为紧急刹车；删除上传文件时的联动清理不受此开关影响） */
    cacheSweepEnabled: toBoolean(process.env.UPLOAD_CACHE_SWEEP_ENABLED, true),
    /** 缓存清理间隔（小时，默认 6） */
    cacheSweepIntervalHours: toNumber(process.env.UPLOAD_CACHE_SWEEP_INTERVAL_HOURS, 6),
    /** 单文件大小上限（字节） */
    maxSize: Math.min(MAX_STORED_FILE_BYTES, toNumber(process.env.UPLOAD_MAX_SIZE, 10 * 1024 * 1024)),
    /** 单次最多文件数 */
    maxCount: toNumber(process.env.UPLOAD_MAX_COUNT, 10),
    /**
     * 分片上传暂存目录（绝对路径，默认 <root>/cache/chunks）。
     * 必须在 upload.dir 之外：分片是半成品，绝不能被 /static 公开访问。
     */
    chunkDir: path.resolve(ROOT_DIR, process.env.UPLOAD_CHUNK_DIR ?? 'cache/chunks'),
    /** 分片大小（字节，默认 5MB）：前端切片与后端分片体积校验共用同一口径 */
    chunkSize: toNumber(process.env.UPLOAD_CHUNK_SIZE, 5 * 1024 * 1024),
    /** 分片暂存保留小时数（默认 24）：超过视为废弃，由定时任务清理 */
    chunkTtlHours: toNumber(process.env.UPLOAD_CHUNK_TTL_HOURS, 24),
    /** 分片上传上限（字节）。旧配置高于字段上限时仍可启动，按字段上限生效。 */
    chunkMaxTotalSize: Math.min(
      MAX_STORED_FILE_BYTES,
      toNumber(process.env.UPLOAD_CHUNK_MAX_TOTAL_SIZE, MAX_STORED_FILE_BYTES),
    ),
    /** 是否启用分片清理任务（false 为紧急刹车） */
    chunkSweepEnabled: toBoolean(process.env.UPLOAD_CHUNK_SWEEP_ENABLED, true),
    /** 分片清理间隔（小时，默认 6） */
    chunkSweepIntervalHours: toNumber(process.env.UPLOAD_CHUNK_SWEEP_INTERVAL_HOURS, 6),
    /**
     * 单个用户的累计上传配额（MB，默认 512；0 表示不限）。
     * 只统计**实际落盘**的字节：命中秒传（内容已存在）的文件不计入。
     */
    userQuotaMb: Math.max(toNumber(process.env.UPLOAD_USER_QUOTA_MB, 512), 0),
    /** 防盗链 Referer 白名单（host 列表，已归一为小写）。 */
    allowedReferers: parseRefererHosts(process.env.UPLOAD_ALLOWED_REFERERS),
  },
  /** 前端构建产物（同源部署时由后端直接托管） */
  web: {
    /**
     * 前端产物目录（绝对路径）。默认取项目根下的 `web`；
     * 可用 WEB_DIST_DIR 覆盖。目录不存在时后端跳过托管。
     */
    distDir: path.resolve(ROOT_DIR, process.env.WEB_DIST_DIR ?? 'web'),
  },
  /**
   * Redis 配置（登出令牌黑名单 / 登录频率限制 / 验证码的共享存储）。
   * 未配置 REDIS_HOST 时视为「不启用」，相关增强整体降级关闭。
   */
  redis: {
    host: process.env.REDIS_HOST ?? '',
    port: toNumber(process.env.REDIS_PORT, 6379),
    password: process.env.REDIS_PASSWORD ?? '',
    db: toNumber(process.env.REDIS_DB, 0),
  },
  /** 跨域允许来源 */
  corsOrigin: process.env.CORS_ORIGIN?.trim() ?? (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173'),
  /** ip2region 离线 IP 库配置（IP 归属地解析；数据文件缺失时自动降级关闭，不影响启动） */
  ip2region: {
    /** xdb 数据文件路径（绝对路径），默认 <root>/data/ip2region_v4.xdb */
    dbPath: path.resolve(ROOT_DIR, process.env.IP2REGION_DB_PATH ?? 'data/ip2region_v4.xdb'),
  },
  /** 日志目录（绝对路径） */
  logDir: LOG_DIR,
  /** 日志系统配置（按天分文件 + 定时归档） */
  log: {
    dir: LOG_DIR,
    fileMaxBytes: LOG_FILE_BYTES,
    totalMaxBytes: LOG_TOTAL_BYTES,
    httpQueueMaxSize: logLimit('LOG_HTTP_QUEUE_MAX_SIZE', 5000),
    /** 内置参数的初始值。日常调整以参数管理中保存的值为准。 */
    maxRows: {
      httpLog: logLimit('LOG_HTTP_MAX_ROWS', 50_000),
      operationLog: logLimit('LOG_OPERATION_MAX_ROWS', 50_000),
      loginLog: logLimit('LOG_LOGIN_MAX_ROWS', 50_000),
      taskLog: logLimit('LOG_TASK_MAX_ROWS', 50_000),
    },
    /** 归档根目录（绝对路径），默认 <logDir>/archive */
    archiveDir: path.resolve(
      ROOT_DIR,
      process.env.LOG_ARCHIVE_DIR ?? path.join(process.env.LOG_DIR ?? 'logs', 'archive'),
    ),
    /** 每日归档时刻（本地时区） */
    archiveHour: toNumber(process.env.LOG_ARCHIVE_HOUR, 0),
    archiveMinute: toNumber(process.env.LOG_ARCHIVE_MINUTE, 5),
    /** 归档成功后是否保留源 .log（false=删除，默认 false） */
    keepSourceAfterArchive: toBoolean(process.env.LOG_ARCHIVE_KEEP_SOURCE, false),
    /** 慢 SQL 阈值（ms，默认 200） */
    slowSqlMs: toNumber(process.env.LOG_SLOW_SQL_MS, 200),
    /** 可选的 tar 可执行文件路径覆盖（跨平台/自定义环境用） */
    tarBin: process.env.TAR_BIN ?? 'tar',
    /** HTTP 访问日志保留天数，默认 7（磁盘增长主源，取证价值随时间快速衰减） */
    httpLogRetentionDays: parseRetentionDays('LOG_HTTP_RETENTION_DAYS', 7),
    /** 操作日志保留天数，默认 180（审计证据，需长期保留） */
    operationLogRetentionDays: parseRetentionDays('LOG_OPERATION_RETENTION_DAYS', 180),
    /** 登录日志保留天数，默认 180（折中） */
    loginLogRetentionDays: parseRetentionDays('LOG_LOGIN_RETENTION_DAYS', 180),
    /** 保留清理时刻（本地时间，默认 00:10，刻意避开 00:05 归档以避免同一时刻抢 IO） */
    retentionHour: toNumber(process.env.LOG_RETENTION_HOUR, 0),
    retentionMinute: toNumber(process.env.LOG_RETENTION_MINUTE, 10),
    /** 是否启用日志保留清理（false 为「紧急刹车」） */
    retentionEnabled: toBoolean(process.env.LOG_RETENTION_ENABLED, true),
    /** 是否输出 HTTP 日志 count 缓存的命中/未命中调试日志（默认 false） */
    httpCountCacheDebug: toBoolean(process.env.LOG_HTTP_COUNT_CACHE_DEBUG, false),
  },
  /** 安全响应头（零依赖实现，见 common/http/security-headers.ts） */
  security: {
    /** 生产默认拒绝无法登记或无法核对的会话。 */
    requireSessionStore: toBoolean(process.env.SECURITY_REQUIRE_SESSION_STORE, process.env.NODE_ENV === 'production'),
    /** HTTPS 始终启用 Secure。生产默认也要求反向代理后的 Cookie 仅通过 HTTPS 传输。 */
    cookieSecure: toBoolean(process.env.SECURITY_COOKIE_SECURE, process.env.NODE_ENV === 'production'),
    /** 留空启用内置基线，非空时覆盖为部署方的完整策略。 */
    csp: process.env.CSP_POLICY ?? '',
    /**
     * CSP 观察模式（Report-Only）：只上报违规、不拦截任何资源，默认空 = 不下发。
     *
     * 落地路径：先用 Report-Only + report-uri 收集真实违规（见 modules/security），
     * 确认无误报后再把策略填进 CSP_POLICY 正式启用。这样切换 CSP 不会让 SPA 白屏。
     * 值为完整策略字符串（可不带 report-uri，中间件会自动追加本服务的上报端点）。
     */
    cspReportOnly: process.env.CSP_REPORT_ONLY ?? '',
    /**
     * 是否下发 HSTS。仅在部署于 HTTPS 反向代理之后才有意义，
     * 故默认跟随 NODE_ENV=production，可由 SECURITY_HSTS 覆盖。
     */
    hsts: toBoolean(process.env.SECURITY_HSTS, process.env.NODE_ENV === 'production'),
  },
  /** 接口限流（按 IP 固定窗口；Redis 不可用时自动降级放行，不阻断业务） */
  rateLimit: {
    enabled: toBoolean(process.env.RATE_LIMIT_ENABLED, true),
    /** 窗口长度（ms），默认 1 分钟 */
    windowMs: toNumber(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
    /** 单窗口内单 IP 的默认上限（登录/验证码/文档等敏感接口另有收紧值，见中间件） */
    max: toNumber(process.env.RATE_LIMIT_MAX, 300),
  },
  /**
   * 登录失败锁定（按 IP：连续失败 N 次 / 窗口 → 锁定一段时间，返回 429）。
   * 默认 5 次 / 5 分钟 → 锁 15 分钟。
   * 可配置的理由：e2e 与联调场景会在同一分钟内多次登录（含故意失败用例），
   * 硬编码阈值会把后续请求全部 429，表现为「随机假失败」；
   * 测试环境用 LOGIN_LOCK_ENABLED=false 或调高 maxFailures 即可解。
   */
  loginLock: {
    enabled: toBoolean(process.env.LOGIN_LOCK_ENABLED, true),
    /** 窗口内允许的失败次数 */
    maxFailures: toNumber(process.env.LOGIN_LOCK_MAX_FAILURES, 5),
    /** 计数窗口（ms） */
    windowMs: toNumber(process.env.LOGIN_LOCK_WINDOW_MS, 5 * 60_000),
    /** 锁定时长（ms） */
    lockMs: toNumber(process.env.LOGIN_LOCK_MS, 15 * 60_000),
  },
  /** IP 访问控制（黑名单拦截 / 白名单放行，规则来自 sys_ip_rule 表） */
  ipAccess: {
    enabled: toBoolean(process.env.IP_ACCESS_ENABLED, true),
    /**
     * 永不封禁的 IP / CIDR（逗号分隔），防管理员把自己或其他出口 IP 误封在网络之外。
     * 只在「静态豁免」层生效：这些 IP 跳过黑名单判定，但仍受限流约束。
     */
    exemptIps: (process.env.IP_ACCESS_EXEMPT_IPS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
  /**
   * 口令策略（新增用户 / 重置密码 / 自助改密共用，见 common/auth/password-policy.ts）。
   * 只约束**新设置**的口令，不影响存量账号登录。
   */
  password: {
    /** 最小长度：默认 8，夹在 6~32 之间（低于 6 无意义，高于 32 会显著拖慢 bcrypt） */
    minLength: PASSWORD_MIN_LENGTH,
    /** 最大长度：默认 20，夹在最小长度~64 之间（bcrypt 只取前 72 字节，过长无收益） */
    maxLength: PASSWORD_MAX_LENGTH,
    /** 是否要求「字母 + 数字」组合（默认要求；纯数字弱口令是最常见的撞库起点） */
    requireComplexity: toBoolean(process.env.PASSWORD_REQUIRE_COMPLEXITY, true),
  },
  /** CSV 导出（流式写出；超上限先拒后导，避免生成半截文件） */
  export: {
    /** 单次导出行数上限（默认 5 万，0 表示不限制——不建议，超大导出会长时间占用连接） */
    maxRows: toNumber(process.env.EXPORT_MAX_ROWS, 50_000),
    /** 分批取数大小（默认 1000，兼顾查询次数与单批内存） */
    batchSize: Math.min(Math.max(toNumber(process.env.EXPORT_BATCH_SIZE, 1000), 100), 5000),
  },
  /** 异步导出中心（导出任务文件保留与清理） */
  exportCenter: {
    /** 导出文件保留天数（过期后由定时任务清理，记录保留供审计） */
    retentionDays: Math.max(1, toNumber(process.env.EXPORT_RETENTION_DAYS, 3)),
    /** 过期文件清理任务开关 */
    sweepEnabled: toBoolean(process.env.EXPORT_SWEEP_ENABLED, true),
    /** 清理任务间隔（小时，须为 24 的约数，见 cronOf 说明） */
    sweepIntervalHours: Math.max(1, toNumber(process.env.EXPORT_SWEEP_INTERVAL_HOURS, 6)),
  },
  /**
   * 多因素认证（TOTP）。
   * 未配置 `SECRETS_ENCRYPTION_KEY` 时整体禁用——TOTP 种子必须加密落库，
   * 没有信封密钥宁可不用 MFA，也不能明文存种子。
   */
  mfa: {
    enabled: secretsEncryptionAvailable(),
    /** authenticator 应用里展示的发行方名称 */
    issuer: process.env.MFA_ISSUER ?? 'LYAdmin',
    /** MFA 中间态令牌有效期（分钟）：密码校验通过 → 验证动态码之间的短暂窗口 */
    challengeExpiresMinutes: toNumber(process.env.MFA_CHALLENGE_MINUTES, 5),
  },
  /**
   * 企业单点登录（OIDC）。
   * 未配置 `SECRETS_ENCRYPTION_KEY` 时同理禁用（clientSecret 需信封加密）。
   */
  sso: {
    enabled: secretsEncryptionAvailable(),
    /** 一次性换票有效期（秒）：SSO 回调拿到 code 后的临时票据，前端凭票换 JWT */
    ticketTtlSeconds: Math.max(30, toNumber(process.env.SSO_TICKET_TTL_SECONDS, 60)),
    /** OAuth state / nonce 缓存有效期（分钟） */
    stateTtlMinutes: Math.max(1, toNumber(process.env.SSO_STATE_TTL_MINUTES, 5)),
    /** 登录页是否默认展示 SSO 按钮列表 */
    showOnLoginPage: toBoolean(process.env.SSO_SHOW_ON_LOGIN_PAGE, true),
    /** 前端地址（回调 302 目标；票据页面前缀即此 + /sso/callback） */
    frontendUrl: (process.env.SSO_FRONTEND_URL ?? 'http://localhost:5173').replace(/\/+$/, ''),
  },
  /**
   * 告警中心。
   * 渠道的敏感字段（SMTP 口令 / Webhook 签名密钥）走信封加密，与 MFA / SSO 同一把钥匙；
   * 未配置信封密钥时告警功能整体禁用（渠道配置无法安全落库）。
   */
  alert: {
    enabled: secretsEncryptionAvailable(),
    /** 邮件发送默认发件人（渠道可覆盖） */
    mailFrom: process.env.ALERT_MAIL_FROM ?? '',
    /** 单渠道超时（秒）：慢渠道不能拖垮整个告警流程 */
    channelTimeoutSeconds: Math.max(3, toNumber(process.env.ALERT_CHANNEL_TIMEOUT_SECONDS, 10)),
    /** 投递失败重试次数（同步重试；避免依赖额外队列） */
    retryTimes: Math.max(0, Math.min(toNumber(process.env.ALERT_RETRY_TIMES, 1), 3)),
  },
} as const;

export type AppConfig = typeof config;
