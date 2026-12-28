/**
 * MCP Server 控制器。
 * 模块职责：对外暴露 MCP（Model Context Protocol）JSON-RPC 入口。
 *
 * 安全：必须登录且具备 `system:mcp:use` 权限；返回原始 JSON-RPC 体（不走统一包装）。
 */
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { RequirePermissions } from '../../common/auth/permission.guard.js';
import { CurrentUser } from '../../common/auth/auth.guard.js';
import { RawResponse } from '../../common/http/response.interceptor.js';
import { OperationLog } from '../../common/log/operation-log.decorator.js';
import type { AuthUserContext } from '../../common/types.js';
import { McpService, type JsonRpcRequest } from './mcp.service.js';

@Controller('mcp')
export class McpController {
  constructor(private readonly mcpService: McpService) {}

  /**
   * MCP JSON-RPC 端点（POST /api/mcp）。
   * 支持的 method：initialize / ping / notifications/* / tools/list / tools/call。
   */
  @Post()
  @HttpCode(200)
  @RawResponse()
  @RequirePermissions('system:mcp:use')
  @OperationLog('MCP', '调用工具')
  handle(@Body() body: JsonRpcRequest, @CurrentUser() user: AuthUserContext): Promise<Record<string, unknown> | null> {
    return this.mcpService.handle(body, user);
  }
}
