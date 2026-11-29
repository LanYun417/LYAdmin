/**
 * ECharts 按需引入（共享注册入口）。
 * 模块职责：集中注册后台实际用到的图表类型与组件，供各图表组件复用同一份 echarts 实例，
 * 避免「全量引入 echarts」（约 1.1 MB 原始 / 371 kB gzip）拖大产物。
 *
 * 已注册能力（与 `views/home/components/` 下图表、components/chart 下的公共图表一一对应）：
 * - 图表类型：BarChart（柱状）/ LineChart（折线）/ PieChart（饼图）
 *   / FunnelChart（漏斗）/ GaugeChart（仪表盘，公共组件库在用）；
 * - 组件：GridComponent（直角坐标系网格）/ TooltipComponent（提示框）/ LegendComponent（图例）
 *   / GraphicComponent（原生图形元素——空态文案用到）；
 * - 渲染器：CanvasRenderer。
 *
 * 若新增图表类型或组件（如 TitleComponent、DataSetComponent 等），请在此补充注册——
 * 漏注册时 ECharts 只会在控制台警告且图表示例不渲染，不会报错，极易漏过。
 */
import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart, FunnelChart, GaugeChart } from 'echarts/charts';
import { GraphicComponent, GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  FunnelChart,
  GaugeChart,
  GraphicComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  CanvasRenderer,
]);

export default echarts;
