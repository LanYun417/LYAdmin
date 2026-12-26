import { describe, expect, it } from 'vitest';
import { auditPath, metadataOnly, isSensitiveField } from '../src/common/log/log-privacy.js';

describe('日志采集范围', () => {
  it('路径中不保留查询串，正常的业务路径仍可筛选', () => {
    const path = auditPath('/api/users?keyword=demo&sort=asc');
    expect(path).toBe('/api/users');
    expect(metadataOnly(path)).toBe(false);
  });
  it.each([
    '/api/auth/login',
    '/api/auth/mfa/verify',
    '/api/mfa/setup',
    '/api/mfa/recovery',
    '/api/profile/password',
    '/api/users/import/list',
    '/api/sse/stream',
    '/api/open/keys',
    '/api/open/keys/12',
  ])('%s 仅采集审计元数据', (path) => {
    expect(metadataOnly(path)).toBe(true);
  });
  it('访问与操作日志按同一规则识别敏感字段', () => {
    for (const field of [
      'refreshToken',
      'userRoster',
      'api_key',
      'RecoveryCodes',
      'newPassword',
      'OTP',
      'client-secret',
      'authorization',
      'Cookie',
      'X-Ly-Session',
      'sessionKey',
      'ticket',
    ]) {
      expect(isSensitiveField(field)).toBe(true);
    }
    expect(isSensitiveField('key')).toBe(true);
    for (const field of ['roleCode', 'action', 'statusCode', 'duration', 'configKey', 'keyword'])
      expect(isSensitiveField(field)).toBe(false);
  });
});
