/**
 * 构建信息（自动生成，请勿手工编辑）。
 *
 * 由 `scripts/build-info.mjs` 在构建期（prebuild）写入；
 * 环境变量 APP_VERSION / GIT_COMMIT 可覆盖对应字段（CI 发布用）。
 */
export const BUILD_INFO = {
  "version": "1.0.0",
  "commit": "9e5d50c24ec36847446d86c65a1d355b83b79596",
  "shortCommit": "9e5d50c",
  "branch": "main",
  "buildTime": "2026-11-30T01:47:41.664Z",
  "node": "v24.22.3"
} as const;

export type BuildInfo = typeof BUILD_INFO;
