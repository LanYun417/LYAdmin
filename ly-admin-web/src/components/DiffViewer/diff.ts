import { displayJson } from '@/utils/displayJson';

export type Snapshot = Record<string, unknown> | string | null;
function parse(input?: Snapshot): Record<string, unknown> | undefined {
  try {
    const value: unknown = typeof input === 'string' ? JSON.parse(input) : input;
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}
function display(value: unknown) {
  return value === null || value === undefined || value === '' ? '-' : displayJson(value);
}

/** 新日志优先使用服务端差异，兼容旧日志以及缺损的差异字段。 */
export function snapshotRows(diff?: Snapshot, before?: Snapshot, after?: Snapshot) {
  const parsed = parse(diff);
  if (parsed) {
    const rows = Object.entries(parsed).flatMap(([field, value]) => {
      if (value === '__added__') return [{ field, before: '-', after: '（新增）', changed: true }];
      if (value === '__deleted__') return [{ field, before: '（已删除）', after: '-', changed: true }];
      if (!value || typeof value !== 'object' || !('from' in value || 'to' in value)) return [];
      const pair = value as Record<string, unknown>;
      return [{ field, before: display(pair.from), after: display(pair.to), changed: true }];
    });
    if (rows.length || !Object.keys(parsed).length) return rows;
  }
  const left = parse(before) ?? {};
  const right = parse(after) ?? {};
  return Array.from(new Set([...Object.keys(left), ...Object.keys(right)])).map((field) => {
    const from = Object.hasOwn(left, field) ? left[field] : undefined;
    const to = Object.hasOwn(right, field) ? right[field] : undefined;
    const changed =
      from !== null && to !== null && typeof from === 'object' && typeof to === 'object'
        ? displayJson(from) !== displayJson(to)
        : !Object.is(from, to);
    return { field, before: display(from), after: display(to), changed };
  });
}
