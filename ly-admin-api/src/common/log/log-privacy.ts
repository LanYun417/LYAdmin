/** URL 仅记录路径。查询参数单独脱敏，不能把原始查询串写回访问、操作或错误日志。 */
export function auditPath(url: string): string {
  return url.split('?', 1)[0].slice(0, 1024);
}

/** 这些接口会传递登录凭据或一次性展示的资料，只记录操作人、动作、结果等元数据。 */
export function metadataOnly(path: string): boolean {
  return /^\/api\/(?:auth|mfa|sso|ldap|api-keys?|open\/keys|sse|profile\/password|users\/import)(?:\/|$)/i.test(path);
}

export function isSensitiveField(name: string): boolean {
  return /password|pwd|pass|token|secret|authorization|credential|cookie|sessionKey|lySession|ticket|userRoster|apiKey|otp|recovery|captchaCode|verificationCode|^key$/i.test(
    name.replace(/[-_]/g, ''),
  );
}
