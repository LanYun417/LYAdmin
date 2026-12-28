/**
 * MCP Server 服务（JSON-RPC 2.0 over HTTP POST）。
 * 模块职责：把后台只读能力以 MCP tools 的形式暴露给 AI 客户端。
 *
 * 安全边界（按最高等级收紧）：
 * - 端点必须登录 + 具备 `system:mcp:use` 权限（controller 上声明）；
 * - 每个工具在执行前再次校验细粒度权限码（超管直通），无权限一律拒绝；
 * - 只提供只读工具，不暴露任何写操作；
 * - 工具白名单固定，未知工具直接拒绝；入参做类型/长度/上限校验；
 * - 只返回必要字段（不返回 password / 手机号 / 邮箱等敏感列）；
 * - 所有查询走 PrismaService，自动带当前租户范围；
 * - 错误只返回收敛后的描述，不泄露堆栈或内部细节。
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SUPER_ADMIN_ROLE } from '../../common/config/constants.js';
import type { AuthUserContext } from '../../common/types.js';

/** JSON-RPC 2.0 请求结构。 */
export interface JsonRpcRequest {
  jsonrpc?: unknown;
  id?: unknown;
  method?: unknown;
  params?: unknown;
}

/** JSON-RPC 错误码。 */
const ERR = {
  PARSE: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL: -32603,
  FORBIDDEN: -32003,
} as const;

/** 权限不足（工具级）。 */
class McpForbiddenError extends Error {}
/** 参数非法。 */
class McpInvalidParamsError extends Error {}

interface ToolDef {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  /** 调用该工具所需的权限码（超管直通） */
  permission?: string;
}

const MAX_PAGE_SIZE = 20;

function asInt(value: unknown, fallback: number, min: number, max: number): number {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new McpInvalidParamsError(`参数 ${String(value)} 非法，应为 ${min}~${max} 的整数`);
  }
  return num;
}

function asString(value: unknown, maxLen: number): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new McpInvalidParamsError('参数类型非法，应为字符串');
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLen) {
    throw new McpInvalidParamsError(`参数长度不能超过 ${maxLen}`);
  }
  return trimmed || undefined;
}

@Injectable()
export class McpService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly tools: ToolDef[] = [
    {
      name: 'get_overview',
      description: '获取当前空间的概览统计：用户数、角色数、菜单数。',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    },
    {
      name: 'list_users',
      description: '按关键字分页查询用户（只返回 id/账号/昵称/状态/创建时间）。',
      inputSchema: {
        type: 'object',
        properties: {
          keyword: { type: 'string', description: '账号或昵称关键字' },
          page: { type: 'integer', minimum: 1 },
          pageSize: { type: 'integer', minimum: 1, maximum: MAX_PAGE_SIZE },
        },
        additionalProperties: false,
      },
      permission: 'system:user:list',
    },
    {
      name: 'list_login_logs',
      description: '分页查询登录日志（只返回账号/IP/状态/结果/时间）。',
      inputSchema: {
        type: 'object',
        properties: {
          username: { type: 'string', description: '登录账号' },
          status: { type: 'integer', enum: [0, 1], description: '1 成功 / 0 失败' },
          page: { type: 'integer', minimum: 1 },
          pageSize: { type: 'integer', minimum: 1, maximum: MAX_PAGE_SIZE },
        },
        additionalProperties: false,
      },
      permission: 'log:login:list',
    },
    {
      name: 'list_task_logs',
      description: '最近 20 条定时任务执行记录（任务标识/状态/耗时/开始时间）。',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      permission: 'system:task:list',
    },
    {
      name: 'list_feature_flags',
      description: '列出当前空间的功能开关（标识/名称/状态）。',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      permission: 'system:feature:list',
    },
  ];

  /** 权限校验：超管直通，其余需命中权限码。 */
  private assertPermission(user: AuthUserContext, permission?: string): void {
    if (!permission) {
      return;
    }
    if (user.roles.includes(SUPER_ADMIN_ROLE)) {
      return;
    }
    if (!user.permissions.includes(permission)) {
      throw new McpForbiddenError('permission denied');
    }
  }

  /** 处理一条 JSON-RPC 请求，返回响应对象（通知类返回 null）。 */
  async handle(raw: JsonRpcRequest, user: AuthUserContext): Promise<Record<string, unknown> | null> {
    let id: string | number | null = null;
    if (raw && (typeof raw.id === 'string' || typeof raw.id === 'number')) {
      id = raw.id;
    }
    const fail = (code: number, message: string): Record<string, unknown> => ({
      jsonrpc: '2.0',
      id,
      error: { code, message },
    });
    const ok = (result: unknown): Record<string, unknown> => ({ jsonrpc: '2.0', id, result });

    if (!raw || raw.jsonrpc !== '2.0' || typeof raw.method !== 'string') {
      return fail(ERR.INVALID_REQUEST, 'Invalid Request');
    }
    const method = raw.method;

    try {
      if (method === 'initialize') {
        return ok({
          protocolVersion: '2025-06-18',
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'ly-admin-mcp', version: '1.0.0' },
        });
      }
      if (method === 'ping') {
        return ok({});
      }
      if (method.startsWith('notifications/')) {
        return null;
      }
      if (method === 'tools/list') {
        return ok({
          tools: this.tools.map((tool) => ({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema,
          })),
        });
      }
      if (method === 'tools/call') {
        const params = (raw.params ?? {}) as Record<string, unknown>;
        const name = typeof params.name === 'string' ? params.name : '';
        const tool = this.tools.find((entry) => entry.name === name);
        if (!tool) {
          return fail(ERR.INVALID_PARAMS, 'Unknown tool');
        }
        const args = (params.arguments ?? {}) as Record<string, unknown>;
        try {
          this.assertPermission(user, tool.permission);
          const data = await this.runTool(tool.name, args);
          return ok({
            content: [{ type: 'text', text: JSON.stringify(data) }],
            isError: false,
          });
        } catch (error) {
          const message =
            error instanceof McpForbiddenError
              ? 'permission denied'
              : error instanceof McpInvalidParamsError
                ? error.message
                : 'tool execution failed';
          return ok({ content: [{ type: 'text', text: message }], isError: true });
        }
      }
      return fail(ERR.METHOD_NOT_FOUND, 'Method not found');
    } catch {
      return fail(ERR.INTERNAL, 'Internal error');
    }
  }

  /** 执行具体工具（只读）。 */
  private async runTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    switch (name) {
      case 'get_overview': {
        const [users, roles, menus] = await Promise.all([
          this.prisma.user.count(),
          this.prisma.role.count(),
          this.prisma.menu.count(),
        ]);
        return { users, roles, menus };
      }
      case 'list_users': {
        const keyword = asString(args.keyword, 50);
        const page = asInt(args.page, 1, 1, 1000);
        const pageSize = asInt(args.pageSize, 10, 1, MAX_PAGE_SIZE);
        const where = keyword ? { OR: [{ username: { contains: keyword } }, { nickname: { contains: keyword } }] } : {};
        const [rows, total] = await Promise.all([
          this.prisma.user.findMany({
            where,
            orderBy: { id: 'asc' },
            skip: (page - 1) * pageSize,
            take: pageSize,
            select: { id: true, username: true, nickname: true, status: true, createdAt: true },
          }),
          this.prisma.user.count({ where }),
        ]);
        return {
          total,
          page,
          pageSize,
          list: rows.map((row) => ({ ...row, id: Number(row.id) })),
        };
      }
      case 'list_login_logs': {
        const username = asString(args.username, 50);
        let status: number | undefined;
        if (args.status !== undefined && args.status !== null && args.status !== '') {
          status = asInt(args.status, 0, 0, 1);
        }
        const page = asInt(args.page, 1, 1, 1000);
        const pageSize = asInt(args.pageSize, 10, 1, MAX_PAGE_SIZE);
        const where = {
          ...(username ? { username: { contains: username } } : {}),
          ...(status !== undefined ? { status } : {}),
        };
        const [rows, total] = await Promise.all([
          this.prisma.loginLog.findMany({
            where,
            orderBy: [{ loginAt: 'desc' }, { id: 'desc' }],
            skip: (page - 1) * pageSize,
            take: pageSize,
            select: { id: true, username: true, ip: true, status: true, message: true, loginAt: true },
          }),
          this.prisma.loginLog.count({ where }),
        ]);
        return {
          total,
          page,
          pageSize,
          list: rows.map((row) => ({ ...row, id: Number(row.id) })),
        };
      }
      case 'list_task_logs': {
        const rows = await this.prisma.taskLog.findMany({
          orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
          take: 20,
          select: {
            id: true,
            taskName: true,
            status: true,
            duration: true,
            startedAt: true,
            finishedAt: true,
            errorMessage: true,
          },
        });
        return { list: rows.map((row) => ({ ...row, id: Number(row.id) })) };
      }
      case 'list_feature_flags': {
        const rows = await this.prisma.featureFlag.findMany({
          orderBy: { id: 'asc' },
          select: { flagKey: true, name: true, enabled: true },
        });
        return { list: rows };
      }
      default:
        throw new McpInvalidParamsError('Unknown tool');
    }
  }
}
