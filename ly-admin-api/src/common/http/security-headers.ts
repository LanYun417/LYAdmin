/**
 * 安全响应头中间件（零依赖实现）。
 *
 * 为什么不用 helmet：本项目把「零第三方运行时依赖」作为项目身份约束（见
 * `scripts/deps-guard.mjs` 与 `knowledge/前端开发规范/15-依赖守护与版本策略.md`），
 * 而这里需要的只是几个固定响应头，手写 15 行即可，不值得为此新增运行时依赖并更新基线。
 *
 * 下发内容与理由：
 * - `X-Content-Type-Options: nosniff`：禁止浏览器 sniff 类型，避免上传文件被当成脚本执行；
 * - `X-Frame-Options: SAMEORIGIN`：防点击劫持（页面可被同源 iframe 嵌套，够用且不误伤）；
 * - Referrer-Policy 只传来源，保留防盗链判定所需信息，不转发路径和查询串。
 * - `X-Permitted-Cross-Domain-Policies: none`：关闭 Flash/PDF 时代的跨域策略文件读取；
 * - `Permissions-Policy`：明确关闭地理位置 / 麦克风 / 摄像头 / 支付等本项目用不到的浏览器能力；
 * - `X-Robots-Tag`：内部管理后台，禁止搜索引擎索引 / 跟踪 / 缓存快照（与 `robots.txt`、
 *   `index.html` 的 noindex meta 构成三层兜底；即便绕过 robots 直取某 URL，头部仍阻止收录）；
 * - `Strict-Transport-Security`：仅在 `SECURITY_HSTS` / production 时下发
 *   （HTTP 部署下浏览器本就忽略，但避免误导运维）；
 * - Content-Security-Policy 默认只允许同源脚本，保留组件所需的内联样式，可用 CSP_POLICY 覆盖。
 * - `Content-Security-Policy-Report-Only`：**默认不下发**，用 `CSP_REPORT_ONLY` 配置观察策略。
 *   只上报违规、不拦截资源，是正式启用 CSP 前的安全过渡手段。
 *
 * 不下发 `Cross-Origin-Resource-Policy`：它会影响 `/static` 资源的跨站引用，
 * 而静态资源是否可访问已由静态鉴权 + 防盗链决定，不在这里叠加一层易误伤的策略。
 */
import type { NextFunction, Request, Response } from 'express';
import { config } from '../config/config.js';

/** 本项目未使用的浏览器能力，统一显式关闭。 */
const PERMISSIONS_POLICY = 'geolocation=(), microphone=(), camera=(), payment=(), usb=()';

/** HSTS 有效期：180 天（与常见反代模板一致，不写 preload 以免误入预加载列表）。 */
const HSTS_VALUE = 'max-age=15552000; includeSubDomains';

/** 内部管理后台的搜索引擎指令：不索引、不跟踪链接、不留快照、不生成摘要。 */
const ROBOTS_TAG_VALUE = 'noindex, nofollow, noarchive, nosnippet';

/**
 * 生成安全响应头中间件（挂在全局，覆盖 `/api` 与静态资源 / SPA 回退）。
 * @returns Express 中间件
 */
export function securityHeaders(): (req: Request, res: Response, next: NextFunction) => void {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.originalUrl?.startsWith('/api/')) res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Permissions-Policy', PERMISSIONS_POLICY);
    res.setHeader('X-Robots-Tag', ROBOTS_TAG_VALUE);
    if (config.security.hsts) {
      res.setHeader('Strict-Transport-Security', HSTS_VALUE);
    }
    const policy =
      config.security.csp ||
      "base-uri 'none'; object-src 'none'; frame-ancestors 'self'; script-src 'self'; form-action 'self'";
    res.setHeader('Content-Security-Policy', policy);
    if (config.security.cspReportOnly) {
      // 自动追加 report-uri（除非策略里已自带），指向本服务的免登录上报端点。
      // 观察模式只上报不拦截，即使策略写错也不会影响页面渲染。
      const policy = config.security.cspReportOnly;
      const withReportUri = /report-uri\s+/.test(policy)
        ? policy
        : `${policy.replace(/;\s*$/, '')}; report-uri /api/security/csp-report`;
      res.setHeader('Content-Security-Policy-Report-Only', withReportUri);
    }
    next();
  };
}
