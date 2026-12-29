import { withinTenant } from './common/tenant/tenant-context.js';
/**
 * 应用装配（`main.ts` 与 e2e 测试共用）。
 *
 * 为什么单独抽出来：这些配置若只写在 `main.ts` 里，e2e 测试用
 * `createNestApplication()` 起的实例**没有**全局校验管道、CORS 与 body 上限，
 * 于是「测的装配」和「跑的装配」不是同一套 —— 校验失败文案、POST 恒 200 这类
 * 契约断言在测试里根本无法验证。抽成共用函数后两边完全一致。
 *
 * 保留在调用方的只有三件事：适配器（测试要显式 new 同一个 `OkExpressAdapter`）、
 * 监听端口、以及静态资源托管（由 `serveStatic` 开关控制——单测不需要，也避免引入
 * 对 uploads / 前端产物目录的文件系统依赖）。
 */
import { existsSync } from 'node:fs';
import { extname, relative, resolve, sep } from 'node:path';
import { constants } from 'node:zlib';
import { Logger, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from './common/config/config.js';
import { HotlinkGuardMiddleware, ImageScaleMiddleware } from './common/file/file-guards.js';
import { protectTenantAssets } from './common/file/tenant-assets.js';
import { createRequestCapacity } from './common/http/request-capacity.js';
import { securityHeaders } from './common/http/security-headers.js';
import { traceIdMiddleware } from './common/log/trace-id.middleware.js';

/** 构建期预压缩副本可覆盖的文本类型（扩展名 → Content-Type）。 */
const PRECOMPRESSED_TYPES: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

/** 带内容哈希的构建产物可长期缓存。 */
const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';

/** 仅构建产物 assets/ 使用内容哈希，根目录文件如 loading-theme.js 可能原地更新。 */
function webCache(root: string, file: string): string {
  return relative(root, file).startsWith(`assets${sep}`) ? IMMUTABLE_CACHE : 'no-cache';
}

/** API 不探测前端文件。压缩副本由 sendFile 异步打开，缺失时才回落到其他编码或原件。 */
function mountWebAssets(app: NestExpressApplication, root: string): void {
  const rootDir = resolve(root);
  const serve = express.static(rootDir, {
    setHeaders: (res, path) => {
      res.setHeader('Cache-Control', webCache(rootDir, path));
    },
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || /^\/api(?:\/|$)/i.test(req.path)) return next();
    const original = () => serve(req, res, next);
    const type = PRECOMPRESSED_TYPES[extname(req.path).toLowerCase()];
    if (!type) return original();
    res.vary('Accept-Encoding');
    const accept = req.headers['accept-encoding'];
    if (!accept) return original();
    let relPath: string;
    try {
      relPath = decodeURIComponent(req.path).replace(/^\/+/, '');
    } catch {
      return next();
    }
    const absolute = resolve(rootDir, relPath);
    if (!absolute.startsWith(`${rootDir}${sep}`)) return next();

    const choices = ['br', 'gzip', 'identity'];
    const send = () => {
      // 浏览器通常按 gzip、deflate、br 排列。同权重时优先较小的 br，带权重时按标准协商。
      const encoding =
        choices.includes('br') && !accept.includes(';') && /(?:^|,)\s*br\s*(?:,|$)/i.test(accept)
          ? 'br'
          : req.acceptsEncodings(...choices);
      if (!encoding || encoding === 'identity') return original();
      const file = `${relPath}.${encoding === 'gzip' ? 'gz' : 'br'}`;
      res.sendFile(
        file,
        {
          root: rootDir,
          dotfiles: 'deny',
          headers: { 'Content-Type': type, 'Content-Encoding': encoding, 'Cache-Control': webCache(rootDir, absolute) },
        },
        (error?: NodeJS.ErrnoException & { statusCode?: number }) => {
          if (!error) return;
          if (res.headersSent || (error.code !== 'ENOENT' && error.statusCode !== 404)) return next(error);
          choices.splice(choices.indexOf(encoding), 1);
          send();
        },
      );
    };
    send();
  });
}

/** 装配选项。 */
export interface AppSetupOptions {
  /** 是否挂载上传资源与前端构建产物（含 history 回退）。仅生产入口需要。 */
  serveStatic?: boolean;
  /** 前端产物目录（默认取 `config.web.distDir`，测试可用临时目录覆盖）。 */
  webDistDir?: string;
}

/**
 * 按生产口径装配应用。
 * @param app NestExpressApplication 实例（已注入自定义适配器）
 * @param options 装配选项
 */
export function configureApp(app: NestExpressApplication, options: AppSetupOptions = {}): void {
  const logger = new Logger('Bootstrap');

  // 反向代理信任跳数：仅在显式配置时信任 X-Forwarded-For（默认不信任，防伪造 IP 绕过限流）
  app.set('trust proxy', config.trustProxy);

  // 隐藏框架标识
  app.disable('x-powered-by');

  // 关闭 etag：避免动态响应产生 304（304 无响应体，axios 只把 2xx 视为成功）
  app.disable('etag');

  // 全局路由前缀：前端 baseURL 为 /api
  app.setGlobalPrefix('api');

  // 跨域：开发期前端走 Vite 代理，此处便于直连调试
  app.enableCors({
    origin:
      config.corsOrigin === '*'
        ? '*'
        : config.corsOrigin
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
    credentials: config.corsOrigin !== '*',
    exposedHeaders: ['Content-Range', 'Retry-After', 'X-Request-Id'],
  });

  // traceId 上下文：必须在所有中间件之前建立，保证后续任何环节（限流、访问日志、
  // 异常过滤器）都能从上下文拿到同一串 id；响应头 `X-Request-Id` 回带给前端
  app.use(traceIdMiddleware);
  app.use((_req: Request, _res: Response, next: NextFunction) => withinTenant(undefined, next));

  // 响应压缩：>1KB 的可压缩响应（JSON / JS / CSS / SVG）按 Accept-Encoding 协商 br / gzip
  // filter 排除 SSE 流：压缩器会攒缓冲再吐，直接破坏实时性（表现为「连上了但收不到帧」）
  app.use(
    compression({
      threshold: 1024,
      level: 3,
      brotli: { params: { [constants.BROTLI_PARAM_QUALITY]: 3 } },
      filter: (req, res) => {
        const contentType = String(res.getHeader('Content-Type') ?? '');
        if (req.headers.range || contentType.includes('text/event-stream')) {
          return false;
        }
        // 初始阶段响应头还没设，按路径排除 SSE 端点（事件流由 handler 自行设置响应头）
        const url = req.originalUrl ?? req.url ?? '';
        return !url.split('?')[0].endsWith('/api/sse/stream') && compression.filter(req, res);
      },
    }),
  );

  // 安全响应头：nosniff / 点击劫持 / Referrer / 权限策略（+ 可选 HSTS、CSP）
  // 放在最前，保证错误响应（401/403/429/503）也带上这些头
  app.use(securityHeaders());

  // 在解析大请求体、进入鉴权和数据库之前，限制每进程在途与排队数量。
  app.use(createRequestCapacity(config.requestCapacity));

  // 请求体上限 2mb
  app.useBodyParser('json', { limit: '2mb' });
  app.useBodyParser('urlencoded', { limit: '2mb', extended: true });

  // 全局校验管道：class-validator 失败交由 AllExceptionsFilter 统一转 400
  app.useGlobalPipes(
    new ValidationPipe({
      // 剥离未知字段（防越权字段注入，如前端误传 roleCode / systemFlag）
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  if (!options.serveStatic) {
    return;
  }

  // 上传静态资源：防盗链 → 图片缩放 → 静态出图。
  //
  // 为什么不用 `consumer.apply(...).forRoutes('static/...')` 挂 Nest 中间件：
  // 1) 中间件路由会被全局前缀改写成 `/api/static/...`，而静态资源实际挂在 `/static/...`，
  //    永远匹配不上（表现为「无令牌也能直接访问、`?scale=` 不生效」）；
  // 2) `useStaticAssets` 在本函数（app.init 之前）注册，会抢在中间件之前命中文件直接出图。
  // 因此在这里按顺序显式挂到 express 栈上；中间件实例延迟到首个请求时解析（init 之后才能 get）。
  if (existsSync(config.upload.dir)) {
    // 首次请求时才从容器取（app.get 需在 init 之后调用），随后复用同一实例
    const lazy = <T>(factory: () => T): (() => T) => {
      let value: T | undefined;
      return () => (value ??= factory()) as T;
    };
    const hotlink = lazy(() => app.get(HotlinkGuardMiddleware));
    const scale = lazy(() => app.get(ImageScaleMiddleware));

    app.use(
      `/${config.upload.route}`,
      protectTenantAssets(app),
      (req: Request, res: Response, next: NextFunction) => {
        hotlink().use(req, res, next);
      },
      (req: Request, res: Response, next: NextFunction) => {
        void scale().use(req, res, next);
      },
      express.static(config.upload.dir, {
        // 文件名由服务端生成且唯一，内容不会原地变更，可长期缓存
        maxAge: '30d',
        immutable: true,
      }),
    );
    logger.log(`静态资源目录: ${config.upload.dir} → /${config.upload.route}/（企业鉴权 → 防盗链 → 缩放）`);
  } else {
    logger.warn(`上传目录不存在（${config.upload.dir}），/static 将 404；上传时会自动创建`);
  }

  // 前端构建产物（同源部署）：存在时由后端一并托管，含 history 回退
  const webDistDir = options.webDistDir ?? config.web.distDir;
  if (existsSync(webDistDir)) {
    mountWebAssets(app, webDistDir);
    // history 回退：非 /api 的页面导航回退 index.html（刷新子路由不 404）。
    //
    // ⚠️ 该中间件注册在 Nest 控制器路由**之前**（listen/init 时才挂载路由），因此 /api 与静态前缀
    // 必须 `next()` 交还给后续路由，不能自行返回 404——否则同源部署下所有接口都会被这里吞掉。
    app.use((req: Request, res: Response, next: NextFunction) => {
      // 只接管浏览器页面导航：GET/HEAD 且显式接受 HTML；资源 / XHR 请求继续走后续路由
      if ((req.method !== 'GET' && req.method !== 'HEAD') || !req.headers.accept?.includes('text/html')) {
        next();
        return;
      }
      const path = req.path;
      if (path.startsWith('/api') || path.startsWith(`/${config.upload.route}`)) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile('index.html', { root: webDistDir });
    });
    logger.log(`前端产物已托管: ${webDistDir}`);
  }
}
