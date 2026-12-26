/**
 * 仪表盘控制器。
 * 模块职责：解析仪表盘请求参数、调用服务、返回数据（统一响应由全局拦截器包装）。
 *
 * 权限说明：所有接口均为「登录即可访问」，故不施加 `@RequirePermissions`（全局鉴权守卫仍生效）。
 */
import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';
import { TrendQueryDto } from './dto/dashboard.dto.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /** 首页概览，包含统计卡片、操作分布和各角色用户数。 */
  @Get('overview')
  overview() {
    return this.dashboardService.getOverview();
  }

  /** 首页指定天数的登录、请求和活跃用户趋势。 */
  @Get('trends')
  trends(@Query() query: TrendQueryDto) {
    return this.dashboardService.getTrends(query.days ?? 7);
  }

  /** 统计卡片。 */
  @Get('stats')
  stats(): Promise<unknown> {
    return this.dashboardService.getStats();
  }

  /** 登录趋势。 */
  @Get('login-trend')
  loginTrend(@Query() query: TrendQueryDto): Promise<unknown> {
    return this.dashboardService.getLoginTrend(query.days ?? 7);
  }

  /** 请求量 / 错误数趋势。 */
  @Get('request-trend')
  requestTrend(@Query() query: TrendQueryDto): Promise<unknown> {
    return this.dashboardService.getRequestTrend(query.days ?? 7);
  }

  /** 活跃用户趋势。 */
  @Get('active-user-trend')
  activeUserTrend(@Query() query: TrendQueryDto): Promise<unknown> {
    return this.dashboardService.getActiveUserTrend(query.days ?? 7);
  }

  /** 操作类型分布。 */
  @Get('operation-distribution')
  operationDistribution(): Promise<unknown> {
    return this.dashboardService.getOperationDistribution();
  }

  /** 各角色用户数。 */
  @Get('role-user-count')
  roleUserCount(): Promise<unknown> {
    return this.dashboardService.getRoleUserCount();
  }
}
