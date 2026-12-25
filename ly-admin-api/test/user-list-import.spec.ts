import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUserContext } from '../src/common/types.js';
import { comparePassword } from '../src/common/utils/utils.js';
import { OperationLogService } from '../src/common/log/operation-log.service.js';
import { ImportUserListDto } from '../src/modules/users/dto/users.dto.js';
import { UserListImportService } from '../src/modules/users/user-list-import.service.js';
import { UsersImportService } from '../src/modules/users/users-import.service.js';

const operator = {
  userId: 7,
  username: 'operator',
  roles: ['admin'],
  permissions: ['system:user:add', 'system:user:assignRole'],
  deptId: 12,
  deptName: null,
  status: 1,
} satisfies AuthUserContext;

const input = { userRoster: '张三\n李四', deptId: 12, roleIds: [2, 4], password: 'Demo_2638' };

function setup() {
  const tx = {
    user: { createMany: vi.fn(), findMany: vi.fn().mockResolvedValue([{ id: 101n }, { id: 102n }]) },
    userRole: { createMany: vi.fn() },
    role: { findMany: vi.fn().mockResolvedValue([{ roleCode: 'business' }, { roleCode: 'support' }]) },
    dept: { findUnique: vi.fn().mockResolvedValue({ status: 1 }) },
  };
  const db = {
    ...tx,
    user: { findMany: vi.fn().mockResolvedValue([]) },
    $transaction: vi.fn(async (work) => work(tx)),
  };
  const cache = { invalidate: vi.fn() };
  const scope = { getDataScope: vi.fn().mockResolvedValue({ mode: 'all' }) };
  const service = new UserListImportService(db as never, cache as never, scope as never);
  return { service, db, tx, cache, scope };
}

describe('粘贴用户名单', () => {
  it('保留原行号，跳过重复、占用、格式和密码冲突，给实际新增用户统一分配岗位和角色', async () => {
    const { service, db, tx, cache } = setup();
    db.user.findMany.mockResolvedValue([{ username: '王五' }]);
    const userRoster = '\r\n  张三  \r\n李小明\n张三\n\n王五\n??\ndemo\n姓名\t多余列\n';
    const result = await service.importList({ ...input, userRoster }, operator);
    expect(result).toEqual({
      total: 7,
      created: 2,
      failed: [
        { line: 4, username: '张三', message: '与第 2 行的姓名重复' },
        { line: 6, username: '王五', message: '账号已存在' },
        { line: 7, username: '??', message: expect.stringContaining('姓名') },
        { line: 8, username: 'demo', message: '密码不能包含登录账号' },
        { line: 9, username: '姓名\t多余列', message: expect.stringContaining('每行') },
      ],
    });
    const [{ data }] = tx.user.createMany.mock.calls[0];
    expect(data).toMatchObject([
      { username: '张三', nickname: '张三', deptId: 12n, status: 1, mustChangePassword: 1 },
      { username: '李小明', nickname: '李小明', deptId: 12n, status: 1, mustChangePassword: 1 },
    ]);
    expect(data[0].password).not.toBe(data[1].password);
    for (const row of data) expect(await comparePassword(input.password, row.password)).toBe(true);
    expect(tx.userRole.createMany).toHaveBeenCalledWith({
      data: [
        { userId: 101n, roleId: 2n },
        { userId: 101n, roleId: 4n },
        { userId: 102n, roleId: 2n },
        { userId: 102n, roleId: 4n },
      ],
    });
    expect(cache.invalidate).toHaveBeenCalledOnce();
    expect(JSON.stringify(result)).not.toContain(input.password);
  });

  it('保留姓名中的间隔点与空格，过长姓名不截断建号', async () => {
    const { service, tx } = setup();
    const result = await service.importList(
      { ...input, userRoster: ['阿依·古丽', 'Mary Ann', '张'.repeat(51)].join('\n') },
      operator,
    );
    expect(result.failed).toMatchObject([{ line: 3, message: '姓名不能超过 50 个字符' }]);
    expect(tx.user.createMany.mock.calls[0][0].data).toMatchObject([
      { username: '阿依·古丽', nickname: '阿依·古丽' },
      { username: 'Mary Ann', nickname: 'Mary Ann' },
    ]);
  });

  it('全部跳过时不写入、不影响原来账号的角色或密码', async () => {
    const { service, db, cache } = setup();
    db.user.findMany.mockResolvedValue([{ username: '张三' }]);
    const result = await service.importList({ ...input, userRoster: '张三\n张三\n???' }, operator);
    expect(result.created).toBe(0);
    expect(result.failed.map((row) => row.line)).toEqual([1, 2, 3]);
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(cache.invalidate).not.toHaveBeenCalled();
  });

  it('并发占用账号时，回滚并只为剩余的新账号赋权', async () => {
    const { service, db, tx } = setup();
    db.user.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([{ username: '张三' }]);
    tx.user.createMany.mockRejectedValueOnce(Object.assign(new Error('conflict'), { code: 'P2002' }));
    tx.user.findMany.mockResolvedValue([{ id: 202n }]);
    const result = await service.importList(input, operator);
    expect(result).toEqual({ total: 2, created: 1, failed: [{ line: 1, username: '张三', message: '账号已存在' }] });
    expect(tx.user.createMany.mock.calls[1][0].data).toMatchObject([{ username: '李四', nickname: '李四' }]);
    expect(tx.userRole.createMany).toHaveBeenCalledOnce();
    expect(tx.userRole.createMany.mock.calls[0][0].data).toEqual([
      { userId: 202n, roleId: 2n },
      { userId: 202n, roleId: 4n },
    ]);
  });

  it('共用设置无效时整次拒绝，名单不写入', async () => {
    const { service, db, scope } = setup();
    await expect(service.importList(input, { ...operator, permissions: ['system:user:add'] })).rejects.toMatchObject({
      code: 403,
    });
    scope.getDataScope.mockResolvedValueOnce({ mode: 'dept', deptIds: [99] });
    await expect(service.importList(input, operator)).rejects.toThrow('管理范围');
    db.dept.findUnique.mockResolvedValueOnce({ status: 0 });
    await expect(service.importList(input, operator)).rejects.toThrow('岗位');
    db.role.findMany.mockResolvedValueOnce([]);
    await expect(service.importList(input, operator)).rejects.toThrow('角色不存在');
    db.role.findMany.mockResolvedValueOnce([{ roleCode: 'super_admin' }, { roleCode: 'support' }]);
    await expect(service.importList(input, operator)).rejects.toThrow('超级管理员');
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('空白名单和超过 500 个非空行直接拒绝', async () => {
    const { service, db } = setup();
    await expect(service.importList({ ...input, userRoster: ' \r\n ' }, operator)).rejects.toThrow('名单');
    await expect(service.importList({ ...input, userRoster: 'alpha\n'.repeat(501) }, operator)).rejects.toThrow('500');
    expect(db.user.findMany).not.toHaveBeenCalled();
  });

  it('拒绝非法角色、部门和弱密码，保留空行并脱敏操作日志', async () => {
    for (const change of [
      { roleIds: [] },
      { roleIds: [-1] },
      { roleIds: [1, 1] },
      { roleIds: [1.5] },
      { deptId: -1 },
      { password: '123' },
    ]) {
      expect(await validate(plainToInstance(ImportUserListDto, { ...input, ...change }))).not.toHaveLength(0);
    }
    const dto = plainToInstance(ImportUserListDto, { ...input, userRoster: '\nabc' });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.userRoster).toBe('\nabc');
    expect(JSON.parse(OperationLogService.serializeParams(input)!)).toEqual({
      ...input,
      userRoster: '***',
      password: '***',
    });
  });

  it('原有 CSV 导入仍然是全成功或全不写', async () => {
    const { db, cache } = setup();
    const csv = new UsersImportService(db as never, cache as never);
    const result = await csv.importUsers('账号,昵称,密码\nalpha,张三,Demo_2638\nab,李四,Demo_2638');
    expect(result).toMatchObject({ total: 2, created: 0, failed: [{ line: 3, username: 'ab' }] });
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});
