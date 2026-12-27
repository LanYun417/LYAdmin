/**
 * 用真实模板生成普通表、树形表和无筛选项页面，按 Web 工程的严格 TS 配置检查。
 * 仅使用内存字段样本，不访问数据库，也不覆盖现有业务模块。
 */
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { generateFiles, toCamel, toTsType } from '../../ly-admin-api/src/modules/gen/gen.templates.ts';

const web = fileURLToPath(new URL('../', import.meta.url));
const temp = mkdtempSync(join(web, '.gen-check-'));
const created = [];
function write(name, content) {
  const path = join(temp, name);
  writeFileSync(path, content, { flag: 'wx' });
  created.push(path);
}

const fields = [
  ['id', 'bigint'],
  ['name', 'varchar'],
  ['status', 'tinyint', 'sys_common_status'],
  ['category', 'varchar', 'demo_kind'],
  ['amount', 'decimal'],
  ['published_at', 'datetime'],
  ['enabled', 'bit'],
  ['remark', 'json'],
];
const samples = [
  ['demoEquipment', fields],
  ['demoDept', [...fields, ['parent_id', 'bigint']]],
  [
    'demoFlag',
    [
      ['id', 'int'],
      ['enabled', 'bit'],
    ],
  ],
  ['demoEmpty', [['id', 'int']]],
];

try {
  write('request.ts', "export * from '@/api/request';");
  const paths = { '@/*': ['../src/*'] };
  for (const [businessName, schema] of samples) {
    const isTree = schema.some(([name]) => name === 'parent_id');
    const columns = schema.map(([name, type, dictType]) => ({
      columnName: name,
      fieldName: toCamel(name),
      columnType: type === 'decimal' ? 'decimal(16,2)' : type,
      dataType: type,
      tsType: toTsType(type),
      columnComment: name === 'name' ? '名称（含 " 及 < 等字符）' : name,
      isPk: name === 'id',
      isNullable: name === 'published_at',
      htmlType: dictType ? 'select' : name === 'parent_id' ? 'treeSelect' : 'input',
      dictType: dictType ?? '',
    }));
    const files = generateFiles({ businessName, moduleName: 'demo', tableName: 'biz_demo', isTree }, columns, '示例');
    for (const path of [`frontend/api/${businessName}.ts`, `frontend/views/demo/${businessName}/index.vue`]) {
      const content = files.find((file) => file.path === path)?.content;
      if (!content) throw new Error(`缺少生成文件 ${path}`);
      write(businessName + (path.endsWith('.ts') ? '.ts' : '.vue'), content);
    }
    paths['@/api/' + businessName] = ['./' + businessName + '.ts'];
  }

  write(
    'tsconfig.json',
    JSON.stringify({
      extends: '../tsconfig.json',
      compilerOptions: { paths },
      include: [
        './*.ts',
        './*.vue',
        '../auto-imports.d.ts',
        '../components.d.ts',
        '../src/vite-env.d.ts',
        '../src/store/index.ts',
      ],
    }),
  );
  const check = spawnSync(process.execPath, ['node_modules/vue-tsc/bin/vue-tsc.js', '--noEmit', '-p', temp], {
    cwd: web,
    stdio: 'inherit',
    windowsHide: true,
  });
  if (check.error) throw check.error;
  if (check.status !== 0) process.exitCode = 1;
  else console.log(`生成页面类型检查通过（${samples.length} 组样本）`);
} finally {
  for (const path of created) unlinkSync(path);
  rmdirSync(temp);
}
