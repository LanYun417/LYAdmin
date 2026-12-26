import { withinTenant } from '../src/common/tenant/tenant-context.js';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createTestApp } from './setup-app.js';
import { config } from '../src/common/config/config.js';
import { currentTotpCode } from './totp-fixture.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { hashPassword } from '../src/common/utils/utils.js';
import { HttpLogQueueService } from '../src/common/log/http-log-queue.service.js';
import { LogRetentionService } from '../src/common/log/log-retention.service.js';

// 会切换整个实例的多租户模式，限定为本机专用的可丢弃测试库。
describe.runIf(process.env.TENANT_E2E === '1')('多租户真实接口', () => {
  it('公司独立开通、改密、同名员工导入、文件、配额与会话失效', async () => {
    expect(config.db.host).toBe('localhost');
    expect(config.db.name).toMatch(/^ly_admin_tenant_test_[a-z0-9]+$/);
    expect(config.redis.host).toBe('');
    expect(config.captcha.enabled).toBe(false);
    expect(config.log.retentionEnabled).toBe(true);
    expect(config.mfa.enabled).toBe(true);
    const app = await createTestApp({ serveStatic: true });
    const api = request(app.getHttpServer());
    const db = app.get(PrismaService);
    const ok = async (req: request.Test) => {
      const res = await req;
      expect(res.body.code, req.method + ' ' + req.url + ' ' + res.body.message).toBe(200);
      return res.body.data;
    };
    const get = (url: string, token: string) => api.get('/api/' + url).auth(token, { type: 'bearer' });
    const post = (url: string, token: string) => api.post('/api/' + url).auth(token, { type: 'bearer' });
    const put = (url: string, token: string) => api.put('/api/' + url).auth(token, { type: 'bearer' });
    const original = (await ok(api.get('/api/auth/tenant-mode'))).enabled;
    const root = await db.user.findFirstOrThrow({ where: { username: 'admin' } });
    const fresh = () => randomUUID().slice(0, 12) + 'Aa2';
    const rootPassword = fresh();
    await db.user.update({
      where: { id: root.id },
      data: { password: await hashPassword(rootPassword), mustChangePassword: 0 },
    });
    const loginRoot = () => ok(api.post('/api/auth/login').send({ username: 'admin', password: rootPassword }));
    let platform = (await loginRoot()).accessToken;
    const mode = (enabled: boolean) => ok(put('tenants/mode', platform).send({ enabled }));
    try {
      await mode(false);
      expect((await put('tenants/mode', platform).send({ enabled: 'false' })).body.code).toBe(400);
      expect((await ok(api.get('/api/auth/tenant-mode'))).enabled).toBe(false);
      await mode(true);
      const open = async () => {
        const code = 'org-' + randomUUID().slice(0, 8);
        const password = fresh();
        const next = fresh();
        const settings = {
          name: code,
          enabled: true,
          userLimit: 2,
          features: ['logs', 'files', 'dict', 'config', 'notice'],
        };
        const row = await ok(post('tenants', platform).send({ ...settings, code, adminName: 'admin', password }));
        const login = (pwd: string) =>
          ok(
            api
              .post('/api/auth/login')
              .set('User-Agent', code)
              .send({ tenantCode: code, username: 'admin', password: pwd }),
          );
        const first = await login(password);
        expect(first.mustChangePassword).toBe(true);
        expect((await get('users', first.accessToken)).body.code).toBe(403);
        await ok(put('profile/password', first.accessToken).send({ oldPassword: password, newPassword: next }));
        return { row, settings, login: () => login(next), password: next };
      };
      const [a, b] = await Promise.all([open(), open()]);
      await new Promise((resolve) => setTimeout(resolve, 1100));
      const [left, right] = await Promise.all([a.login(), b.login()]);
      const A = left.accessToken,
        B = right.accessToken;
      expect((await get('tenants', A)).body.code).toBe(403);
      expect((await get('users/' + right.user.id, A)).body.code).toBe(404);
      const profile = await get('auth/profile', A);
      expect(profile.body.data.tenant.code).toBe(a.row.code);
      expect(profile.body.data.user).toMatchObject({
        id: left.user.id,
        username: left.user.username,
        deptName: left.user.deptName,
      });
      expect(profile.body.data.mustChangePassword).toBe(false);
      const cookie = profile.headers['set-cookie'][0].split(';')[0];
      const paths = (await ok(get('auth/menus', A))).map((m: { path: string }) => m.path);
      expect(paths).toContain('/system');
      expect(paths).not.toContain('/tenants');
      await ok(get('menus/tree', A));
      await ok(get('profile', A));
      const overview = await ok(get('dashboard/overview', A));
      expect(overview.stats).toEqual(await ok(get('dashboard/stats', A)));
      expect(overview.roles).toEqual(await ok(get('dashboard/role-user-count', A)));
      expect(overview.distribution).toEqual(await ok(get('dashboard/operation-distribution', A)));
      const trends = await ok(get('dashboard/trends?days=7', A));
      expect(trends.logins).toEqual(await ok(get('dashboard/login-trend?days=7', A)));
      expect(trends.active).toEqual(await ok(get('dashboard/active-user-trend?days=7', A)));
      expect(trends.requests).toEqual(await ok(get('dashboard/request-trend?days=7', A)));
      await ok(get('configs', A));
      // 文件日志为平台资源。企业仍可调整自己的入库条数，不能创建或修改平台文件配额。
      const fileQuery = 'configs?configKey=sys.log.file.';
      const platformLimits = await ok(get(fileQuery, platform));
      expect(platformLimits.total).toBe(2);
      type FileLimit = { id: number; configName: string; configKey: string; configValue: string; remark: string };
      const limitsList: FileLimit[] = platformLimits.list;
      const single = limitsList.find((item) => item.configKey === 'sys.log.file.maxSizeMiB')!;
      const total = limitsList.find((item) => item.configKey === 'sys.log.file.totalMaxSizeMiB')!;
      const saveLimit = (token: string, item: FileLimit, value: number) =>
        put('configs/' + item.id, token).send({
          configName: item.configName,
          configValue: String(value),
          previousValue: item.configValue,
          remark: item.remark,
        });
      expect((await ok(get(fileQuery, A))).total).toBe(0);
      expect((await saveLimit(A, total, 4096)).body.code).toBe(404);
      expect(
        (
          await post('configs', B).send({
            configKey: single.configKey.toUpperCase(),
            configName: '重复键',
            configValue: '1',
          })
        ).body.code,
      ).toBe(409);
      const base = Number(total.configValue);
      expect((await saveLimit(platform, single, base + 1)).body.code).toBe(400);
      // 两个窗口同时调高单文件上限、调低总容量。单独看均合法，但不能一起提交。
      const expanded = await ok(saveLimit(platform, total, base + 3));
      try {
        const [up, down] = await Promise.all([
          saveLimit(platform, single, base + 2),
          saveLimit(platform, expanded, base + 1),
        ]);
        expect([up.body.code, down.body.code].sort((x, y) => x - y)).toEqual([200, 400]);
        const stale = up.body.code === 200 ? single : expanded;
        expect((await saveLimit(platform, stale, base)).body.code).toBe(409);
      } finally {
        const current: FileLimit[] = (await ok(get(fileQuery, platform))).list;
        await ok(
          saveLimit(
            platform,
            current.find((item) => item.id === single.id)!,
            Number(single.configValue),
          ),
        );
        await ok(
          saveLimit(
            platform,
            current.find((item) => item.id === total.id)!,
            base,
          ),
        );
      }
      await ok(get('dict/types', A));
      const refreshed = await ok(api.post('/api/auth/refresh').send({ refreshToken: left.refreshToken }));
      expect((await ok(get('auth/profile', refreshed.accessToken))).tenant.code).toBe(a.row.code);
      const roster = async (token: string) => {
        const roles = await ok(get('roles/all', token));
        const staff = roles.find((role: { roleCode: string }) => role.roleCode === 'staff');
        const body = { userRoster: '张三\n张三', password: fresh(), deptId: 0, roleIds: [staff.id] };
        const result = await ok(post('users/import/list', token).send(body));
        expect(result.created).toBe(1);
        expect(result.failed).toHaveLength(1);
        expect((await ok(get('users', token))).total).toBe(2);
        expect((await post('users/import/list', token).send({ ...body, userRoster: '王五' })).body.code).toBe(409);
      };
      await Promise.all([roster(A), roster(B)]);
      // 两个企业保留同名管理员和员工，分别用不同标记产生真实 HTTP、登录与操作记录。
      await Promise.all(
        [
          [A, a.row.code],
          [B, b.row.code],
        ].map(([token, code]) =>
          ok(post('roles', token).set('User-Agent', code).send({ roleName: code, roleCode: 'regional' })),
        ),
      );
      await app.get(HttpLogQueueService).flush();
      expect((await ok(get('logs/login', A))).total).toBe(2);
      expect((await ok(get('logs/login', B))).total).toBe(2);
      expect((await ok(get('logs/http', A))).total).toBeGreaterThan(0);
      expect((await ok(get('logs/operation', B))).total).toBeGreaterThan(0);
      const csv = async (url: string, token: string) => {
        const res = await get(url, token)
          .buffer(true)
          .parse((stream, done) => {
            const chunks: Buffer[] = [];
            stream.on('data', (chunk: Buffer) => chunks.push(chunk));
            stream.on('end', () => done(null, Buffer.concat(chunks).toString('utf8')));
          })
          .expect(200);
        expect(res.headers['content-type']).toContain('text/csv');
        return String(res.body);
      };
      const verifyCompanyLogs = async (token: string, own: string, other: string) => {
        for (const type of ['login', 'operation', 'http']) {
          const page = await ok(get('logs/' + type + '?pageSize=100', token));
          expect(JSON.stringify(page.list)).toContain(own);
          expect(JSON.stringify(page.list)).not.toContain(other);
          const direct = await csv('logs/' + type + '/export', token);
          expect(direct).toContain(own);
          expect(direct).not.toContain(other);
        }
        const events = (await ok(get('logs/http?pageSize=100', token))).list as Array<{
          id: number;
          url: string;
          userAgent: string;
        }>;
        const auth = events.find((e) => e.url === '/api/auth/login')!;
        const detail = await ok(get('logs/http/detail/' + auth.id, token));
        expect(detail.userAgent).toBe(own);
        expect(detail.reqBody).toBeNull();
        expect(detail.resBody).toBeNull();
        const task = await ok(post('export-tasks', token).send({ module: 'http-log' }));
        await vi.waitFor(
          async () => {
            const tasks = await ok(get('export-tasks', token));
            expect(tasks.total).toBe(1);
            expect(tasks.list[0].id).toBe(task.id);
            expect(tasks.list[0].downloadable).toBe(true);
          },
          { timeout: 5000, interval: 100 },
        );
        const download = await csv('export-tasks/' + task.id + '/download', token);
        expect(download).toContain(own);
        expect(download).not.toContain(other);
        await ok(api.delete('/api/export-tasks/' + task.id).auth(token, { type: 'bearer' }));
        return auth.id;
      };
      const [logA, logB] = await Promise.all([
        verifyCompanyLogs(A, a.row.code, b.row.code),
        verifyCompanyLogs(B, b.row.code, a.row.code),
      ]);
      // 相同时间戳、相同筛选前缀，验证深分页取主键和回表两步均保持企业边界与原排序。
      const deepPage = async (token: string, company: typeof a) => {
        const { code, id } = company.row;
        const scope = { id: BigInt(id), name: code, code, features: ['logs'], epoch: 'fixture' };
        const at = new Date();
        const rows = Array.from({ length: 1003 }, (_, i) => ({ username: 'pagefixture-' + code + '-' + i }));
        await withinTenant(scope, async () => {
          await db.loginLog.createMany({ data: rows.map((row) => ({ ...row, loginAt: at, status: 1 })) });
          await db.operationLog.createMany({
            data: rows.map((row) => ({
              ...row,
              module: 'fixture',
              action: 'read',
              method: 'GET',
              url: '/fixture',
              result: 1,
              createdAt: at,
            })),
          });
          await db.httpLog.createMany({
            data: rows.map((row) => ({
              ...row,
              method: 'GET',
              url: '/fixture',
              statusCode: 200,
              time: at,
            })),
          });
        });
        try {
          for (const type of ['login', 'operation', 'http']) {
            const path = 'logs/' + type + '?username=pagefixture&pageSize=20&page=';
            const last = await ok(get(path + '51', token));
            expect(last.total).toBe(1003);
            expect(last.list.map((row: { username: string }) => row.username)).toEqual(
              [2, 1, 0].map((i) => rows[i].username),
            );
            expect((await ok(get(path + '52', token))).list).toEqual([]);
          }
        } finally {
          await withinTenant(scope, async () => {
            const where = { username: { startsWith: 'pagefixture-' + code + '-' } };
            await db.httpLog.deleteMany({ where });
            await db.operationLog.deleteMany({ where });
            await db.loginLog.deleteMany({ where });
          });
        }
      };
      await Promise.all([deepPage(A, a), deepPage(B, b)]);
      await ok(api.delete('/api/logs/http').auth(A, { type: 'bearer' }));
      expect((await get('logs/http/detail/' + logA, A)).body.code).toBe(404);
      expect((await ok(get('logs/http/detail/' + logB, B))).userAgent).toBe(b.row.code);
      const aLogin = await ok(get('logs/login', A));
      const bLogin = await ok(get('logs/login', B));
      const limits = await ok(get('configs?configKey=sys.log.login.maxRows', A));
      const limit = limits.list.find((row: { configKey: string }) => row.configKey === 'sys.log.login.maxRows');
      await ok(put('configs/' + limit.id, A).send({ configName: limit.configName, configValue: '1' }));
      await app.get(LogRetentionService).flush();
      expect((await ok(get('logs/login', A))).list).toEqual([aLogin.list[0]]);
      expect((await ok(get('logs/login', B))).list).toEqual(bLogin.list);
      // 以同一企业的浏览器模式登录，验证正式响应不返回令牌，刷新后仍保留租户归属。
      const client = request.agent(app.getHttpServer());
      const loginWeb = await client
        .post('/api/auth/login')
        .set('User-Agent', a.row.code)
        .set('X-Ly-Session', 'start')
        .send({ tenantCode: a.row.code, username: 'admin', password: a.password });
      expect(loginWeb.headers['cache-control']).toContain('no-store');
      expect(loginWeb.body.data).toMatchObject({ sessionKey: expect.any(String) });
      expect(loginWeb.body.data).not.toHaveProperty('accessToken');
      expect(loginWeb.body.data).not.toHaveProperty('refreshToken');
      const cookies = loginWeb.headers['set-cookie'] as unknown as string[];
      expect(cookies).toHaveLength(2);
      expect(cookies.every((item) => item.includes('HttpOnly') && item.includes('SameSite=Strict'))).toBe(true);
      expect(cookies.some((item) => item.includes('Path=/api/auth/refresh;'))).toBe(true);
      const key = loginWeb.body.data.sessionKey;
      const webProfile = () => client.get('/api/auth/profile').set('X-Ly-Session', key);
      expect((await ok(webProfile())).tenant.code).toBe(a.row.code);
      expect(await ok(client.post('/api/auth/refresh').set('X-Ly-Session', key).send({}))).toEqual({ sessionKey: key });
      expect((await ok(webProfile())).user.id).toBe(left.user.id);
      await ok(client.post('/api/auth/logout').set('X-Ly-Session', key));
      expect((await webProfile()).body.code).toBe(401);

      expect((await put('tenants/' + a.row.id, platform).send({ ...a.settings, userLimit: 1 })).body.code).toBe(409);
      const [file] = await ok(post('files/upload', A).attach('file', Buffer.from(randomUUID()), 'test.txt'));
      expect(file.fileUrl).toContain('/companies/' + a.row.id + '/');
      expect((await api.get(file.fileUrl)).status).toBe(401);
      expect((await api.get(file.fileUrl).auth(B, { type: 'bearer' })).status).toBe(403);
      expect((await api.get(file.fileUrl).set('Cookie', cookie)).status).toBe(200);
      await ok(put('tenants/' + b.row.id, platform).send({ ...b.settings, enabled: false }));
      expect((await get('auth/profile', B)).body.code).toBe(401);
      await ok(
        put('tenants/' + b.row.id, platform).send({
          ...b.settings,
          expiresAt: new Date(Date.now() - 60000).toISOString(),
        }),
      );
      expect(
        (await api.post('/api/auth/login').send({ tenantCode: b.row.code, username: 'admin', password: fresh() })).body
          .code,
      ).toBe(400);
      await ok(put('tenants/' + b.row.id, platform).send({ ...b.settings, features: [], userLimit: 3 }));
      const restricted = (await b.login()).accessToken;
      expect((await get('logs/http', restricted)).body.code).toBe(403);
      expect((await get('configs', restricted)).body.code).toBe(403);
      const competing = await Promise.all(
        ['employee1', 'employee2'].map((username) =>
          post('users', restricted).send({ username, nickname: username, password: fresh(), deptId: 0, roleIds: [] }),
        ),
      );
      expect(competing.map((res) => Number(res.body.code)).sort((a, b) => a - b)).toEqual([200, 409]);
      expect((await ok(get('users', restricted))).total).toBe(3);
      await ok(get('auth/profile', A));
      await mode(false);
      expect((await get('auth/profile', A)).body.code).toBe(401);
      expect((await api.get(file.fileUrl).set('Cookie', cookie)).status).toBe(401);
      await mode(true);
      expect((await get('auth/profile', A)).body.code).toBe(401);
      expect((await api.post('/api/auth/refresh').send({ refreshToken: left.refreshToken })).body.code).toBe(401);
      expect((await ok(get('users', (await a.login()).accessToken))).total).toBe(2);
      await ok(put('tenants/' + a.row.id, platform).send({ ...a.settings, features: [] }));
      expect((await api.get(file.fileUrl).auth((await a.login()).accessToken, { type: 'bearer' })).status).toBe(403);
      await ok(get('auth/profile', platform));
      const enroll = async (token: string, password: string) => {
        const setup = await ok(post('mfa/setup', token).send({ password }));
        const codes = await ok(post('mfa/enable', token).send({ code: currentTotpCode(setup.secret) }));
        expect(codes).toHaveLength(10);
        return setup.secret as string;
      };
      const verify = async (challenge: { mfaRequired: boolean; mfaToken: string }, secret: string) => {
        expect(challenge.mfaRequired).toBe(true);
        return ok(
          api.post('/api/auth/mfa/verify').send({ mfaToken: challenge.mfaToken, code: currentTotpCode(secret) }),
        );
      };
      const adminPolicy = (enabled: boolean) => ok(put('tenants/admin-mfa', platform).send({ enabled }));
      expect((await put('tenants/admin-mfa', platform).send({ enabled: true })).body.code).toBe(403);
      const platformSecret = await enroll(platform, rootPassword);
      const verified = await verify(await loginRoot(), platformSecret);
      await app.get(HttpLogQueueService).flush();
      const sensitiveLogs = await db.httpLog.findMany({
        where: { url: { in: ['/api/mfa/setup', '/api/mfa/enable', '/api/auth/mfa/verify'] } },
        select: { reqBody: true, resBody: true },
      });
      expect(sensitiveLogs.length).toBeGreaterThanOrEqual(2);
      expect(sensitiveLogs.every((row) => row.reqBody === null && row.resBody === null)).toBe(true);
      platform = (await ok(api.post('/api/auth/refresh').send({ refreshToken: verified.refreshToken }))).accessToken;
      const companyAdmin = (await a.login()).accessToken;
      await adminPolicy(true);
      try {
        expect((await ok(get('auth/profile', companyAdmin))).needsMfa).toBe(true);
        expect((await get('users', companyAdmin)).body.code).toBe(403);
        const orgSecret = await enroll(companyAdmin, a.password);
        const authorized = await verify(await a.login(), orgSecret);
        expect((await ok(get('auth/profile', authorized.accessToken))).needsMfa).toBe(false);
        await ok(get('users', authorized.accessToken));
        expect((await post('mfa/disable', authorized.accessToken).send({ password: a.password })).body.code).toBe(403);
      } finally {
        await adminPolicy(false);
        await ok(post('mfa/disable', platform).send({ password: rootPassword }));
      }
    } finally {
      try {
        await mode(original);
      } finally {
        await app.close();
      }
    }
  }, 60000);
});
