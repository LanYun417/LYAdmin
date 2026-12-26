import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath, URL } from 'node:url';
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import { compression } from 'vite-plugin-compression2';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';

/**
 * Vite 配置。
 *
 * 关键点：
 * - 路径别名 `@` → `src`
 * - dev server 默认 5173 端口（占用时顺延 +1），代理 `/api`、`/static` 到后端 `http://localhost:3100`
 * - Element Plus 按需引入（unplugin-auto-import + unplugin-vue-components）
 * - Tailwind CSS v4 通过 `@tailwindcss/vite` 插件接入（无需 postcss.config.js）；
 *   主题令牌与 preflight 决策写在 `src/styles/index.css`
 * - `auto-imports.d.ts` / `components.d.ts` 生成于项目根，供 tsconfig include，须纳入版本管理
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());

  return {
    plugins: [
      vue(),
      tailwindcss(),
      AutoImport({
        imports: ['vue', 'vue-router', 'pinia', '@vueuse/core'],
        resolvers: [ElementPlusResolver()],
        dts: 'auto-imports.d.ts',
        eslintrc: { enabled: false },
      }),
      Components({
        resolvers: [ElementPlusResolver()],
        dirs: ['src/components'],
        extensions: ['vue'],
        deep: true,
        dts: 'components.d.ts',
      }),
      // 构建期预压缩：同时产出 .gz（gzip）与 .br（brotli）副本，零运行时开销。
      // 原文件一并保留（deleteOriginalAssets=false），兼容未配置预压缩的静态服务器。
      // 部署侧两种方式都能受益：
      //   - 由后端托管（默认）：`app.setup.ts` 会按 Accept-Encoding 优先返回 .br/.gz；
      //   - 由 Nginx 托管：http { gzip_static on; brotli_static on; }（需 ngx_brotli 模块）。
      compression({
        algorithms: ['gzip', 'brotliCompress'],
        include: /\.(js|mjs|json|css|html|svg)$/i,
        exclude: /\.(png|jpe?g|gif|webp|avif|woff2?|ttf|eot|mp4|webm|ogg)$/i,
        threshold: 1024,
        deleteOriginalAssets: false,
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: 'localhost',
      // 首选端口来自 VITE_PORT（默认 5173）。不写 strictPort（默认 false）：
      // 端口被占用时 vite 自动顺延 +1 找空闲端口，而非启动失败。
      port: Number(env.VITE_PORT) || 5173,
      open: true,
      proxy: {
        // 后端端口 3100：与 ly-admin-api/.env 的 PORT、scripts/dev.mjs 的 API_PORT 保持一致。
        // ⚠️ 改端口必须三处同步，否则 dev 脚本会把端口上已有的服务当成后端复用。
        '/api': {
          target: 'http://localhost:3100',
          changeOrigin: true,
        },
        '/static': {
          target: 'http://localhost:3100',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      // 超大 chunk 告警阈值：调低至 600 kB，避免全量图标库 / 全量 echarts 等超大 chunk 被静默放行
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          /**
           * 稳定的第三方 vendor chunk 拆分：把体积大、几乎不随业务改动的基础库单独成块，
           * 提升浏览器长缓存命中率（业务代码发布时不必让整包 vendor 失效）。
           * - echarts（+zrender）：图表，体量最大，独立成块
           * - vditor：富文本编辑器，独立成块
           * - Element Plus 由构建器按路由共享关系拆分，登录页无需加载表格和日期选择器等组件
           * - vue-vendor：vue / vue-router / pinia / @vueuse 等核心运行时，独立成块
           * - vendor：其余 node_modules（floating-ui、dayjs、lodash 等稳定小依赖）兜底
           */
          codeSplitting: {
            // 共享依赖按自身所属包归类，避免登录所需的节流函数被工作台组件连带打包。
            includeDependenciesRecursively: false,
            groups: [
              {
                debugName: 'dependencies',
                name(id: string) {
                  if (!id.includes('node_modules')) return undefined;
                  if (id.includes('bootstrap-icons'))
                    return id.endsWith('.json') ? 'icon-picker-data' : 'bootstrap-icons';
                  if (id.replaceAll('\\', '/').includes('/node_modules/@vue/')) return 'vue-runtime';
                  if (/[\\/]node_modules[\\/](echarts|zrender)[\\/]/.test(id)) return 'echarts';
                  if (/[\\/]node_modules[\\/]vditor[\\/]/.test(id)) return 'vditor';
                  // 工作台也使用 dayjs。将入口单独打包，避免通知时间格式化提前加载日期选择器。
                  if (/[\\/]node_modules[\\/]dayjs[\\/]dayjs\.min\.js/.test(id)) return 'dayjs';
                  if (/[\\/]node_modules[\\/]element-plus[\\/]/.test(id)) {
                    const component =
                      id.replaceAll('\\', '/').match(/\/(?:components\/|theme-chalk\/el-)([\w-]+)/)?.[1] ?? '';
                    if (
                      /^(date-|time-|calendar|table|pagination|tree|cascader|upload|transfer|descriptions)/.test(
                        component,
                      )
                    )
                      return 'element-plus-data';
                    // 登录表单不依赖工作台的菜单、弹窗和复杂输入控件，等对应路由访问时再加载。
                    if (
                      /^(affix|alert|anchor|avatar|backtop|breadcrumb|card|carousel|checkbox|collapse|color-|dialog|divider|drawer|dropdown|empty|image|input-number|link|menu|option|page-header|popover|popconfirm|progress|radio|rate|result|segmented|select|skeleton|slider|space|statistic|step|switch|tab-|tabs|tag|timeline|tour|watermark)/.test(
                        component,
                      )
                    )
                      return 'element-plus-workspace';
                    return 'element-plus';
                  }
                  if (/[\\/]node_modules[\\/](vue|vue-router|pinia|@vueuse|@vue|vue-demi)[\\/]/.test(id)) {
                    return 'vue-vendor';
                  }
                  return 'vendor';
                },
              },
            ],
          },
        },
      },
    },
  };
});
