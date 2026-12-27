/**
 * 代码生成器增强回归：i18n 片段与 service 冒烟测试骨架。
 * 只锁「生成物包含这些文件且内容可读」——模板细节由既有契约测试与人工评审把关。
 */
process.env.JWT_ACCESS_SECRET = 'gen-test-access-secret-not-for-production-01';
process.env.JWT_REFRESH_SECRET = 'gen-test-refresh-secret-not-for-production-2';

const { generateFiles } = await import('../src/modules/gen/gen.templates.js');
import type { GenColumn, GenConfig } from '../src/modules/gen/gen.service.js';

describe('generateFiles 增强产物', () => {
  const config: GenConfig = {
    tableName: 'sys_article',
    moduleName: 'content',
    businessName: 'article',
    author: 'tester',
    columnOptions: [
      { columnName: 'title', htmlType: 'input' },
      { columnName: 'status', htmlType: 'select', dictType: 'sys_article_status' },
    ],
  };
  const columns = [
    {
      columnName: 'id',
      fieldName: 'id',
      columnType: 'bigint',
      dataType: 'bigint',
      tsType: 'number',
      columnComment: '主键',
      isPk: true,
      isNullable: false,
      htmlType: 'input',
      dictType: '',
    },
    {
      columnName: 'title',
      fieldName: 'title',
      columnType: 'varchar(100)',
      dataType: 'varchar',
      tsType: 'string',
      columnComment: '标题',
      isPk: false,
      isNullable: false,
      htmlType: 'input',
      dictType: '',
    },
    {
      columnName: 'status',
      fieldName: 'status',
      columnType: 'tinyint',
      dataType: 'tinyint',
      tsType: 'number',
      columnComment: '状态',
      isPk: false,
      isNullable: false,
      htmlType: 'select',
      dictType: 'sys_article_status',
    },
  ] as unknown as GenColumn[];

  it('分页页使用统一列表、表单和权限，编辑字段不会污染下一次新增', () => {
    const files = generateFiles(config, columns, '文章表');
    const page = files.find((f) => f.path.endsWith('index.vue'))!.content;
    const api = files.find((f) => f.path.endsWith('/article.ts'))!.content;
    expect(page).toContain('useTable(');
    expect(page).toContain('<TablePage');
    expect(page).toContain('v-model:current-page="query.page"');
    expect(page).toContain('@size-change="changePageSize"');
    expect(page).toContain('@current-change="changePage"');
    expect(page).toContain('<FormDialog');
    expect(page).toContain(':on-confirm="handleSubmit"');
    expect(page).toContain('form.value = initialForm(row)');
    expect(page).not.toContain('Object.assign(form, row)');
    expect(page).not.toContain('id: row?.id');
    expect(page).toContain('dict-type="sys_article_status" value-type="number"');
    expect(page).toContain('<DictTag');
    expect(api).toContain('status: number;');
    expect(page).toContain('<ConfirmButton');
    expect(page).toContain('content:article:remove');
    expect(page).not.toMatch(/<el-dialog|<el-table |from 'element-plus'/);
  });

  it('树形表使用树数据，查询不带分页参数，编辑排除自身及后代', () => {
    const parent = {
      ...columns[2],
      columnName: 'parent_id',
      fieldName: 'parentId',
      htmlType: 'treeSelect' as const,
      dictType: '',
    };
    const files = generateFiles({ ...config, isTree: true }, [...columns, parent], '文章表');
    const page = files.find((f) => f.path.endsWith('index.vue'))!.content;
    expect(page).toContain(':show-pagination="false"');
    expect(page).toContain('row-key="id"');
    expect(page).toContain('filterSelf(list.value, editingId.value)');
    expect(page).toContain('parentId: form.value.parentId ?? 0');
    expect(page).not.toMatch(/p\.page|pageSize|changePage|p\.parentId/);
  });

  it('附带 i18n 片段（key 含 title 与各可编辑字段）', () => {
    const files = generateFiles(config, columns, '文章表');
    const snippet = files.find((file) => file.path === 'frontend/i18n/locale.snippet.ts');
    expect(snippet).toBeTruthy();
    expect(snippet?.content).toContain('文章表');
    expect(snippet?.content).toContain("title: '文章表'");
    expect(snippet?.content).toContain("field1: '标题'");
    expect(snippet?.content).toContain('guard:locale');
  });

  it('附带 service 冒烟测试骨架（三条默认断言 + 占位）', () => {
    const files = generateFiles(config, columns, '文章表');
    const spec = files.find((file) => file.path === 'backend/modules/article/article.service.spec.ts');
    expect(spec).toBeTruthy();
    expect(spec?.content).toContain('ArticleService');
    expect(spec?.content).toContain('分页结构');
    expect(spec?.content).toContain('404');
  });

  it('原有产物仍在（module/controller/service/dto/前端页面）', () => {
    const files = generateFiles(config, columns, '文章表');
    const paths = files.map((file) => file.path);
    expect(paths).toContain('backend/modules/article/article.module.ts');
    expect(paths).toContain('frontend/views/content/article/index.vue');
    expect(paths).toContain('README.md');
  });
});
