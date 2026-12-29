/**
 * 受控回归，明确开启并使用独立临时库。会切换租户开关、创建企业和写入队列。
 * 不接受外部地址，所有请求只发给本次进程启动的回环服务。
 */
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { createTestApp } from './setup-app.js';
import { config } from '../src/common/config/config.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { QueueConsumer } from '../src/common/queue/queue.consumer.js';
import { QueueService } from '../src/common/queue/queue.service.js';
import { tenantScope } from '../src/common/tenant/tenant-directory.service.js';
import { TENANT_ADMIN, withinTenant } from '../src/common/tenant/tenant-context.js';
import { hashPassword } from '../src/common/utils/utils.js';
import { TenantsService } from '../src/modules/tenants/tenants.service.js';

describe.runIf(process.env.PERF_E2E === '1')('小连接池并发回归', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>;
  let db: PrismaService;
  let base: string;
  let selects = 0;

  beforeAll(async () => {
    expect(config.db.host).toBe('localhost');
    expect(config.db.name).toMatch(/^ly_admin_tenant_test_lyperf[a-z0-9]+$/);
    expect(config.db.logging).toBe(true);
    if (process.env.PERF_E2E_REDIS === '1') {
      expect(config.redis.host).toBe('127.0.0.1');
      expect(config.redis.port).not.toBe(6379);
      expect(config.redis.db).toBeGreaterThan(0);
      expect(config.security.requireSessionStore).toBe(true);
    } else {
      expect(config.redis.host).toBe('');
    }
    expect(config.captcha.enabled).toBe(false);
    console.log(
      'PERF CONFIG',
      JSON.stringify({ pool: config.db.connectionLimit, capacity: config.requestCapacity, redis: !!config.redis.host }),
    );
    app = await createTestApp();
    app.get(QueueConsumer).onModuleDestroy();
    await app.listen(0, '127.0.0.1');
    base = (await app.getUrl()) + '/api/';
    db = app.get(PrismaService);
    db.onQuery(({ query }) => {
      if (/^SELECT /i.test(query.trimStart())) selects++;
    });
  }, 60000);
  afterAll(async () => {
    await app?.close();
  });

  async function call(path: string, token?: string, body?: object, method = body ? 'POST' : 'GET') {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(token ? { authorization: 'Bearer ' + token } : {}),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    const raw = await res.text();
    const json = JSON.parse(raw);
    if (!res.ok || json.code !== 200)
      throw Error(path + ' HTTP ' + res.status + ' code ' + json.code + ' ' + json.message);
    return json.data;
  }

  it('两家企业同时读取资料、菜单、仪表盘、未读数及用户列表', async () => {
    const tenants = app.get(TenantsService);
    await tenants.setMode(true);
    const setup = async () => {
      const code = 'bench-' + randomUUID().slice(0, 8);
      const password = () => randomUUID().slice(0, 12) + 'Ab7';
      const initial = password(),
        next = password();
      await tenants.create({
        code,
        name: code,
        enabled: true,
        adminName: 'admin',
        password: initial,
        userLimit: 20,
        features: ['logs', 'notice', 'files', 'dict', 'config'],
      });
      const login = (pwd: string) =>
        call('auth/login', undefined, { username: 'admin', password: pwd, tenantCode: code });
      const first = await login(initial);
      await call('profile/password', first.accessToken, { oldPassword: initial, newPassword: next }, 'PUT');
      return async () => {
        const result = await login(next);
        return { code, token: result.accessToken as string, id: result.user.id as number };
      };
    };
    const signIn = await Promise.all([setup(), setup()]);
    await delay(1050);
    const companies = await Promise.all(signIn.map((fn) => fn()));
    const routes = [
      'auth/profile',
      'auth/menus',
      'dashboard/overview',
      'dashboard/trends?days=7',
      'notices/unread-count',
      'users?page=1&pageSize=10',
    ];
    const one = async (i: number) => {
      const company = companies[i % companies.length]!;
      const path = routes[Math.floor(i / companies.length) % routes.length]!;
      const start = performance.now();
      const result = await call(path, company.token);
      if (path === 'auth/profile') {
        expect(result.tenant.code).toBe(company.code);
        expect(result.user.id).toBe(company.id);
      } else if (path.startsWith('users')) {
        expect(result.list.map((user: { id: number }) => user.id)).toEqual([company.id]);
      } else if (path === 'auth/menus') {
        expect(result.some((row: { path: string }) => row.path === '/home')).toBe(true);
      } else if (path === 'dashboard/overview') {
        expect(result.stats?.userTotal).toBe(1);
      } else if (path.startsWith('dashboard/trends')) {
        expect(result.logins?.dates).toHaveLength(7);
      }
      return performance.now() - start;
    };
    for (let i = 0; i < routes.length * companies.length; i++) await one(i);
    async function measure(workload: string, request: (i: number) => Promise<number>) {
      const concurrency = 24;
      for (let round = 0; round < 3; round++) {
        const times: number[] = [];
        let next = 0;
        selects = 0;
        const start = performance.now();
        const results = await Promise.allSettled(
          Array.from({ length: concurrency }, async () => {
            while (next < 240) times.push(await request(next++));
          }),
        );
        const elapsed = performance.now() - start;
        const failed = results.find((r) => r.status === 'rejected');
        if (failed?.status === 'rejected') throw failed.reason;
        times.sort((a, b) => a - b);
        const percentile = (p: number) => Math.round(times[Math.ceil(times.length * p) - 1]!);
        console.log(
          'PERF',
          JSON.stringify({
            workload,
            round,
            requests: times.length,
            concurrency,
            selects,
            rps: Math.round((times.length * 1000) / elapsed),
            p50: percentile(0.5),
            p95: percentile(0.95),
            p99: percentile(0.99),
          }),
        );
        expect(times).toHaveLength(240);
        expect(selects).toBeGreaterThan(0);
      }
    }
    await measure('mixed', one);

    // 再用 24 个独立账号并发请求，覆盖同名但不同企业、同企业不同角色的情况。
    const setting = await db.tenantSetting.findUniqueOrThrow({ where: { id: 1 } });
    const actors: Array<{ code: string; id: number; token: string; role: string }> = [];
    for (const { code } of companies) {
      const row = await db.tenant.findUniqueOrThrow({ where: { code } });
      const password = randomUUID().slice(0, 10) + 'Az7';
      const hashed = await hashPassword(password);
      const users = await withinTenant(tenantScope(row, setting.version), async () => {
        const dept = await db.dept.findFirstOrThrow();
        const roles = await db.role.findMany();
        await db.user.createMany({
          data: Array.from({ length: 12 }, (_, i) => ({
            username: 'bench' + i,
            nickname: '测试' + i,
            password: hashed,
            deptId: dept.id,
          })),
        });
        const list = await db.user.findMany({ where: { username: { startsWith: 'bench' } }, orderBy: { id: 'asc' } });
        await db.userRole.createMany({
          data: list.map((user, i) => ({
            userId: user.id,
            roleId: roles.find((r) => r.roleCode === (i % 2 ? 'staff' : TENANT_ADMIN))!.id,
          })),
        });
        return list;
      });
      for (const [i, user] of users.entries()) {
        const login = await call('auth/login', undefined, { tenantCode: code, username: user.username, password });
        actors.push({ code, id: Number(user.id), token: login.accessToken, role: i % 2 ? 'staff' : TENANT_ADMIN });
      }
    }
    expect(actors).toHaveLength(24);
    await measure('distinct', async (i) => {
      const actor = actors[i % actors.length]!;
      const start = performance.now();
      const profile = await call('auth/profile', actor.token);
      expect(profile.tenant.code).toBe(actor.code);
      expect(profile.user.id).toBe(actor.id);
      expect(profile.roles).toEqual([actor.role]);
      expect(profile.permissions).not.toContain('*');
      expect(profile.permissions.includes('system:user:list')).toBe(actor.role === TENANT_ADMIN);
      return performance.now() - start;
    });
  }, 120000);

  it('并发入队只有同一幂等键才合并，多个消费者只执行一次', async () => {
    const queue = app.get(QueueService);
    expect(await db.queueJob.count({ where: { status: { in: ['running', 'pending'] } } })).toBe(0);
    const key = randomUUID();
    const calls: number[] = [];
    const type = 'test.perf';
    queue.registerHandler(type, async (_, ctx) => {
      calls.push(ctx.jobId);
      await delay(2);
    });
    const submit = (idemKey?: string) => queue.enqueue({ type, title: '队列回归', payload: {}, idemKey });
    const same = await Promise.allSettled(Array.from({ length: 12 }, () => submit(key)));
    const independent = await Promise.allSettled(Array.from({ length: 6 }, () => submit()));
    const ids = (items: typeof same) => items.flatMap((x) => (x.status === 'fulfilled' ? [x.value.id] : []));
    console.log('QUEUE', JSON.stringify({ sameOk: ids(same).length, independentOk: ids(independent).length }));
    expect(ids(same)).toHaveLength(12);
    expect(new Set(ids(same)).size).toBe(1);
    expect(new Set(ids(independent)).size).toBe(6);
    const expected = new Set([...ids(same), ...ids(independent)]);
    const results = await Promise.all(Array.from({ length: 3 }, () => queue.consumeDue()));
    // 单批上限为 5，第一轮消费者可能看到完全相同的候选集。
    results.push(await queue.consumeDue());
    expect(new Set(calls)).toEqual(expected);
    expect(calls).toHaveLength(expected.size);
    expect(results.reduce((n, r) => n + r.processed, 0)).toBe(expected.size);
  }, 30000);
});
