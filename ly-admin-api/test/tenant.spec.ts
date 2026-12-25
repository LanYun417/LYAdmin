import { describe, expect, it, vi } from 'vitest';
import type { ExecutionContext } from '@nestjs/common';
import { SessionService } from '../src/common/auth/session.service.js';
import { resolveStoredPath, storageRelativePath } from '../src/common/file/storage-layout.js';
import { HttpLogQueueService } from '../src/common/log/http-log-queue.service.js';
import {
  allowTenantRoute,
  bindTenant,
  tenantId,
  withinTenant,
  type TenantScope,
} from '../src/common/tenant/tenant-context.js';
import { PlatformAdminGuard } from '../src/modules/tenants/tenants.controller.js';
import { scopeQuery } from '../src/prisma/tenant-query.js';

const company = (id: bigint): TenantScope => ({
  id,
  code: 'company-' + id,
  name: '企业' + id,
  epoch: '2.1',
  features: ['files'],
});

describe('租户边界', () => {
  it('并发执行时，延迟查询、批量写和平台查询分别使用自己的范围', async () => {
    const results = await Promise.all(
      [1n, 2n, 3n].map((id) =>
        withinTenant(company(id), async () => {
          await new Promise((resolve) => setTimeout(resolve, Number(4n - id)));
          expect(scopeQuery('User', 'createMany', { data: [{ username: '李明' }] })).toEqual({
            data: [{ username: '李明', tenantId: id }],
          });
          expect(scopeQuery('Role', 'deleteMany', { where: { tenantId: 99n } })).toEqual({ where: { tenantId: id } });
          return tenantId();
        }),
      ),
    );
    expect(results).toEqual([1n, 2n, 3n]);
    expect(scopeQuery('User', 'count', {})).toEqual({ where: { tenantId: 0n } });
    const deferred = await withinTenant(
      company(7n),
      () => ({ then: (resolve: (id: bigint) => void) => resolve(tenantId()) }) as unknown as PromiseLike<bigint>,
    );
    expect(deferred).toBe(7n);
  });

  it('拒绝更换已绑定的企业、修改企业归属或访问平台专用表', async () => {
    await withinTenant(company(3n), () => {
      expect(() => bindTenant(company(4n))).toThrow();
      expect(() => scopeQuery('User', 'create', { data: { tenantId: 4n } })).toThrow();
      expect(() => scopeQuery('User', 'updateMany', { data: { tenantId: 4n } })).toThrow();
      expect(() => scopeQuery('TenantSetting', 'findFirst', {})).toThrow();
      expect(() => scopeQuery('Menu', 'deleteMany', {})).toThrow();
      expect(allowTenantRoute('roles', 'resetMenus', [])).toBe(false);
      expect(allowTenantRoute('files', 'list', [])).toBe(false);
      expect(allowTenantRoute('files', 'list', ['files'])).toBe(true);
      expect(allowTenantRoute('monitor', 'online', ['logs'])).toBe(false);
    });
  });

  it('仅平台内置管理员的交互登录允许操作开关', async () => {
    const guard = new PlatformAdminGuard();
    const check = (username = 'admin', authorization = 'Bearer test', mustChangePassword = false) =>
      guard.canActivate({
        switchToHttp: () => ({
          getRequest: () => ({
            headers: { authorization },
            user: { username, roles: ['super_admin'] },
            authContext: { mustChangePassword },
          }),
        }),
      } as unknown as ExecutionContext);
    expect(check()).toBe(true);
    expect(check('other')).toBe(false);
    expect(check('admin', 'Bearer lyak_test')).toBe(false);
    expect(check('admin', 'Bearer test', true)).toBe(false);
    expect(await withinTenant(company(5n), () => check())).toBe(false);
  });

  it('Redis 会话和索引按企业及会话版本生效', async () => {
    const keys = new Map<string, string>();
    const redis = {
      get: async (key: string) => keys.get(key),
      set: async (key: string, value: string) => {
        keys.set(key, value);
        return true;
      },
      sAdd: vi.fn(),
      expire: vi.fn(),
    };
    const service = new SessionService(redis as never);
    const a = company(2n);
    const sid = await withinTenant(a, () =>
      service.create({ userId: 5, username: 'admin', nickname: '测试', ip: '', location: '', userAgent: '' }),
    );
    expect(sid).toBeTruthy();
    expect(await withinTenant(a, () => service.isAlive(sid!))).toBe(true);
    expect(await withinTenant({ ...a, epoch: '3.1' }, () => service.isAlive(sid!))).toBe(false);
    expect(await withinTenant(company(3n), () => service.isAlive(sid!))).toBe(false);
    expect(await service.isAlive(sid!)).toBe(false);
    expect(redis.sAdd.mock.calls.every(([key]) => key.startsWith('tenant:2:2.1:'))).toBe(true);
  });

  it('日志队列混合写入时分企业入库', async () => {
    const batches = new Map<bigint, number>();
    const createMany = async ({ data }: { data: unknown[] }) => {
      batches.set(tenantId(), data.length);
    };
    const queue = new HttpLogQueueService({ httpLog: { createMany } } as never, { written: vi.fn() } as never);
    queue.enqueue({} as never);
    for (const id of [4n, 2n, 4n]) await withinTenant(company(id), () => queue.enqueue({} as never));
    await queue.onModuleDestroy();
    expect(batches).toEqual(
      new Map([
        [0n, 1],
        [2n, 1],
        [4n, 2],
      ]),
    );
  });
  it('文件路径按企业划分并在规范化后检查归属', async () => {
    await withinTenant(company(5n), () => {
      expect(storageRelativePath('.TXT', 'a.txt')).toBe('companies/5/txt/a.txt');
      expect(resolveStoredPath('companies/5/../6/txt/a.txt')).toBeNull();
      expect(resolveStoredPath('txt/a.txt')).toBeNull();
    });
    expect(resolveStoredPath('companies/5/txt/a.txt')).toBeNull();
  });
});
