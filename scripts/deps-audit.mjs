#!/usr/bin/env node
/**
 * 依赖漏洞审计（非阻断告警）。
 * 模块职责：把 `pnpm audit` 的结果整理成简短报告，让依赖漏洞可见、可持续检查。
 *
 * 与 deps-guard 的分工：
 * - deps-guard：校验「运行时依赖清单是否未经授权变更」（身份约束，硬失败）；
 * - 本脚本：检查「已装依赖是否存在已知漏洞」（安全告警，默认不阻断）。
 *
 * 为什么默认非阻断：漏洞修复常需跨大版本升级（如 nodemailer 7→10），
 * 贸然阻断 CI 会卡住发布；先用告警暴露，由人决策升级时机。
 *
 * registry 注意：项目默认走 npmmirror（无 audit 端点），本脚本显式指定官方源；
 * 网络不可用时降级为提示并退出 0（告警工具不应让构建挂掉）。
 *
 * 用法：
 *   node scripts/deps-audit.mjs                    # 默认 high 及以上，非阻断
 *   node scripts/deps-audit.mjs --level=critical   # 只看 critical
 *   node scripts/deps-audit.mjs --strict           # 有漏洞即退出码 1（供 CI 门禁选用）
 *   node scripts/deps-audit.mjs --json             # 机器可读输出
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const REGISTRY = 'https://registry.npmjs.org';

const argv = process.argv.slice(2);
const getArg = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=')[1] : fallback;
};
const level = getArg('level', 'high');
const strict = argv.includes('--strict');
const asJson = argv.includes('--json');

/** 临时文件路径（放在仓库根，结束后删除；Windows 下 /tmp 不可用）。 */
const tmpFile = path.join(ROOT, `.deps-audit-${process.pid}.json`);

function cleanup() {
  try {
    fs.unlinkSync(tmpFile);
  } catch {
    // 忽略：文件可能根本没生成
  }
}

/** 执行 pnpm audit，返回解析后的 JSON；失败时返回 null（降级）。 */
function runAudit() {
  let fd;
  try {
    fd = fs.openSync(tmpFile, 'w');
  } catch {
    return null;
  }
  const result = spawnSync('pnpm', ['audit', '--registry', REGISTRY, '--audit-level', level, '--json'], {
    cwd: ROOT,
    stdio: ['ignore', fd, 'ignore'],
    shell: process.platform === 'win32',
  });
  fs.closeSync(fd);
  if (result.error) {
    cleanup();
    return null;
  }
  try {
    const raw = fs.readFileSync(tmpFile, 'utf8');
    cleanup();
    if (!raw.trim()) return null;
    const parsed = JSON.parse(raw);
    // 网络错误 / registry 不支持时返回的是 { error: {...} }
    if (parsed.error) return null;
    return parsed;
  } catch {
    cleanup();
    return null;
  }
}

const audit = runAudit();
if (audit === null) {
  const message = '[DepsAudit] 无法获取漏洞数据（网络不可用或 registry 不支持），已跳过，不影响构建。';
  if (asJson) {
    console.log(JSON.stringify({ skipped: true, reason: message }));
  } else {
    console.log(message);
  }
  process.exit(0);
}

const advisories = Object.values(audit.advisories ?? {});
const counts = { critical: 0, high: 0, moderate: 0, low: 0 };
const rows = [];
for (const item of advisories) {
  const severity = String(item.severity ?? 'low');
  if (severity in counts) counts[severity] += 1;
  const versions = [...new Set((item.findings ?? []).map((f) => f.version))];
  const runtime = (item.findings ?? []).some((f) => f.dev === false);
  rows.push({
    severity,
    module: item.module_name,
    versions,
    patched: item.patched_versions,
    runtime,
    title: item.title,
    url: item.url,
  });
}

/** 严重度排序：critical → high → moderate → low。 */
const order = { critical: 0, high: 1, moderate: 2, low: 3 };
rows.sort((a, b) => order[a.severity] - order[b.severity]);

if (asJson) {
  console.log(JSON.stringify({ skipped: false, counts, advisories: rows }, null, 2));
} else if (rows.length === 0) {
  console.log('[DepsAudit] ✅ 未发现 high 及以上漏洞。');
} else {
  console.log(`[DepsAudit] 发现 ${rows.length} 条漏洞（critical ${counts.critical} / high ${counts.high}）：`);
  for (const row of rows) {
    const tag = row.runtime ? '运行时' : '仅开发';
    console.log(`  [${row.severity}] ${row.module} ${row.versions.join(',')} → 修复 ${row.patched} (${tag})`);
    console.log(`         ${row.title}`);
  }
  console.log('  说明：本检查默认不阻断；修复需评估兼容性，运行时依赖升级会触发 deps-guard 基线更新。');
}

if (strict && rows.length > 0) {
  process.exit(1);
}
process.exit(0);
