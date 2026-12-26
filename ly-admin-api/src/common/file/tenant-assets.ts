import type { INestApplication } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import { secureCookies } from '../auth/browser-session.js';
import { authenticateRequest } from '../auth/auth.guard.js';
import { JwtService } from '../auth/jwt.service.js';
import { AuthUserService } from '../auth/auth-user.service.js';
import { SessionService } from '../auth/session.service.js';
import { TokenBlacklistService } from '../auth/token-blacklist.service.js';
import { RedisService } from '../redis/redis.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { config } from '../config/config.js';
import { currentTenant } from '../tenant/tenant-context.js';

/** 图片标签不能传 Authorization。仅向企业资源目录发送会话，避免在分享链接中携带令牌。 */
export function setFileSession(req: Request, token?: string | null): void {
  const options = {
    httpOnly: true,
    sameSite: 'strict' as const,
    secure: secureCookies(req),
    path: '/' + config.upload.route + '/companies',
  };
  if (token && currentTenant()) req.res?.cookie('ly_file_session', token, options);
  else req.res?.clearCookie('ly_file_session', options);
}

export function protectTenantAssets(app: INestApplication) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // 仅允许历史平铺路径、扩展名分组路径和规范的企业路径。原图与缩略图共用此入口。
    if (/^\/(?:[a-zA-Z0-9]+\/)?[\w-][\w.-]*$/.test(req.path)) return next();
    const match = /^\/companies\/([1-9]\d*)\/[a-z0-9]+\/[\w-][\w.-]*$/.exec(req.path);
    res.setHeader('Cache-Control', 'private, no-store');
    if (!match) return res.sendStatus(404);
    const cookie = req.headers.cookie?.match(/(?:^|;\s*)ly_file_session=([^;]+)/)?.[1];
    if (!req.headers.authorization && cookie) req.headers.authorization = 'Bearer ' + cookie;
    if (!req.headers.authorization) return res.sendStatus(401);
    try {
      const { user } = await authenticateRequest(
        req,
        app.get(JwtService),
        app.get(TokenBlacklistService),
        app.get(AuthUserService),
        app.get(SessionService),
        app.get(RedisService),
      );
      const scope = currentTenant();
      if (!scope || String(scope.id) !== match[1]) return res.sendStatus(403);
      const db = app.get(PrismaService);
      const fileUrl = '/' + config.upload.route + req.path;
      const canView =
        scope.features.includes('files') &&
        (user.permissions.includes('file:list') || user.permissions.includes('file:download'));
      // 文件管理权限收回后只保留当前账号体系使用的头像。
      const available =
        scope.features.includes('files') &&
        (canView || user.permissions.includes('file:upload')) &&
        (await db.file.findFirst({
          where: { fileUrl, ...(canView ? {} : { uploaderId: BigInt(user.userId) }) },
          select: { id: true },
        }));
      if (!available && !(await db.user.findFirst({ where: { avatar: fileUrl }, select: { id: true } })))
        return res.sendStatus(403);
    } catch {
      return res.sendStatus(401);
    }
    next();
  };
}
