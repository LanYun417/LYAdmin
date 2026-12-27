import { describe, expect, it } from 'vitest';
import { catalog, resolveExample, searchExamples } from '@/gallery/catalog';
import { examples, sources, fileFor } from '@/gallery/modules';

describe('组件库目录', () => {
  it('示例、可复制源码、接口说明一一对应，无重复或遗漏', async () => {
    const files = catalog.map((entry) => fileFor(entry.id)).sort();
    expect(Object.keys(examples).sort()).toEqual(files);
    expect(Object.keys(sources).sort()).toEqual(files);
    for (const entry of catalog) {
      expect(entry.api.length).toBeGreaterThan(0);
      const source = await sources[fileFor(entry.id)]();
      expect(source).toContain('<script setup lang="ts">');
      expect(source).toContain('<template>');
      expect(source).toContain(entry.id);
    }
  });
  it('支持按中文场景、英文名和相关工具组合查找', () => {
    expect(searchExamples('  表格  PROTABLE ')).toContainEqual(catalog[0]);
    expect(searchExamples('useTableColumns').map((item) => item.id)).toContain('ProTable');
    expect(searchExamples('抽屉').map((item) => item.id)).toContain('FormDialog');
    expect(searchExamples('没有这个示例')).toEqual([]);
  });
  it('直达链接、旧版锚点、失效参数都能解析成已知示例', () => {
    expect(resolveExample('RemoteSelect').id).toBe('RemoteSelect');
    expect(resolveExample(undefined, '#chart').id).toBe('BarChart');
    expect(resolveExample(undefined, '#data').id).toBe('DetailPanel');
    expect(resolveExample('../unknown')).toBe(catalog[0]);
  });
});
