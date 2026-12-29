/**
 * 构建信息（自动生成，请勿手工编辑）。
 *
 * 由 `scripts/build-info.mjs` 在构建期（prebuild）写入；
 * 环境变量 APP_VERSION / GIT_COMMIT 可覆盖对应字段（CI 发布用）。
 */
export const BUILD_INFO = {
  "version": "1.0.0",
  "commit": "886e1666082def6fff15f203ac3ee1b5c6d68a1e",
  "shortCommit": "886e166",
  "branch": "main",
  "buildTime": "2026-12-29T14:30:28.148Z",
  "node": "v24.24.0"
} as const;

export type BuildInfo = typeof BUILD_INFO;
