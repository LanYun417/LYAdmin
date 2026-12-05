#!/usr/bin/env node
/**
 * 前端性能门禁（零依赖）。
 *
 * 定位：把「基座性能约定」从文档变成可执行校验，确保二次开发者写新代码时
 * 不会无意破坏既有优化（按需引入、路由懒加载、命令式 API 按需加载）。
 * 与 bundle-budget 的分工：
 * - bundle-budget：检查**结果**（构建产物体积超标即失败）；
 * - 本脚本：检查**成因**（源码里的反模式），在构建前就能定位到具体文件行号。
 *
 * 检查规则：
 * 1. 禁止运行时从包根全量引入 echarts / lodash / element-plus
 *    （import type 会被 TS 擦除，不产生运行时体积，豁免）；
 * 2. 禁止业务层从 element-plus 包根直接引命令式 API（ElMessage 等），
 *    必须走 `@/utils/element` 的按需入口；
 * 3. 路由表中的页面组件必须懒加载 `() => import(...)`，静态引用会把整页打进首屏
 *    （Layout 等基座组件是明确的例外，按文件名白名单放行）。
 *
 * 豁免：确有必要的位置在**该行**加注释 `// perf-guard: allow <原因>`，会跳过该行检查。
 * 约束：仅用 Node 内置模块，扫 ly-admin-web/src 下的 .ts/.vue 文件。
 * 用法：node scripts/perf-guard.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'ly-admin-web', 'src');

const ALLOW_MARK = /perf-guard:\s*allow/;
/** 允许静态引入的基座组件（布局壳，非业务页面）。 */
const ROUTE_STATIC_ALLOW = new Set(['Layout', 'RouterView']);
/** 命令式 API：必须走 utils/element 的按需入口。 */
const IMPERATIVE_APIS = ['ElMessage', 'ElMessageBox', 'ElNotification', 'ElLoading'];
/** 这些包从包根引入会把整个库打进 bundle，必须走子路径 / 共享入口。 */
const HEAVY_PACKAGES = ['echarts', 'lodash', 'element-plus'];
/** 由常量生成包根引入的匹配正则，避免规则与清单脱节。 */
const ROOT_IMPORT_RE = new RegExp(
  `^\\s*import\\s+(?![^{]*\\btype\\b)[^'"]*from\\s*['"](${HEAVY_PACKAGES.join('|')})['"]`,
);

/** 递归收集待检查文件。 */
function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (/\.(ts|vue)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/** 去掉行注释里的字符串干扰（粗粒度，仅用于识别 import 语句）。 */
function isTypeOnly(line) {
  return /^\s*import\s+type\b/.test(line) || /\bimport\s*\{[^}]*\btype\b/.test(line);
}

const problems = [];
for (const file of collectFiles(SRC)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    if (ALLOW_MARK.test(line)) return;
    const lineNo = index + 1;
    const at = `${rel}:${lineNo}`;

    // 规则 1：运行时从包根全量引入重依赖
    const rootImport = line.match(ROOT_IMPORT_RE);
    if (rootImport && !isTypeOnly(line)) {
      problems.push(`${at} 从包根全量引入 ${rootImport[1]}（import type 豁免；运行时请用子路径或共享入口）`);
    }

    // 规则 2：业务层直引命令式 API（utils/element.ts 自身是唯一的按需出口）
    if (rel !== 'ly-admin-web/src/utils/element.ts' && /from\s*['"]element-plus['"]/.test(line)) {
      const hit = IMPERATIVE_APIS.find((api) => new RegExp(`\\b${api}\\b`).test(line));
      if (hit && !isTypeOnly(line)) {
        problems.push(`${at} 直接从 element-plus 引入 ${hit}，应从 '@/utils/element' 按需引入`);
      }
    }
  });
}

// 规则 3：路由组件必须懒加载（只扫路由文件，避免误伤普通组件定义）
const ROUTER_DIR = path.join(SRC, 'router');
if (fs.existsSync(ROUTER_DIR)) {
  for (const file of collectFiles(ROUTER_DIR)) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    fs.readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .forEach((line, index) => {
        if (ALLOW_MARK.test(line)) return;
        const match = line.match(/component:\s*([A-Za-z_$][\w$]*)\s*[,}]/);
        if (match && !ROUTE_STATIC_ALLOW.has(match[1])) {
          problems.push(`${rel}:${index + 1} 路由组件 ${match[1]} 为静态引入，应改为 () => import(...)`);
        }
      });
  }
}

console.log(`[PerfGuard] 已扫描 ly-admin-web/src（${collectFiles(SRC).length} 个文件）`);
if (problems.length === 0) {
  console.log('[PerfGuard] ✅ 未发现破坏基座性能的反模式');
} else {
  console.log(`[PerfGuard] ❌ 发现 ${problems.length} 处性能反模式：`);
  for (const problem of problems) {
    console.log('   ' + problem);
  }
  console.log('   如确有必要，在该行加 `// perf-guard: allow <原因>` 显式豁免。');
  process.exitCode = 1;
}
