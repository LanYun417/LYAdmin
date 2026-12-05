/**
 * CSP 违规上报控制器。
 * 模块职责：接收浏览器在 CSP Report-Only 模式下发来的违规报告，写服务端日志供观察分析。
 *
 * 为什么免登录（@Public）：CSP 报告由浏览器自动发出，不可能携带应用 JWT。
 *
 * 安全约束：
 * - 只记录摘要（指令 / 被拦资源来源 / 文档地址），**不记录 query 与 fragment**——
 *   它们可能带 token；上报体整体截断到 4KB 防日志灌水。
 * - 全局限流中间件已覆盖该路径（按 IP），无需在此重复实现。
 * - 无论内容如何都返回空对象：上报端点不向浏览器泄露任何信息。
 */
import { Body, Controller, Logger, Post } from '@nestjs/common';
import { Public } from '../../common/auth/auth.guard.js';

/** 单条 CSP 违规报告（浏览器标准格式，只取需要的字段）。 */
interface CspReportBody {
  'csp-report'?: {
    'violated-directive'?: string;
    'effective-directive'?: string;
    'blocked-uri'?: string;
    'source-file'?: string;
    'document-uri'?: string;
  };
}

/** 单字段最大长度，防止超长上报污染日志。 */
const MAX_FIELD_LENGTH = 256;
/** 整个上报体最大长度（字节）。 */
const MAX_BODY_BYTES = 4096;

function clip(value: unknown): string {
  return typeof value === 'string' ? value.slice(0, MAX_FIELD_LENGTH) : '';
}

/** 去掉 URL 的 query / fragment，避免把令牌写进日志。 */
function safeUri(value: unknown): string {
  const raw = clip(value);
  if (!raw) {
    return '';
  }
  return raw.split(/[?#]/)[0];
}

@Controller('security')
export class CspReportController {
  private readonly logger = new Logger('CspReport');

  @Public()
  @Post('csp-report')
  report(@Body() body: CspReportBody): Record<string, never> {
    // 上报体过大直接丢弃，不解析、不记日志
    if (Buffer.byteLength(JSON.stringify(body ?? {}), 'utf8') > MAX_BODY_BYTES) {
      return {};
    }
    const report = body?.['csp-report'];
    if (!report) {
      return {};
    }
    this.logger.warn(
      `[CSP] 违规：directive=${clip(report['violated-directive'] ?? report['effective-directive'])} ` +
        `blocked=${safeUri(report['blocked-uri'])} source=${safeUri(report['source-file'])} ` +
        `document=${safeUri(report['document-uri'])}`,
    );
    return {};
  }
}
