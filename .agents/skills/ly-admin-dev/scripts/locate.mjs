#!/usr/bin/env node
/** 从本地源码找二次开发入口。仅匹配静态字面量，不加载项目模块、环境配置或生成物。 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const api = 'ly-admin-api/src';
const web = 'ly-admin-web/src';
const seed = api + '/prisma/seed.service.ts';

function entries(path) {
  return readdirSync(join(root, path), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

function files(path) {
  return entries(path).flatMap((entry) => {
    const child = path + '/' + entry.name;
    if (entry.isDirectory()) return files(child);
    if (!entry.isFile() || !/\.(ts|vue)$/.test(entry.name) || /\.(generated|d)\.ts$/.test(entry.name)) return [];
    return [child];
  });
}

const read = (path) => readFileSync(join(root, path), 'utf8');
const modules = new Map();
for (const entry of entries(api + '/modules')) {
  if (entry.isDirectory()) modules.set(entry.name, api + '/modules/' + entry.name);
}
modules.set('queue', api + '/common/queue');
modules.set('import', api + '/common/queue/import');

const [name, ...rest] = process.argv.slice(2);
// 仅从仓库现有 SFC 建索引，命令行参数只用于名称匹配，不作为磁盘路径。
if (name === '--component' || name === '--components') {
  const index = new Map();
  for (const path of files(web + '/components').filter((item) => item.endsWith('.vue'))) {
    const parts = path.split('/');
    const label = path.endsWith('/index.vue') ? parts.at(-2) : parts.at(-1).slice(0, -4);
    index.set(label, [...(index.get(label) ?? []), path]);
  }
  if (name === '--components' && !rest.length) {
    console.log([...index.keys()].sort().join('  '));
    process.exit(0);
  }
  const label = [...index.keys()].find((key) => key.toLowerCase() === rest[0]?.toLowerCase());
  if (!label || rest.length !== 1 || name !== '--component') {
    console.error('请用 --components 查看组件名，或使用 --component ProTable 查找引用。');
    process.exit(1);
  }
  const targets = index.get(label);
  for (const file of targets) console.log('组件  ' + file);
  const paths = targets.map(
    (path) =>
      '@' +
      path
        .slice(web.length)
        .replace(/\/index\.vue$/, '')
        .replace(/\.vue$/, ''),
  );
  const tag = new RegExp('<' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:\\s|/?>|$)', 'i');
  const references = (line) =>
    tag.test(line) ||
    paths.some(
      (path) =>
        line.includes(path + '/') ||
        line.includes(path + '.') ||
        line.includes(path + "'") ||
        line.includes(path + '"'),
    );
  show('交互示例', files(web + '/gallery/examples'), references);
  show(
    '页面与组合组件',
    ['views', 'layout', 'components']
      .flatMap((dir) => files(web + '/' + dir))
      .filter((path) => !targets.includes(path)),
    references,
  );
  show(
    '相关测试',
    ['ly-admin-web/test', 'ly-admin-web/e2e'].flatMap(files),
    (line) => references(line) || line.includes('demo=' + label),
  );
  console.log('\n按静态标签与导入路径定位。间接引用请沿调用方继续追踪。');
  process.exit(0);
}
if (rest.length || !modules.has(name)) {
  console.log('用法  node .agents/skills/ly-admin-dev/scripts/locate.mjs <模块名或 --list>');
  console.log('组件  --components 或 --component <组件名>');
  console.log('模块  ' + [...modules.keys()].sort().join('  '));
  process.exit(!rest.length && ['--list', '--help'].includes(name) ? 0 : 1);
}

const dir = modules.get(name);
const source = files(dir).filter((path) => name !== 'queue' || !path.startsWith(modules.get('import') + '/'));
const codes = new Set();
const guards = new Set();
const endpoints = new Set();
const delegates = new Set();
console.log('后端目录  ' + dir);
for (const path of source) {
  const content = read(path);
  for (const match of content.matchAll(/\b(?:prisma|db|tx)\.(\w+)\./g)) delegates.add(match[1]);
  if (!path.endsWith('.controller.ts')) continue;
  console.log('控制器  ' + path);
  for (const match of content.matchAll(/@Controller\(\s*['"]([^'"]+)['"]/g)) endpoints.add('/' + match[1]);
  for (const match of content.matchAll(/@UseGuards\(([\w, ]+)\)/g)) guards.add(match[1]);
  if (content.includes('@Controller()')) {
    for (const match of content.matchAll(/@(?:Get|Post|Put|Patch|Delete)\(['"]([^'"]+)['"]\)/g))
      endpoints.add('/' + match[1]);
  }
  for (const block of content.matchAll(/@RequirePermissions\(([^)]*)\)/g)) {
    for (const match of block[1].matchAll(/['"]([\w:-]+)['"]/g)) codes.add(match[1]);
  }
}
if (endpoints.size) console.log('接口前缀  ' + [...endpoints].map((url) => '/api' + url).join('  '));
if (guards.size) console.log('显式守卫  ' + [...guards].join('  '));
if (codes.size) console.log('权限码  ' + [...codes].join('  '));

// 每个文件只列首个命中行，避免把大段源码、测试数据或用户配置送入上下文。
function show(title, paths, matches) {
  const hits = [];
  for (const path of paths) {
    const index = read(path).split('\n').findIndex(matches);
    if (index >= 0) hits.push({ path, line: index + 1 });
  }
  if (hits.length) {
    console.log('\n' + title);
    for (const hit of hits) console.log('  ' + hit.path + ':' + hit.line);
  }
  return hits.map((hit) => hit.path);
}

const schema = 'ly-admin-api/prisma/schema';
const models = entries(schema).filter((entry) => entry.isFile() && entry.name.endsWith('.prisma'));
show(
  '数据模型',
  models.map((entry) => schema + '/' + entry.name),
  (line) => {
    const model = /^model\s+(\w+)/.exec(line)?.[1];
    return !!model && delegates.has(model[0].toLowerCase() + model.slice(1));
  },
);
function hasPermission(line) {
  return [...codes].some((code) => line.includes("'" + code + "'") || line.includes('"' + code + '"'));
}
show(
  '菜单种子',
  [seed],
  (line) => hasPermission(line) || [...endpoints].some((url) => line.includes("path: '" + url + "'")),
);
function hasEndpoint(line) {
  return [...line.matchAll(/['"\x60](?:\/api)?(\/[\w/-]+)/g)].some((match) =>
    [...endpoints].some((url) => match[1] === url || match[1].startsWith(url + '/')),
  );
}
const clients = show('前端接口', files(web + '/api'), hasEndpoint);
const imports = clients.map((path) => '@' + path.slice(web.length, -3));
function usesClient(line) {
  return imports.some((key) => line.includes("'" + key + "'") || line.includes('"' + key + '"'));
}
const pages = ['views', 'components', 'store', 'composables', 'layout'].flatMap((part) => files(web + '/' + part));
show('前端调用或权限引用', pages, (line) => hasPermission(line) || usesClient(line));
const tests = ['ly-admin-api/test', 'ly-admin-web/test', 'ly-admin-web/e2e'].flatMap(files);
show(
  '相关测试',
  tests,
  (line) =>
    line.includes(dir.slice('ly-admin-api/src/'.length) + '/') ||
    hasEndpoint(line) ||
    hasPermission(line) ||
    usesClient(line),
);
console.log('\n仅供定位。动态拼接、转调和全局守卫需从控制器或调用方继续追踪。');
