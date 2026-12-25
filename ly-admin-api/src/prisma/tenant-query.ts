import { currentTenant, tenantMenuFilter } from '../common/tenant/tenant-context.js';
import { AppException } from '../common/exception/app.exception.js';
import { Prisma } from '../generated/prisma/client.js';

// 从 schema 识别隔离表，新增含 tenantId 的模型自动纳入。没有标记的平台表默认拒绝企业访问。
const scopedModels = new Set<string>(
  Object.values(Prisma.ModelName).filter((model) => 'tenantId' in Prisma[`${model}ScalarFieldEnum`]),
);
const reads = new Set([
  'findFirst',
  'findFirstOrThrow',
  'findUnique',
  'findUniqueOrThrow',
  'findMany',
  'aggregate',
  'groupBy',
  'count',
]);
type Args = Record<string, unknown>;

export function scopeQuery(model: string, operation: string, args: Args): Args {
  const scope = currentTenant();
  const tenantId = scope?.id ?? 0n;
  if (!scopedModels.has(model)) {
    if (!scope) return args;
    if (model === 'Menu' && reads.has(operation)) {
      const where = (args.where ?? {}) as Args;
      return {
        ...args,
        where: {
          ...where,
          AND: [
            tenantMenuFilter(scope.features),
            ...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []),
          ],
        },
      };
    }
    if (model === 'Tenant' && reads.has(operation))
      return { ...args, where: { ...(args.where as Args), id: tenantId } };
    throw AppException.forbidden('此功能仅平台可用');
  }
  function stamp(value: unknown): Args {
    const row = value as Args;
    if (row.tenantId !== undefined && row.tenantId !== tenantId) throw AppException.forbidden('企业归属不一致');
    return { ...row, tenantId };
  }
  if (operation === 'create' || operation === 'createMany' || operation === 'createManyAndReturn') {
    return { ...args, data: Array.isArray(args.data) ? args.data.map(stamp) : stamp(args.data) };
  }
  const where = { ...(args.where as Args), tenantId };
  if (reads.has(operation) || operation === 'delete' || operation === 'deleteMany') return { ...args, where };
  const update = (operation === 'upsert' ? args.update : args.data) as Args;
  if (update && 'tenantId' in update) throw AppException.forbidden('禁止变更企业归属');
  if (operation === 'upsert') return { ...args, where, create: stamp(args.create) };
  if (operation === 'update' || operation === 'updateMany' || operation === 'updateManyAndReturn')
    return { ...args, where };
  throw AppException.forbidden('未支持的数据操作');
}
