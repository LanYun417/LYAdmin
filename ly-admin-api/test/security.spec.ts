/**
 * 安全增强回归测试（配置暴露 + CSP 观察模式）。
 *
 * 覆盖三处易退化行为：
 * 1. 「仅需登录」的参数取值接口必须挡住敏感键（口令/密钥/令牌），否则只读访客可读到误存的参数；
 * 2. CSP Report-Only 策略必须自动追加 report-uri，且观察模式不能覆盖正式的基线策略；
 * 3. CSP 违规上报写日志前必须去掉 URL 的 query/fragment（可能带令牌），并丢弃超大上报体。
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { config } from '../src/common/config/config.js';
import { securityHeaders } from '../src/common/http/security-headers.js';
import { ConfigController } from '../src/modules/config/config.controller.js';
import type { ConfigService } from '../src/modules/config/config.service.js';
import { CspReportController } from '../src/modules/security/csp-report.controller.js';

/** 造一个仅暴露 getConfigData 的假服务。 */
function fakeConfigService(): ConfigService {
  return { getConfigData: vi.fn().mockResolvedValue(null) } as unknown as ConfigService;
}

/** 造一个最小的 Express Response 桩，只记录 setHeader。 */
function fakeResponse(): { headers: Record<string, string>; response: never } {
  const headers: Record<string, string> = {};
  const response = {
    setHeader: (k: string, v: string) => {
      headers[k] = v;
    },
  };
  return { headers, response: response as never };
}

/** 让安全头中间件跑在一个假 Response 上，返回它收集到的头。 */
function collectHeaders(): Record<string, string> {
  const { headers, response } = fakeResponse();
  securityHeaders()({} as never, response, (() => undefined) as never);
  return headers;
}

describe('参数取值接口的敏感键拦截', () => {
  const controller = new ConfigController(fakeConfigService());

  it.each(['sys.password', 'third_party_secret', 'api-token', 'ACCESS_KEY', 'client_credential', 'stripe.apiKey'])(
    '拒绝读取敏感键 %s',
    (key) => {
      expect(() => controller.data(key)).toThrow();
    },
  );

  it.each(['sys.account.maxLoginAttempts', 'sys.login.guestRoleCodes', 'site.name'])('放行普通参数键 %s', (key) => {
    expect(() => controller.data(key)).not.toThrow();
  });
});

describe('CSP Report-Only 响应头', () => {
  const originalReportOnly = config.security.cspReportOnly;
  const originalCsp = config.security.csp;

  afterEach(() => {
    (config.security as { cspReportOnly: string }).cspReportOnly = originalReportOnly;
    (config.security as { csp: string }).csp = originalCsp;
  });

  it('配置了观察策略时自动追加 report-uri', () => {
    (config.security as { cspReportOnly: string }).cspReportOnly = "default-src 'self'";
    (config.security as { csp: string }).csp = '';
    const headers = collectHeaders();
    expect(headers['Content-Security-Policy-Report-Only']).toContain('report-uri /api/security/csp-report');
    expect(headers['Content-Security-Policy']).toContain("script-src 'self'");
    expect(headers['Content-Security-Policy']).toContain("object-src 'none'");
  });

  it('策略里已有 report-uri 时不重复追加', () => {
    (config.security as { cspReportOnly: string }).cspReportOnly = "default-src 'self'; report-uri /custom";
    const headers = collectHeaders();
    expect(headers['Content-Security-Policy-Report-Only'].match(/report-uri/g)).toHaveLength(1);
  });

  it('未配置观察策略时不下发 Report-Only 头', () => {
    (config.security as { cspReportOnly: string }).cspReportOnly = '';
    const headers = collectHeaders();
    expect(headers['Content-Security-Policy-Report-Only']).toBeUndefined();
  });
});

describe('CSP 违规上报脱敏', () => {
  const controller = new CspReportController();

  it('去掉 document-uri 的 query 与 fragment', () => {
    const warn = vi
      .spyOn((controller as unknown as { logger: { warn: (...args: unknown[]) => void } }).logger, 'warn')
      .mockImplementation(() => undefined);
    controller.report({
      'csp-report': {
        'violated-directive': 'style-src-elem',
        'document-uri': 'https://admin.example.com/system/config?token=SECRET#frag',
      },
    });
    const logged = String(warn.mock.calls[0]?.[0] ?? '');
    expect(logged).toContain('https://admin.example.com/system/config');
    expect(logged).not.toContain('SECRET');
    expect(logged).not.toContain('#frag');
    warn.mockRestore();
  });

  it('超大上报体直接丢弃且不写日志', () => {
    const warn = vi
      .spyOn((controller as unknown as { logger: { warn: (...args: unknown[]) => void } }).logger, 'warn')
      .mockImplementation(() => undefined);
    controller.report({ 'csp-report': { 'blocked-uri': 'x'.repeat(5000) } });
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
