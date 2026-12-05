/**
 * 安全增强模块。
 * 模块职责：承载 CSP Report-Only 违规上报端点（见 csp-report.controller.ts）。
 *
 * 该模块无业务依赖，仅提供一个免登录的 POST /api/security/csp-report，
 * 由 securityHeaders() 下发的 Content-Security-Policy-Report-Only 头指过来。
 */
import { Module } from '@nestjs/common';
import { CspReportController } from './csp-report.controller.js';

@Module({
  controllers: [CspReportController],
})
export class SecurityModule {}
