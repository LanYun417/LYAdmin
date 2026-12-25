import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createTestApp } from './setup-app.js';
import { config } from '../src/common/config/config.js';
import { JwtService } from '../src/common/auth/jwt.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { hashPassword } from '../src/common/utils/utils.js';
import { HttpLogQueueService } from '../src/common/log/http-log-queue.service.js';

// 会切换整个实例的多租户模式，限定为本机专用的可丢弃测试库。
describe.runIf(process.env.TENANT_E2E === '1')('多租户真实接口', () => {
  it('公司独立开通、改密、同名员工导入、文件、配额与会话失效', async () => {
    expect(config.db.host).toBe('localhost');
    expect(config.db.name).toMatch(/^ly_admin_tenant_test_[a-z0-9]+$/);
    expect(config.redis.host).toBe('');
    expect(config.captcha.enabled).toBe(false);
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
    if (root.mustChangePassword)
      await db.user.update({
        where: { id: root.id },
        data: { password: await hashPassword(randomUUID()), mustChangePassword: 0 },
      });
    const platform = await app.get(JwtService).signAccessToken({ userId: Number(root.id), username: root.username });
    const mode = (enabled: boolean) => ok(put('tenants/mode', platform).send({ enabled }));
    const fresh = () => randomUUID().slice(0, 12) + 'Aa2';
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
          ok(api.post('/api/auth/login').send({ tenantCode: code, username: 'admin', password: pwd }));
        const first = await login(password);
        expect(first.mustChangePassword).toBe(true);
        expect((await get('users', first.accessToken)).body.code).toBe(403);
        await ok(put('profile/password', first.accessToken).send({ oldPassword: password, newPassword: next }));
        return { row, settings, login: () => login(next) };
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
      const cookie = profile.headers['set-cookie'][0].split(';')[0];
      const paths = (await ok(get('auth/menus', A))).map((m: { path: string }) => m.path);
      expect(paths).toContain('/system');
      expect(paths).not.toContain('/tenants');
      await ok(get('menus/tree', A));
      await ok(get('profile', A));
      await ok(get('dashboard/stats', A));
      await ok(get('dashboard/role-user-count', A));
      await ok(get('configs', A));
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
      await app.get(HttpLogQueueService).flush();
      expect((await ok(get('logs/login', A))).total).toBe(2);
      expect((await ok(get('logs/http', A))).total).toBeGreaterThan(0);
      expect((await ok(get('logs/operation', B))).total).toBeGreaterThan(0);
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
      expect(competing.map((res) => res.body.code).sort()).toEqual([200, 409]);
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
    } finally {
      try {
        await mode(original);
      } finally {
        await app.close();
      }
    }
  }, 60000);
});
