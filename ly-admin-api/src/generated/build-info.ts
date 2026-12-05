/**
 * 构建信息（自动生成，请勿手工编辑）。
 *
 * 由 `scripts/build-info.mjs` 在构建期（prebuild）写入；
 * 环境变量 APP_VERSION / GIT_COMMIT 可覆盖对应字段（CI 发布用）。
 */
export const BUILD_INFO = {
  "version": "1.0.0",
  "commit": "1971b29865ef5a366a68ec5f1d4930a811782c42",
  "shortCommit": "1971b29",
  "branch": "main",
  "buildTime": "2026-12-05T16:12:26.732Z",
  "node": "v24.22.3"
} as const;

export type BuildInfo = typeof BUILD_INFO;
