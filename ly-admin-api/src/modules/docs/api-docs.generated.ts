/**
 * 接口文档数据（自动生成，请勿手工编辑）。
 *
 * 由 `scripts/gen-api-docs.mjs` 在构建期扫描控制器产出；修改接口后请重新执行
 * `pnpm run docs:gen`（`pnpm run build` 的 prebuild 已自动接入）。
 */
import type { ApiDocGroup } from './docs.types.js';

export const API_DOCS: ApiDocGroup[] = [
  {
    "group": "仪表盘",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/dashboard/active-user-trend",
        "summary": "活跃用户趋势",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "days",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 7
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dashboard/active-user-trend?days=7\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "days": 7
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/dashboard/login-trend",
        "summary": "登录趋势",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "days",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 7
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dashboard/login-trend?days=7\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "days": 7
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/dashboard/operation-distribution",
        "summary": "操作类型分布",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dashboard/operation-distribution?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/dashboard/overview",
        "summary": "首页概览，包含统计卡片、操作分布和各角色用户数",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dashboard/overview?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/dashboard/request-trend",
        "summary": "请求量 / 错误数趋势",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "days",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 7
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dashboard/request-trend?days=7\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "days": 7
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/dashboard/role-user-count",
        "summary": "各角色用户数",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dashboard/role-user-count?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/dashboard/stats",
        "summary": "统计卡片",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dashboard/stats?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/dashboard/trends",
        "summary": "首页指定天数的登录、请求和活跃用户趋势",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "days",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 7
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dashboard/trends?days=7\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "days": 7
          }
        }
      }
    ]
  },
  {
    "group": "认证",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/auth/captcha",
        "summary": "图形验证码：公开接口（登录前获取）",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/auth/captcha?page=1&pageSize=10\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/auth/menus",
        "summary": "当前用户菜单树（仅目录/菜单节点，按角色 + 用户级额外权限覆盖过滤）",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/auth/menus?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/auth/permissions",
        "summary": "当前用户权限码列表",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/auth/permissions?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/auth/profile",
        "summary": "当前用户信息",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/auth/profile?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/auth/tenant-mode",
        "summary": "登录页只公开是否显示企业编码，不公开企业清单",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/auth/tenant-mode?page=1&pageSize=10\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/auth/login",
        "summary": "登录。 挂载频率限制：连续失败 5 次 / 5 分钟 → 锁定 15 分钟（返回 429）",
        "permission": [],
        "isPublic": true,
        "action": "认证 · 登录",
        "params": [
          {
            "name": "tenantCode",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "企业编码，留空登录原有平台空间",
            "example": "示例值"
          },
          {
            "name": "username",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "登录账号",
            "example": "admin"
          },
          {
            "name": "password",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "明文密码",
            "example": "123456"
          },
          {
            "name": "captchaId",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "验证码 id（验证码启用时必填，由前端从 /auth/captcha 获取）",
            "example": "b7f3c1a2-0000-4a1b-9c3d-8e6f5a4b3c2d"
          },
          {
            "name": "captchaCode",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "用户输入的验证码",
            "example": "A1B2"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/auth/login\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"tenantCode\": \"示例值\",\n      \"username\": \"admin\",\n      \"password\": \"123456\",\n      \"captchaId\": \"b7f3c1a2-0000-4a1b-9c3d-8e6f5a4b3c2d\",\n      \"captchaCode\": \"A1B2\"\n    }'",
          "requestBody": {
            "tenantCode": "示例值",
            "username": "admin",
            "password": "123456",
            "captchaId": "b7f3c1a2-0000-4a1b-9c3d-8e6f5a4b3c2d",
            "captchaCode": "A1B2"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/auth/logout",
        "summary": "登出",
        "permission": [],
        "isPublic": false,
        "action": "",
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/auth/logout\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "POST",
        "path": "/api/auth/mfa/verify",
        "summary": "二次验证（MFA）登录。 登录接口返回 `mfaRequired: true` 时，前端引导用户输入 authenticator 动态码 / 恢复码，连同 `mfaToken` 一起提交到这里换取正式双 Token",
        "permission": [],
        "isPublic": true,
        "action": "认证 · 二次验证登录",
        "params": [
          {
            "name": "mfaToken",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "登录流程下发的挑战令牌（mfaToken）",
            "example": "示例值"
          },
          {
            "name": "code",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "动态码或恢复码（恢复码含连字符，放宽字符集）",
            "example": "示例值"
          },
          {
            "name": "timezoneOffset",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "可选：客户端时区偏移（与登录请求保持一致口径，暂无业务用途，预留）",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/auth/mfa/verify\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"mfaToken\": \"示例值\",\n      \"code\": \"示例值\",\n      \"timezoneOffset\": 1\n    }'",
          "requestBody": {
            "mfaToken": "示例值",
            "code": "示例值",
            "timezoneOffset": 1
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/auth/refresh",
        "summary": "刷新 Token",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "refreshToken",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "Bearer 客户端提供刷新令牌，Web 客户端使用路径受限的 HttpOnly Cookie。",
            "example": "<登录返回的 refreshToken>"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/auth/refresh\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"refreshToken\": \"<登录返回的 refreshToken>\"\n    }'",
          "requestBody": {
            "refreshToken": "<登录返回的 refreshToken>"
          }
        }
      }
    ]
  },
  {
    "group": "用户管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/users",
        "summary": "分页列表（含数据权限过滤）",
        "permission": [
          "system:user:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "username",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "status",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "deptId",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/users?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/users/:id",
        "summary": "用户详情",
        "permission": [
          "system:user:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/users/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/users/:id/menus",
        "summary": "用户的菜单权限概况：角色自带 / 额外授予 / 额外撤销 / 最终有效。 用于「额外权限」抽屉回填：最终有效用于勾选，角色自带用于标注来源",
        "permission": [
          "system:user:assignPerm"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/users/1/menus\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/users/import/template",
        "summary": "下载 CSV 导入模板。 必须声明在 `@Get(':id')` **之前**：Nest 按声明顺序匹配，否则 `import/template` 会被 `:id` 吃掉",
        "permission": [
          "system:user:add"
        ],
        "isPublic": false,
        "action": "",
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/users/import/template\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "isRawResponse": true
        }
      },
      {
        "method": "GET",
        "path": "/api/users/search",
        "summary": "用户搜索（公告「指定用户」选择器）。 仅登录即可访问（全局鉴权守卫保证），按用户名 / 昵称 / id 模糊匹配，返回最小化字段。 必须声明在 `@Get(':id')` **之前**，否则 `search` 会被 `:id` 吃掉",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "trim",
            "in": "query",
            "type": "unknown",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/users/search?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/users",
        "summary": "新增用户",
        "permission": [
          "system:user:add"
        ],
        "isPublic": false,
        "action": "用户管理 · 新增",
        "params": [
          {
            "name": "username",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "登录账号：3~20 位字母/数字/下划线",
            "example": "admin"
          },
          {
            "name": "password",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "明文密码：长度与复杂度统一由 common/auth/password-policy.ts 决定",
            "example": "123456"
          },
          {
            "name": "nickname",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "昵称",
            "example": "示例用户"
          },
          {
            "name": "email",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "邮箱（可空）",
            "example": "demo@example.com"
          },
          {
            "name": "phone",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "手机号（可空）",
            "example": "13800138000"
          },
          {
            "name": "gender",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "性别（字典 sys_user_sex 的值，可空）",
            "example": "1"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "状态：1 启用 / 0 禁用，默认 1",
            "example": 1
          },
          {
            "name": "roleIds",
            "in": "body",
            "type": "number[]",
            "required": false,
            "description": "角色 id 列表，默认空",
            "example": [
              1
            ]
          },
          {
            "name": "deptId",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "部门 id（0 表示未分配），默认 0",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注（可空）",
            "example": "示例备注"
          },
          {
            "name": "maxDevices",
            "in": "body",
            "type": "number | null",
            "required": false,
            "description": "单用户登录设备数上限：留空/null = 走全局 sys.login.maxDevices，0 = 不限制",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/users\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"username\": \"admin\",\n      \"password\": \"123456\",\n      \"nickname\": \"示例用户\",\n      \"email\": \"demo@example.com\",\n      \"phone\": \"13800138000\",\n      \"gender\": \"1\",\n      \"status\": 1,\n      \"roleIds\": [\n        1\n      ],\n      \"deptId\": 1,\n      \"remark\": \"示例备注\",\n      \"maxDevices\": \"示例值\"\n    }'",
          "requestBody": {
            "username": "admin",
            "password": "123456",
            "nickname": "示例用户",
            "email": "demo@example.com",
            "phone": "13800138000",
            "gender": "1",
            "status": 1,
            "roleIds": [
              1
            ],
            "deptId": 1,
            "remark": "示例备注",
            "maxDevices": "示例值"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/users/import",
        "summary": "批量导入用户（CSV，全成功或全不写）。 行级校验失败返回 200 + 逐行报告（`data.failed`），请求级问题（空文件/缺列/超行数）才是 400",
        "permission": [
          "system:user:add"
        ],
        "isPublic": false,
        "action": "用户管理 · 批量导入",
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/users/import\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "POST",
        "path": "/api/users/import/list",
        "summary": "粘贴名单批量导入用户，跳过不合格行并按原行号返回原因",
        "permission": [
          "system:user:add"
        ],
        "isPublic": false,
        "action": "用户管理 · 名单导入",
        "params": [
          {
            "name": "userRoster",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "每行一个姓名，同时作为登录账号和昵称，每个姓名最多 50 个字符，每批最多 500 人",
            "example": "张三\n李四\n张三"
          },
          {
            "name": "password",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "整批共用的初始密码",
            "example": "Example2684"
          },
          {
            "name": "deptId",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "部门或岗位 ID，0 表示未分配",
            "example": 0
          },
          {
            "name": "roleIds",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "统一分配的启用角色 ID",
            "example": [
              3
            ]
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/users/import/list\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"userRoster\": \"张三\\n李四\\n张三\",\n      \"password\": \"Example2684\",\n      \"deptId\": 0,\n      \"roleIds\": [\n        3\n      ]\n    }'",
          "requestBody": {
            "userRoster": "张三\n李四\n张三",
            "password": "Example2684",
            "deptId": 0,
            "roleIds": [
              3
            ]
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/users/:id",
        "summary": "编辑用户",
        "permission": [
          "system:user:edit"
        ],
        "isPublic": false,
        "action": "用户管理 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "nickname",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "昵称",
            "example": "示例用户"
          },
          {
            "name": "email",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "邮箱（可空）",
            "example": "demo@example.com"
          },
          {
            "name": "phone",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "手机号（可空）",
            "example": "13800138000"
          },
          {
            "name": "gender",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "性别（可空）",
            "example": "1"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "状态：1 启用 / 0 禁用，默认 1",
            "example": 1
          },
          {
            "name": "roleIds",
            "in": "body",
            "type": "number[]",
            "required": false,
            "description": "角色 id 列表，默认空",
            "example": [
              1
            ]
          },
          {
            "name": "deptId",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "部门 id（0 表示未分配），默认 0",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注（可空）",
            "example": "示例备注"
          },
          {
            "name": "maxDevices",
            "in": "body",
            "type": "number | null",
            "required": false,
            "description": "单用户登录设备数上限：留空/null = 走全局 sys.login.maxDevices，0 = 不限制",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/users/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"nickname\": \"示例用户\",\n      \"email\": \"demo@example.com\",\n      \"phone\": \"13800138000\",\n      \"gender\": \"1\",\n      \"status\": 1,\n      \"roleIds\": [\n        1\n      ],\n      \"deptId\": 1,\n      \"remark\": \"示例备注\",\n      \"maxDevices\": \"示例值\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "nickname": "示例用户",
            "email": "demo@example.com",
            "phone": "13800138000",
            "gender": "1",
            "status": 1,
            "roleIds": [
              1
            ],
            "deptId": 1,
            "remark": "示例备注",
            "maxDevices": "示例值"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/users/:id/menus",
        "summary": "保存用户的额外菜单权限。 入参为「期望的最终有效菜单集合」，服务端与角色自带集合求差得出额外授予 / 额外撤销",
        "permission": [
          "system:user:assignPerm"
        ],
        "isPublic": false,
        "action": "用户管理 · 额外权限",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "menuIds",
            "in": "body",
            "type": "number[]",
            "required": false,
            "description": "",
            "example": [
              1
            ]
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/users/1/menus\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"menuIds\": [\n        1\n      ]\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "menuIds": [
              1
            ]
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/users/:id/password",
        "summary": "重置密码",
        "permission": [
          "system:user:resetPwd"
        ],
        "isPublic": false,
        "action": "用户管理 · 重置密码",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "password",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "123456"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/users/1/password\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"password\": \"123456\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "password": "123456"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/users/:id/roles",
        "summary": "分配角色",
        "permission": [
          "system:user:assignRole"
        ],
        "isPublic": false,
        "action": "用户管理 · 分配角色",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "roleIds",
            "in": "body",
            "type": "number[]",
            "required": false,
            "description": "",
            "example": [
              1
            ]
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/users/1/roles\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"roleIds\": [\n        1\n      ]\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "roleIds": [
              1
            ]
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/users/:id/status",
        "summary": "启用/禁用",
        "permission": [
          "system:user:edit"
        ],
        "isPublic": false,
        "action": "用户管理 · 状态变更",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/users/1/status\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"status\": 1\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "status": 1
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/users",
        "summary": "批量删除用户。 复用单条删除的权限码（这是同一个能力，不该再拆一个权限出来）； 返回明细而非「全成功/全失败」：批量里被超管保护或自身账号挡下的条目要能说清原因",
        "permission": [
          "system:user:remove"
        ],
        "isPublic": false,
        "action": "用户管理 · 批量删除",
        "params": [
          {
            "name": "ids",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "",
            "example": []
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/users\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ids\": []\n    }'",
          "requestBody": {
            "ids": []
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/users/:id",
        "summary": "删除用户",
        "permission": [
          "system:user:remove"
        ],
        "isPublic": false,
        "action": "用户管理 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/users/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "角色管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/roles",
        "summary": "角色分页列表",
        "permission": [
          "system:role:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "roleName",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "status",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/roles?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/roles/:id/menus",
        "summary": "角色已授权菜单 id",
        "permission": [
          "system:role:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/roles/1/menus\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/roles/all",
        "summary": "全部角色下拉。 使用独立权限码 system:role:all，而非复用只读的 system:role:list： admin 角色刻意不授予 system:role:list，而本接口是给持 system:user:assignRole 的角色 拉取「分配角色」下拉框用的；复用 system:role:list 会把该能力收死，故新开独立码",
        "permission": [
          "system:role:all"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/roles/all?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/roles",
        "summary": "新增角色",
        "permission": [
          "system:role:add"
        ],
        "isPublic": false,
        "action": "角色管理 · 新增",
        "params": [
          {
            "name": "roleName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例角色"
          },
          {
            "name": "roleCode",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "demo_role"
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "dataScope",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "数据权限范围：1 全部 / 2 自定义部门 / 3 本部门及以下 / 4 仅本人",
            "example": 1
          },
          {
            "name": "deptIds",
            "in": "body",
            "type": "number[]",
            "required": false,
            "description": "自定义部门 id 列表（dataScope=2 时生效）",
            "example": [
              1
            ]
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          },
          {
            "name": "maxDevices",
            "in": "body",
            "type": "number | null",
            "required": false,
            "description": "角色级登录设备数上限：留空/null = 未设置（走全局），0 = 不限制",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/roles\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"roleName\": \"示例角色\",\n      \"roleCode\": \"demo_role\",\n      \"sort\": 1,\n      \"status\": 1,\n      \"dataScope\": 1,\n      \"deptIds\": [\n        1\n      ],\n      \"remark\": \"示例备注\",\n      \"maxDevices\": \"示例值\"\n    }'",
          "requestBody": {
            "roleName": "示例角色",
            "roleCode": "demo_role",
            "sort": 1,
            "status": 1,
            "dataScope": 1,
            "deptIds": [
              1
            ],
            "remark": "示例备注",
            "maxDevices": "示例值"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/roles/reset-menus",
        "summary": "按种子定义恢复角色的默认菜单授权（「恢复默认授权」）。 为什么需要它：启动种子只负责**首次创建**角色并写授权，不再每次重启都覆盖 （那会把运维调好的授权静默回滚）；所以\"想回到种子默认\"必须由运维显式触发。 权限码复用 `system:role:assignMenu`：这与「授权菜单」是同一种能力（写角色菜单授权）， 只是数据来源换成种子定义；按项目「同一能力不拆权限码」的约定不新增码",
        "permission": [
          "system:role:assignMenu"
        ],
        "isPublic": false,
        "action": "角色管理 · 恢复默认授权",
        "params": [
          {
            "name": "roleIds",
            "in": "body",
            "type": "number[]",
            "required": false,
            "description": "目标角色 id；不传 / 传空数组 = 全部种子角色",
            "example": [
              1
            ]
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/roles/reset-menus\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"roleIds\": [\n        1\n      ]\n    }'",
          "requestBody": {
            "roleIds": [
              1
            ]
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/roles/:id",
        "summary": "编辑角色",
        "permission": [
          "system:role:edit"
        ],
        "isPublic": false,
        "action": "角色管理 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "roleName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例角色"
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "dataScope",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "数据权限范围：1 全部 / 2 自定义部门 / 3 本部门及以下 / 4 仅本人",
            "example": 1
          },
          {
            "name": "deptIds",
            "in": "body",
            "type": "number[]",
            "required": false,
            "description": "自定义部门 id 列表（dataScope=2 时生效）",
            "example": [
              1
            ]
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          },
          {
            "name": "maxDevices",
            "in": "body",
            "type": "number | null",
            "required": false,
            "description": "角色级登录设备数上限：留空/null = 未设置（走全局），0 = 不限制",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/roles/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"roleName\": \"示例角色\",\n      \"sort\": 1,\n      \"status\": 1,\n      \"dataScope\": 1,\n      \"deptIds\": [\n        1\n      ],\n      \"remark\": \"示例备注\",\n      \"maxDevices\": \"示例值\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "roleName": "示例角色",
            "sort": 1,
            "status": 1,
            "dataScope": 1,
            "deptIds": [
              1
            ],
            "remark": "示例备注",
            "maxDevices": "示例值"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/roles/:id/menus",
        "summary": "授权角色菜单",
        "permission": [
          "system:role:assignMenu"
        ],
        "isPublic": false,
        "action": "角色管理 · 授权菜单",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "menuIds",
            "in": "body",
            "type": "number[]",
            "required": false,
            "description": "",
            "example": [
              1
            ]
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/roles/1/menus\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"menuIds\": [\n        1\n      ]\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "menuIds": [
              1
            ]
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/roles",
        "summary": "批量删除角色（复用单条删除的权限码；逐条执行并返回被跳过明细）",
        "permission": [
          "system:role:remove"
        ],
        "isPublic": false,
        "action": "角色管理 · 批量删除",
        "params": [
          {
            "name": "ids",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "",
            "example": []
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/roles\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ids\": []\n    }'",
          "requestBody": {
            "ids": []
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/roles/:id",
        "summary": "删除角色",
        "permission": [
          "system:role:remove"
        ],
        "isPublic": false,
        "action": "角色管理 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/roles/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "菜单管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/menus",
        "summary": "菜单列表（tree=1 返回树）",
        "permission": [
          "system:menu:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "menuName",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "status",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "tree",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/menus?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/menus/:id",
        "summary": "菜单详情",
        "permission": [
          "system:menu:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/menus/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/menus/tree",
        "summary": "全量菜单树（含按钮，供角色授权）",
        "permission": [
          "system:menu:list",
          "system:role:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/menus/tree?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/menus",
        "summary": "创建菜单",
        "permission": [
          "system:menu:add"
        ],
        "isPublic": false,
        "action": "菜单管理 · 新增",
        "params": [
          {
            "name": "parentId",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "menuName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例菜单"
          },
          {
            "name": "menuNameEn",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "menuType",
            "in": "body",
            "type": "'M' | 'C' | 'F'",
            "required": true,
            "description": "",
            "example": "C"
          },
          {
            "name": "path",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "component",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "icon",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "permission",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "visible",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "redirect",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "keepAlive",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/menus\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"parentId\": 1,\n      \"menuName\": \"示例菜单\",\n      \"menuNameEn\": \"示例值\",\n      \"menuType\": \"C\",\n      \"path\": \"示例值\",\n      \"component\": \"示例值\",\n      \"icon\": \"示例值\",\n      \"permission\": \"示例值\",\n      \"sort\": 1,\n      \"visible\": 1,\n      \"status\": 1,\n      \"redirect\": \"示例值\",\n      \"keepAlive\": 1\n    }'",
          "requestBody": {
            "parentId": 1,
            "menuName": "示例菜单",
            "menuNameEn": "示例值",
            "menuType": "C",
            "path": "示例值",
            "component": "示例值",
            "icon": "示例值",
            "permission": "示例值",
            "sort": 1,
            "visible": 1,
            "status": 1,
            "redirect": "示例值",
            "keepAlive": 1
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/menus/:id",
        "summary": "更新菜单",
        "permission": [
          "system:menu:edit"
        ],
        "isPublic": false,
        "action": "菜单管理 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "parentId",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "menuName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例菜单"
          },
          {
            "name": "menuNameEn",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "menuType",
            "in": "body",
            "type": "'M' | 'C' | 'F'",
            "required": true,
            "description": "",
            "example": "C"
          },
          {
            "name": "path",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "component",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "icon",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "permission",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "visible",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "redirect",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "keepAlive",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/menus/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"parentId\": 1,\n      \"menuName\": \"示例菜单\",\n      \"menuNameEn\": \"示例值\",\n      \"menuType\": \"C\",\n      \"path\": \"示例值\",\n      \"component\": \"示例值\",\n      \"icon\": \"示例值\",\n      \"permission\": \"示例值\",\n      \"sort\": 1,\n      \"visible\": 1,\n      \"status\": 1,\n      \"redirect\": \"示例值\",\n      \"keepAlive\": 1\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "parentId": 1,
            "menuName": "示例菜单",
            "menuNameEn": "示例值",
            "menuType": "C",
            "path": "示例值",
            "component": "示例值",
            "icon": "示例值",
            "permission": "示例值",
            "sort": 1,
            "visible": 1,
            "status": 1,
            "redirect": "示例值",
            "keepAlive": 1
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/menus/:id",
        "summary": "删除菜单",
        "permission": [
          "system:menu:remove"
        ],
        "isPublic": false,
        "action": "菜单管理 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/menus/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "字典管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/dict/data/:dictType",
        "summary": "按类型编码取启用中的字典项（标签 + 值）。 仅需登录、不设权限码（与 /api/profile 的「自有资源豁免」同类处理）",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "dictType",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "sys_demo"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dict/data/sys_demo\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "dictType": "sys_demo"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/dict/items",
        "summary": "字典项分页列表（按 dictType 过滤）",
        "permission": [
          "system:dict:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "dictType",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "dictLabel",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "status",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dict/items?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/dict/types",
        "summary": "字典类型分页列表",
        "permission": [
          "system:dict:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "dictName",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "dictType",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "status",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/dict/types?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/dict/items",
        "summary": "新增字典项",
        "permission": [
          "system:dict:add"
        ],
        "isPublic": false,
        "action": "字典管理 · 新增",
        "params": [
          {
            "name": "dictType",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "所属字典类型编码",
            "example": "sys_demo"
          },
          {
            "name": "dictLabel",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "字典标签（展示文案）",
            "example": "示例标签"
          },
          {
            "name": "dictValue",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "字典值（业务存储值）",
            "example": "1"
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "排序",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "状态：1 启用 / 0 禁用",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/dict/items\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"dictType\": \"sys_demo\",\n      \"dictLabel\": \"示例标签\",\n      \"dictValue\": \"1\",\n      \"sort\": 1,\n      \"status\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "requestBody": {
            "dictType": "sys_demo",
            "dictLabel": "示例标签",
            "dictValue": "1",
            "sort": 1,
            "status": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/dict/types",
        "summary": "新增字典类型",
        "permission": [
          "system:dict:add"
        ],
        "isPublic": false,
        "action": "字典管理 · 新增",
        "params": [
          {
            "name": "dictName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "字典名称",
            "example": "示例字典"
          },
          {
            "name": "dictType",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "字典类型编码（业务引用键，创建后不可修改）",
            "example": "sys_demo"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "状态：1 启用 / 0 禁用",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/dict/types\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"dictName\": \"示例字典\",\n      \"dictType\": \"sys_demo\",\n      \"status\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "requestBody": {
            "dictName": "示例字典",
            "dictType": "sys_demo",
            "status": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/dict/items/:id",
        "summary": "编辑字典项",
        "permission": [
          "system:dict:edit"
        ],
        "isPublic": false,
        "action": "字典管理 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "dictLabel",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "字典标签（展示文案）",
            "example": "示例标签"
          },
          {
            "name": "dictValue",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "字典值（业务存储值）",
            "example": "1"
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "排序",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "状态：1 启用 / 0 禁用",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/dict/items/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"dictLabel\": \"示例标签\",\n      \"dictValue\": \"1\",\n      \"sort\": 1,\n      \"status\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "dictLabel": "示例标签",
            "dictValue": "1",
            "sort": 1,
            "status": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/dict/items/:id/status",
        "summary": "启用 / 禁用字典项（写操作，复用 system:dict:edit）",
        "permission": [
          "system:dict:edit"
        ],
        "isPublic": false,
        "action": "字典管理 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "目标状态：1 启用 / 0 禁用",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/dict/items/1/status\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"status\": 1\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "status": 1
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/dict/types/:id",
        "summary": "编辑字典类型",
        "permission": [
          "system:dict:edit"
        ],
        "isPublic": false,
        "action": "字典管理 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "dictName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "字典名称",
            "example": "示例字典"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "状态：1 启用 / 0 禁用",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/dict/types/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"dictName\": \"示例字典\",\n      \"status\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "dictName": "示例字典",
            "status": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/dict/types/:id/status",
        "summary": "启用 / 禁用字典类型（写操作，复用 system:dict:edit）",
        "permission": [
          "system:dict:edit"
        ],
        "isPublic": false,
        "action": "字典管理 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "目标状态：1 启用 / 0 禁用",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/dict/types/1/status\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"status\": 1\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "status": 1
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/dict/items",
        "summary": "批量删除字典项（逐条执行并返回被跳过明细）",
        "permission": [
          "system:dict:remove"
        ],
        "isPublic": false,
        "action": "字典管理 · 批量删除",
        "params": [
          {
            "name": "ids",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "",
            "example": []
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/dict/items\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ids\": []\n    }'",
          "requestBody": {
            "ids": []
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/dict/items/:id",
        "summary": "删除字典项",
        "permission": [
          "system:dict:remove"
        ],
        "isPublic": false,
        "action": "字典管理 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/dict/items/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/dict/types",
        "summary": "批量删除字典类型（连带删除各自字典项；逐条执行并返回被跳过明细）",
        "permission": [
          "system:dict:remove"
        ],
        "isPublic": false,
        "action": "字典管理 · 批量删除",
        "params": [
          {
            "name": "ids",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "",
            "example": []
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/dict/types\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ids\": []\n    }'",
          "requestBody": {
            "ids": []
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/dict/types/:id",
        "summary": "删除字典类型（连带删除其下字典项）",
        "permission": [
          "system:dict:remove"
        ],
        "isPublic": false,
        "action": "字典管理 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/dict/types/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "参数管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/configs",
        "summary": "参数分页列表",
        "permission": [
          "system:config:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "configName",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "configKey",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/configs?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/configs/:id",
        "summary": "参数详情",
        "permission": [
          "system:config:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/configs/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/configs/data/:configKey",
        "summary": "按键取参数值（业务取数，仅需登录、不设权限码）",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "configKey",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "sys.demo.key"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/configs/data/sys.demo.key\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "configKey": "sys.demo.key"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/configs",
        "summary": "新增参数",
        "permission": [
          "system:config:add"
        ],
        "isPublic": false,
        "action": "参数管理 · 新增",
        "params": [
          {
            "name": "configName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "参数名称",
            "example": "示例参数"
          },
          {
            "name": "configKey",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "参数键名（业务引用键，创建后不可修改）",
            "example": "sys.demo.key"
          },
          {
            "name": "configValue",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "参数值",
            "example": "示例值"
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/configs\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"configName\": \"示例参数\",\n      \"configKey\": \"sys.demo.key\",\n      \"configValue\": \"示例值\",\n      \"remark\": \"示例备注\"\n    }'",
          "requestBody": {
            "configName": "示例参数",
            "configKey": "sys.demo.key",
            "configValue": "示例值",
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/configs/:id",
        "summary": "编辑参数（键名不可改）",
        "permission": [
          "system:config:edit"
        ],
        "isPublic": false,
        "action": "参数管理 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "previousValue",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "编辑日志文件容量时回传打开表单时的值，防止覆盖其他窗口刚保存的设置。",
            "example": "示例值"
          },
          {
            "name": "configName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "参数名称",
            "example": "示例参数"
          },
          {
            "name": "configValue",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "参数值",
            "example": "示例值"
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/configs/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"previousValue\": \"示例值\",\n      \"configName\": \"示例参数\",\n      \"configValue\": \"示例值\",\n      \"remark\": \"示例备注\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "previousValue": "示例值",
            "configName": "示例参数",
            "configValue": "示例值",
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/configs/:id",
        "summary": "删除参数（内置参数不可删除）",
        "permission": [
          "system:config:remove"
        ],
        "isPublic": false,
        "action": "参数管理 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/configs/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "定时任务",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/tasks",
        "summary": "定时任务列表（含调度状态与上次执行摘要）",
        "permission": [
          "system:task:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/tasks?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/tasks/:name/logs",
        "summary": "某任务的执行记录（分页）。 查询参数用 `Record<string, unknown>` 而非 DTO：全局 ValidationPipe 开了 whitelist， DTO 里未声明的字段（page / pageSize）会被剥掉，导致分页参数丢失。 故与日志模块保持一致，筛选条件的解析放在 service 层",
        "permission": [
          "system:task:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "name",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/tasks/log-archive/logs\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "name": "log-archive"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/tasks/:name/run",
        "summary": "手动触发任务（同步等待执行结果）",
        "permission": [
          "system:task:run"
        ],
        "isPublic": false,
        "action": "定时任务 · 手动执行",
        "params": [
          {
            "name": "name",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/tasks/log-archive/run\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "name": "log-archive"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/tasks/:name/config",
        "summary": "修改任务配置（cron / 启停 / 失败重试次数），立即重建调度",
        "permission": [
          "system:task:edit"
        ],
        "isPublic": false,
        "action": "定时任务 · 修改配置",
        "params": [
          {
            "name": "name",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/tasks/log-archive/config\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "name": "log-archive"
          }
        }
      }
    ]
  },
  {
    "group": "日志管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/logs/http",
        "summary": "HTTP 访问日志列表",
        "permission": [
          "log:http:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/logs/http?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/logs/http/detail/:id",
        "summary": "HTTP 日志详情（请求 / 响应体按需加载）",
        "permission": [
          "log:http:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/logs/http/detail/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/logs/http/export",
        "summary": "导出 HTTP 访问日志 CSV（流式）",
        "permission": [
          "log:http:export"
        ],
        "isPublic": false,
        "action": "",
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/logs/http/export\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "isRawResponse": true
        }
      },
      {
        "method": "GET",
        "path": "/api/logs/login",
        "summary": "登录日志列表",
        "permission": [
          "log:login:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/logs/login?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/logs/login/export",
        "summary": "导出登录日志 CSV（流式：分批查、逐批写，内存不随行数增长）",
        "permission": [
          "log:login:export"
        ],
        "isPublic": false,
        "action": "",
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/logs/login/export\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "isRawResponse": true
        }
      },
      {
        "method": "GET",
        "path": "/api/logs/operation",
        "summary": "操作日志列表",
        "permission": [
          "log:operation:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/logs/operation?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/logs/operation/export",
        "summary": "导出操作日志 CSV（流式）",
        "permission": [
          "log:operation:export"
        ],
        "isPublic": false,
        "action": "",
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/logs/operation/export\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "isRawResponse": true
        }
      },
      {
        "method": "DELETE",
        "path": "/api/logs/http",
        "summary": "清空当前企业或平台空间的 HTTP 访问日志（独立权限码 log:http:clear）",
        "permission": [
          "log:http:clear"
        ],
        "isPublic": false,
        "action": "日志管理 · 清空 HTTP 日志",
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/logs/http\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "DELETE",
        "path": "/api/logs/http/:id",
        "summary": "删除单条 HTTP 访问日志",
        "permission": [
          "log:http:remove"
        ],
        "isPublic": false,
        "action": "日志管理 · 删除 HTTP 日志",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/logs/http/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/logs/http/batch",
        "summary": "批量删除 HTTP 访问日志（多选）",
        "permission": [
          "log:http:remove"
        ],
        "isPublic": false,
        "action": "日志管理 · 批量删除 HTTP 日志",
        "params": [
          {
            "name": "ids",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "",
            "example": []
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/logs/http/batch\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ids\": []\n    }'",
          "requestBody": {
            "ids": []
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/logs/login/:id",
        "summary": "删除单条登录日志",
        "permission": [
          "log:login:remove"
        ],
        "isPublic": false,
        "action": "日志管理 · 删除登录日志",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/logs/login/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/logs/login/batch",
        "summary": "批量删除登录日志（多选）",
        "permission": [
          "log:login:remove"
        ],
        "isPublic": false,
        "action": "日志管理 · 批量删除登录日志",
        "params": [
          {
            "name": "ids",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "",
            "example": []
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/logs/login/batch\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ids\": []\n    }'",
          "requestBody": {
            "ids": []
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/logs/operation/:id",
        "summary": "删除单条操作日志",
        "permission": [
          "log:operation:remove"
        ],
        "isPublic": false,
        "action": "日志管理 · 删除操作日志",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/logs/operation/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/logs/operation/batch",
        "summary": "批量删除操作日志（多选）",
        "permission": [
          "log:operation:remove"
        ],
        "isPublic": false,
        "action": "日志管理 · 批量删除操作日志",
        "params": [
          {
            "name": "ids",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "",
            "example": []
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/logs/operation/batch\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ids\": []\n    }'",
          "requestBody": {
            "ids": []
          }
        }
      }
    ]
  },
  {
    "group": "文件管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/files",
        "summary": "文件列表",
        "permission": [
          "file:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "originName",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "mimeType",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "uploaderId",
            "in": "query",
            "type": "unknown",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "bizType",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "bizId",
            "in": "query",
            "type": "unknown",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "startTime",
            "in": "query",
            "type": "unknown",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "endTime",
            "in": "query",
            "type": "unknown",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "minSize",
            "in": "query",
            "type": "unknown",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "maxSize",
            "in": "query",
            "type": "unknown",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/files?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/files/:id/download",
        "summary": "下载文件：强制附件语义（Content-Disposition: attachment）。 中文文件名由 Express 自动编码；CR/LF/引号已去除避免响应头注入",
        "permission": [
          "file:download"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/files/1/download\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          },
          "isRawResponse": true
        }
      },
      {
        "method": "GET",
        "path": "/api/files/check",
        "summary": "秒传预检：按内容哈希查询库内是否已存在相同文件",
        "permission": [
          "file:upload"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "hash",
            "in": "query",
            "type": "string",
            "required": true,
            "description": "",
            "example": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/files/check?hash=e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "hash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/files/chunk/status",
        "summary": "分片状态：已收序号与单文件大小上限（字节）",
        "permission": [
          "file:upload"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "identifier",
            "in": "query",
            "type": "string",
            "required": true,
            "description": "",
            "example": "example-file-0001"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/files/chunk/status?identifier=example-file-0001\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "identifier": "example-file-0001"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/files/quota",
        "summary": "当前用户的上传配额使用情况（供前端展示「已用 / 上限」）",
        "permission": [
          "file:upload"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/files/quota?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/files/types",
        "summary": "文件类型选项（对库内已有文件去重，供筛选下拉使用）",
        "permission": [
          "file:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/files/types?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/files/uploaders",
        "summary": "上传人选项（对库内已有上传人去重并关联用户表）",
        "permission": [
          "file:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/files/uploaders?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/files/chunk",
        "summary": "分片上传（单片）。 前端把大文件切成 chunkSize 的片后逐片提交（字段名 `file`）， 中断后凭 identifier 查 chunk/status 续传，全部到齐后调 chunk/merge",
        "permission": [
          "file:upload"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "ack",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "1 仅返回 received，0 或不传时同时返回 uploaded。",
            "example": "1"
          },
          {
            "name": "file",
            "in": "body",
            "type": "binary",
            "required": true,
            "description": "multipart/form-data 单个分片。示例使用 1 字节的 demo.txt。",
            "example": "@demo.txt"
          },
          {
            "name": "identifier",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "上传标识：同一文件的各分片必须一致（建议用文件内容的采样哈希）",
            "example": "example-file-0001"
          },
          {
            "name": "chunkIndex",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "分片序号（从 0 开始）",
            "example": 0
          },
          {
            "name": "totalChunks",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "分片总数（1-10000）",
            "example": 1
          },
          {
            "name": "filename",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "原始文件名（决定落盘扩展名分组与对外名称，按扩展名白名单校验）",
            "example": "demo.txt"
          },
          {
            "name": "totalSize",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "文件总大小（字节）：合并时逐字节核对，防止缺片/错片",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/files/chunk?ack=1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -F \"file=@demo.txt\" \\\n  -F \"identifier=example-file-0001\" \\\n  -F \"chunkIndex=0\" \\\n  -F \"totalChunks=1\" \\\n  -F \"filename=demo.txt\" \\\n  -F \"totalSize=1\"",
          "query": {
            "ack": "1"
          },
          "requestBody": {
            "identifier": "example-file-0001",
            "chunkIndex": 0,
            "totalChunks": 1,
            "filename": "demo.txt",
            "totalSize": 1
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/files/chunk/merge",
        "summary": "合并分片：拼合 → 大小核对 → 流式哈希 → 秒传去重 → 落库",
        "permission": [
          "file:upload"
        ],
        "isPublic": false,
        "action": "文件管理 · 分片合并",
        "params": [
          {
            "name": "identifier",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "example-file-0001"
          },
          {
            "name": "totalChunks",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "",
            "example": 1
          },
          {
            "name": "filename",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "demo.txt"
          },
          {
            "name": "totalSize",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "",
            "example": 1
          },
          {
            "name": "mimeType",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "文件 MIME（决定白名单校验；浏览器 `file.type`，为空串时按不允许处理，与直传同口径）",
            "example": "text/plain"
          },
          {
            "name": "bizType",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "业务类型：同直传的 UploadBizDto",
            "example": "示例值"
          },
          {
            "name": "bizId",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "业务主键",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/files/chunk/merge\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"identifier\": \"example-file-0001\",\n      \"totalChunks\": 1,\n      \"filename\": \"demo.txt\",\n      \"totalSize\": 1,\n      \"mimeType\": \"text/plain\",\n      \"bizType\": \"示例值\",\n      \"bizId\": 1\n    }'",
          "requestBody": {
            "identifier": "example-file-0001",
            "totalChunks": 1,
            "filename": "demo.txt",
            "totalSize": 1,
            "mimeType": "text/plain",
            "bizType": "示例值",
            "bizId": 1
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/files/upload",
        "summary": "上传（单/多文件，兼容任意字段名）",
        "permission": [
          "file:upload"
        ],
        "isPublic": false,
        "action": "文件管理 · 上传",
        "params": [
          {
            "name": "bizType",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "业务类型：模块标识，只允许字母/数字/下划线/连字符（避免塞入任意文本污染筛选）",
            "example": "示例值"
          },
          {
            "name": "bizId",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "业务主键：表单里是字符串，需显式转数字后校验",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/files/upload\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"bizType\": \"示例值\",\n      \"bizId\": 1\n    }'",
          "requestBody": {
            "bizType": "示例值",
            "bizId": 1
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/files/:id",
        "summary": "删除文件",
        "permission": [
          "file:remove"
        ],
        "isPublic": false,
        "action": "文件管理 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/files/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/files/chunk",
        "summary": "取消上传：清理该标识的全部分片（幂等）",
        "permission": [
          "file:upload"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "identifier",
            "in": "query",
            "type": "string",
            "required": true,
            "description": "",
            "example": "example-file-0001"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/files/chunk?identifier=example-file-0001\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "identifier": "example-file-0001"
          }
        }
      }
    ]
  },
  {
    "group": "代码生成",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/gen/tables",
        "summary": "列出全部业务表（读 information_schema.TABLES）",
        "permission": [
          "tool:gen:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/gen/tables?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/gen/tables/:tableName",
        "summary": "指定表的字段结构详情",
        "permission": [
          "tool:gen:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "tableName",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "sys_config"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/gen/tables/sys_config\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "tableName": "sys_config"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/gen/create",
        "summary": "生成代码并直接写入项目目录（含自动接线）",
        "permission": [
          "tool:gen:create"
        ],
        "isPublic": false,
        "action": "代码生成 · 写入项目",
        "params": [
          {
            "name": "tableName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "数据库表名（必须真实存在）",
            "example": "sys_config"
          },
          {
            "name": "moduleName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "模块名（如 system）：字母开头，仅字母数字",
            "example": "demo"
          },
          {
            "name": "businessName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "业务名（如 user）：字母开头，仅字母数字，会拼进生成物路径",
            "example": "demo"
          },
          {
            "name": "author",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "作者（写入文件头注释）",
            "example": "作者"
          },
          {
            "name": "isTree",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "是否树形表：列表返回整棵树、不生成分页",
            "example": false
          },
          {
            "name": "treeParentField",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "树形表父级字段名（默认 parentId）",
            "example": "示例值"
          },
          {
            "name": "columnOptions",
            "in": "body",
            "type": "GenColumnOptionDto[]",
            "required": false,
            "description": "各字段的控件类型 / 字典绑定（按 columnName 合并）",
            "example": [
              {
                "columnName": "示例值",
                "htmlType": "示例值",
                "dictType": "sys_demo"
              }
            ]
          },
          {
            "name": "overwrite",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "同名文件已存在时是否覆盖（默认 false → 409 冲突）",
            "example": false
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/gen/create\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"tableName\": \"sys_config\",\n      \"moduleName\": \"demo\",\n      \"businessName\": \"demo\",\n      \"author\": \"作者\",\n      \"isTree\": false,\n      \"treeParentField\": \"示例值\",\n      \"columnOptions\": [],\n      \"overwrite\": false\n    }'",
          "requestBody": {
            "tableName": "sys_config",
            "moduleName": "demo",
            "businessName": "demo",
            "author": "作者",
            "isTree": false,
            "treeParentField": "示例值",
            "columnOptions": [],
            "overwrite": false
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/gen/download",
        "summary": "生成并下载代码（ZIP 二进制流）",
        "permission": [
          "tool:gen:download"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "tableName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "数据库表名（必须真实存在）",
            "example": "sys_config"
          },
          {
            "name": "moduleName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "模块名（如 system）：字母开头，仅字母数字",
            "example": "demo"
          },
          {
            "name": "businessName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "业务名（如 user）：字母开头，仅字母数字，会拼进生成物路径",
            "example": "demo"
          },
          {
            "name": "author",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "作者（写入文件头注释）",
            "example": "作者"
          },
          {
            "name": "isTree",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "是否树形表：列表返回整棵树、不生成分页",
            "example": false
          },
          {
            "name": "treeParentField",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "树形表父级字段名（默认 parentId）",
            "example": "示例值"
          },
          {
            "name": "columnOptions",
            "in": "body",
            "type": "GenColumnOptionDto[]",
            "required": false,
            "description": "各字段的控件类型 / 字典绑定（按 columnName 合并）",
            "example": [
              {
                "columnName": "示例值",
                "htmlType": "示例值",
                "dictType": "sys_demo"
              }
            ]
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/gen/download\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"tableName\": \"sys_config\",\n      \"moduleName\": \"demo\",\n      \"businessName\": \"demo\",\n      \"author\": \"作者\",\n      \"isTree\": false,\n      \"treeParentField\": \"示例值\",\n      \"columnOptions\": []\n    }'",
          "requestBody": {
            "tableName": "sys_config",
            "moduleName": "demo",
            "businessName": "demo",
            "author": "作者",
            "isTree": false,
            "treeParentField": "示例值",
            "columnOptions": []
          },
          "isRawResponse": true
        }
      },
      {
        "method": "POST",
        "path": "/api/gen/preview",
        "summary": "在线预览生成的代码（返回文件列表）",
        "permission": [
          "tool:gen:preview"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "tableName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "数据库表名（必须真实存在）",
            "example": "sys_config"
          },
          {
            "name": "moduleName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "模块名（如 system）：字母开头，仅字母数字",
            "example": "demo"
          },
          {
            "name": "businessName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "业务名（如 user）：字母开头，仅字母数字，会拼进生成物路径",
            "example": "demo"
          },
          {
            "name": "author",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "作者（写入文件头注释）",
            "example": "作者"
          },
          {
            "name": "isTree",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "是否树形表：列表返回整棵树、不生成分页",
            "example": false
          },
          {
            "name": "treeParentField",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "树形表父级字段名（默认 parentId）",
            "example": "示例值"
          },
          {
            "name": "columnOptions",
            "in": "body",
            "type": "GenColumnOptionDto[]",
            "required": false,
            "description": "各字段的控件类型 / 字典绑定（按 columnName 合并）",
            "example": [
              {
                "columnName": "示例值",
                "htmlType": "示例值",
                "dictType": "sys_demo"
              }
            ]
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/gen/preview\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"tableName\": \"sys_config\",\n      \"moduleName\": \"demo\",\n      \"businessName\": \"demo\",\n      \"author\": \"作者\",\n      \"isTree\": false,\n      \"treeParentField\": \"示例值\",\n      \"columnOptions\": []\n    }'",
          "requestBody": {
            "tableName": "sys_config",
            "moduleName": "demo",
            "businessName": "demo",
            "author": "作者",
            "isTree": false,
            "treeParentField": "示例值",
            "columnOptions": []
          }
        }
      }
    ]
  },
  {
    "group": "个人中心",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/profile",
        "summary": "个人中心详情：账户 + 扩展资料 + 会话画像。 「本机」标记的 sid 来自守卫写入的 req.tokenSid（当前请求令牌的会话）",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/profile?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/profile/avatar",
        "summary": "更换头像",
        "permission": [],
        "isPublic": false,
        "action": "个人中心 · 更换头像",
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/profile/avatar\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "PUT",
        "path": "/api/profile",
        "summary": "修改资料",
        "permission": [],
        "isPublic": false,
        "action": "个人中心 · 修改资料",
        "params": [
          {
            "name": "nickname",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例用户"
          },
          {
            "name": "email",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "邮箱：空串或合法邮箱（空串表示清空）。",
            "example": "demo@example.com"
          },
          {
            "name": "phone",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "手机号：空串或合法手机号。",
            "example": "13800138000"
          },
          {
            "name": "gender",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "性别：空串或最多 20 字符。",
            "example": "1"
          },
          {
            "name": "avatar",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "头像地址：最多 255 字符。",
            "example": "/static/2026/avatar.png"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/profile\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"nickname\": \"示例用户\",\n      \"email\": \"demo@example.com\",\n      \"phone\": \"13800138000\",\n      \"gender\": \"1\",\n      \"avatar\": \"/static/2026/avatar.png\"\n    }'",
          "requestBody": {
            "nickname": "示例用户",
            "email": "demo@example.com",
            "phone": "13800138000",
            "gender": "1",
            "avatar": "/static/2026/avatar.png"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/profile/extra",
        "summary": "更新扩展资料（简介 / 生日 / 公司 / 职位 / 所在地）",
        "permission": [],
        "isPublic": false,
        "action": "个人中心 · 修改扩展资料",
        "params": [
          {
            "name": "signature",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "个人简介（签名）：空串表示清空。",
            "example": "示例值"
          },
          {
            "name": "birthday",
            "in": "body",
            "type": "string | null",
            "required": false,
            "description": "生日：`YYYY-MM-DD`；空串 / 不传表示保留或清空（null 清空）。",
            "example": "示例值"
          },
          {
            "name": "company",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "公司 / 组织：空串表示清空。",
            "example": "示例值"
          },
          {
            "name": "position",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "职位 / 岗位：空串表示清空。",
            "example": "示例值"
          },
          {
            "name": "address",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "所在地：空串表示清空。",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/profile/extra\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"signature\": \"示例值\",\n      \"birthday\": \"示例值\",\n      \"company\": \"示例值\",\n      \"position\": \"示例值\",\n      \"address\": \"示例值\"\n    }'",
          "requestBody": {
            "signature": "示例值",
            "birthday": "示例值",
            "company": "示例值",
            "position": "示例值",
            "address": "示例值"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/profile/password",
        "summary": "修改密码",
        "permission": [],
        "isPublic": false,
        "action": "个人中心 · 修改密码",
        "params": [
          {
            "name": "oldPassword",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "123456"
          },
          {
            "name": "newPassword",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "123456"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/profile/password\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"oldPassword\": \"123456\",\n      \"newPassword\": \"123456\"\n    }'",
          "requestBody": {
            "oldPassword": "123456",
            "newPassword": "123456"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/profile/sessions/:id",
        "summary": "下线自己的某个会话（「踢掉其他设备」）。 sid 归属校验在 service 内完成；当前会话不允许踢自己下线之外的设备没有限制—— 想踢当前设备也可以（多标签页场景有用），届时另一个标签页下次请求即失效",
        "permission": [],
        "isPublic": false,
        "action": "个人中心 · 下线我的设备",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/profile/sessions/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "接口文档",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/docs",
        "summary": "全部接口清单（按业务模块分组）",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/docs?page=1&pageSize=10\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/docs/openapi.json",
        "summary": "OpenAPI 3.0 文档（注入响应示例，server 指向当前运行实例，可直接被 Swagger UI 消费）",
        "permission": [],
        "isPublic": true,
        "action": "",
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/docs/openapi.json\"",
          "isRawResponse": true
        }
      }
    ]
  },
  {
    "group": "在线用户",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/monitor/online",
        "summary": "在线会话列表",
        "permission": [
          "monitor:online:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "username",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "ip",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/monitor/online?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/monitor/online/:sid",
        "summary": "强制下线单个会话",
        "permission": [
          "monitor:online:forceLogout"
        ],
        "isPublic": false,
        "action": "在线用户 · 强制下线",
        "params": [
          {
            "name": "sid",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/monitor/online/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "sid": "1"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/monitor/online/user/:userId",
        "summary": "强制下线某用户的全部会话",
        "permission": [
          "monitor:online:forceLogout"
        ],
        "isPublic": false,
        "action": "在线用户 · 强制下线全部会话",
        "params": [
          {
            "name": "userId",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/monitor/online/user/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "userId": "1"
          }
        }
      }
    ]
  },
  {
    "group": "系统监控",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/monitor/server",
        "summary": "系统资源快照。 刻意**不记操作日志**：页面每几秒轮询一次，记日志只会把 sys_operation_log 灌满噪音， 而\"读指标\"本身没有审计价值（真正需要留痕的是强退这类写操作）",
        "permission": [
          "monitor:server:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/monitor/server?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      }
    ]
  },
  {
    "group": "通知中心",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/notices",
        "summary": "我的收件箱（未读优先 + 时间倒序）",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "isRead",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "noticeType",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "title",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/notices?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/notices/unread-count",
        "summary": "未读数（顶栏红点）",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/notices/unread-count?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/notices",
        "summary": "发布通知（指定人或全员）",
        "permission": [
          "system:notice:add"
        ],
        "isPublic": false,
        "action": "通知中心 · 发布通知",
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/notices\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "PUT",
        "path": "/api/notices/:id/read",
        "summary": "标记已读",
        "permission": [],
        "isPublic": false,
        "action": "通知中心 · 标记已读",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/notices/1/read\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/notices/read-all",
        "summary": "全部标记已读",
        "permission": [],
        "isPublic": false,
        "action": "通知中心 · 全部已读",
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/notices/read-all\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "DELETE",
        "path": "/api/notices",
        "summary": "清空我的通知",
        "permission": [],
        "isPublic": false,
        "action": "通知中心 · 清空通知",
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/notices\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "DELETE",
        "path": "/api/notices/:id",
        "summary": "删除一条通知",
        "permission": [],
        "isPublic": false,
        "action": "通知中心 · 删除通知",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/notices/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "系统",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api",
        "summary": "健康检查：返回服务名称、状态与服务器时间",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api?page=1&pageSize=10\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/health/live",
        "summary": "存活探针：仅证明进程可响应，不探测任何依赖（供 livenessProbe）",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/health/live?page=1&pageSize=10\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/health/ready",
        "summary": "就绪探针：探测 MySQL 与 Redis；MySQL 不可用返回 503，Redis 不可用标记 degraded（仍 200）",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/health/ready?page=1&pageSize=10\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      }
    ]
  },
  {
    "group": "SSO 配置",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/sso/:id/authorize",
        "summary": "取授权跳转地址（公开：前端拿到 URL 后自行 302）",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/sso/1/authorize\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/sso/admin/providers",
        "summary": "管理面：提供方列表（含完整配置，clientSecret 永不出库）",
        "permission": [
          "system:sso:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/sso/admin/providers?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/sso/admin/providers/:id",
        "summary": "管理面：提供方详情",
        "permission": [
          "system:sso:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/sso/admin/providers/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/sso/callback",
        "summary": "OIDC 回调（公开）。 换取一次性 ticket 后 302 到前端回调页；URL 上不出现正式令牌",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/sso/callback?page=1&pageSize=10\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/sso/providers",
        "summary": "登录页可见的启用中提供方（公开）",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/sso/providers?page=1&pageSize=10\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/sso/admin/providers",
        "summary": "管理面：新增提供方",
        "permission": [
          "system:sso:add"
        ],
        "isPublic": false,
        "action": "SSO 配置 · 新增",
        "params": [
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "issuer",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "OIDC issuer（校验 id_token 的 iss）",
            "example": "示例值"
          },
          {
            "name": "authorizationUrl",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "tokenUrl",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "userInfoUrl",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "jwksUrl",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "JWKS 端点；留空 = 不验签（仅内网自建提供方建议）",
            "example": "示例值"
          },
          {
            "name": "clientId",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "clientSecret",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "新增必填；更新可留空（不修改）",
            "example": "示例值"
          },
          {
            "name": "scopes",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "redirectUri",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "后端接收 code 的完整回调地址",
            "example": "示例值"
          },
          {
            "name": "fieldMapping",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "字段映射 JSON（username/email/nickname/avatar 的 claim 名）",
            "example": "示例值"
          },
          {
            "name": "linkByEmail",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "",
            "example": true
          },
          {
            "name": "defaultRoleCodes",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "自动建号时授予的角色编码（逗号分隔）",
            "example": "示例值"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/sso/admin/providers\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"issuer\": \"示例值\",\n      \"authorizationUrl\": \"示例值\",\n      \"tokenUrl\": \"示例值\",\n      \"userInfoUrl\": \"示例值\",\n      \"jwksUrl\": \"示例值\",\n      \"clientId\": \"示例值\",\n      \"clientSecret\": \"示例值\",\n      \"scopes\": \"示例值\",\n      \"redirectUri\": \"示例值\",\n      \"fieldMapping\": \"示例值\",\n      \"linkByEmail\": true,\n      \"defaultRoleCodes\": \"示例值\",\n      \"status\": 1,\n      \"sort\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "requestBody": {
            "name": "log-archive",
            "issuer": "示例值",
            "authorizationUrl": "示例值",
            "tokenUrl": "示例值",
            "userInfoUrl": "示例值",
            "jwksUrl": "示例值",
            "clientId": "示例值",
            "clientSecret": "示例值",
            "scopes": "示例值",
            "redirectUri": "示例值",
            "fieldMapping": "示例值",
            "linkByEmail": true,
            "defaultRoleCodes": "示例值",
            "status": 1,
            "sort": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/sso/redeem",
        "summary": "前端用 ticket 换本站双 Token（公开）",
        "permission": [],
        "isPublic": true,
        "action": "",
        "params": [
          {
            "name": "ticket",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/sso/redeem\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ticket\": \"示例值\"\n    }'",
          "requestBody": {
            "ticket": "示例值"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/sso/admin/providers/:id",
        "summary": "管理面：更新提供方（clientSecret 留空表示不修改）",
        "permission": [
          "system:sso:edit"
        ],
        "isPublic": false,
        "action": "SSO 配置 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "issuer",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "OIDC issuer（校验 id_token 的 iss）",
            "example": "示例值"
          },
          {
            "name": "authorizationUrl",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "tokenUrl",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "userInfoUrl",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "jwksUrl",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "JWKS 端点；留空 = 不验签（仅内网自建提供方建议）",
            "example": "示例值"
          },
          {
            "name": "clientId",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "clientSecret",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "新增必填；更新可留空（不修改）",
            "example": "示例值"
          },
          {
            "name": "scopes",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "redirectUri",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "后端接收 code 的完整回调地址",
            "example": "示例值"
          },
          {
            "name": "fieldMapping",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "字段映射 JSON（username/email/nickname/avatar 的 claim 名）",
            "example": "示例值"
          },
          {
            "name": "linkByEmail",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "",
            "example": true
          },
          {
            "name": "defaultRoleCodes",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "自动建号时授予的角色编码（逗号分隔）",
            "example": "示例值"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/sso/admin/providers/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"issuer\": \"示例值\",\n      \"authorizationUrl\": \"示例值\",\n      \"tokenUrl\": \"示例值\",\n      \"userInfoUrl\": \"示例值\",\n      \"jwksUrl\": \"示例值\",\n      \"clientId\": \"示例值\",\n      \"clientSecret\": \"示例值\",\n      \"scopes\": \"示例值\",\n      \"redirectUri\": \"示例值\",\n      \"fieldMapping\": \"示例值\",\n      \"linkByEmail\": true,\n      \"defaultRoleCodes\": \"示例值\",\n      \"status\": 1,\n      \"sort\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "name": "log-archive",
            "issuer": "示例值",
            "authorizationUrl": "示例值",
            "tokenUrl": "示例值",
            "userInfoUrl": "示例值",
            "jwksUrl": "示例值",
            "clientId": "示例值",
            "clientSecret": "示例值",
            "scopes": "示例值",
            "redirectUri": "示例值",
            "fieldMapping": "示例值",
            "linkByEmail": true,
            "defaultRoleCodes": "示例值",
            "status": 1,
            "sort": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/sso/admin/providers/:id",
        "summary": "管理面：删除提供方（绑定关系一并清理）",
        "permission": [
          "system:sso:remove"
        ],
        "isPublic": false,
        "action": "SSO 配置 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/sso/admin/providers/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "安全中心",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/mfa/status",
        "summary": "当前 MFA 状态",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/mfa/status?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/mfa/disable",
        "summary": "解绑（需登录口令）",
        "permission": [],
        "isPublic": false,
        "action": "安全中心 · 解绑二次验证",
        "params": [
          {
            "name": "password",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "123456"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/mfa/disable\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"password\": \"123456\"\n    }'",
          "requestBody": {
            "password": "123456"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/mfa/enable",
        "summary": "确认绑定：校验动态码后启用，返回一次性恢复码",
        "permission": [],
        "isPublic": false,
        "action": "安全中心 · 启用二次验证",
        "params": [
          {
            "name": "code",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/mfa/enable\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"code\": \"示例值\"\n    }'",
          "requestBody": {
            "code": "示例值"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/mfa/setup",
        "summary": "开始绑定：返回种子与 otpauth URL（需登录口令）",
        "permission": [],
        "isPublic": false,
        "action": "安全中心 · 绑定二次验证",
        "params": [
          {
            "name": "password",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "123456"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/mfa/setup\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"password\": \"123456\"\n    }'",
          "requestBody": {
            "password": "123456"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/security/csp-report",
        "summary": "",
        "permission": [],
        "isPublic": true,
        "action": "",
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/security/csp-report\""
        }
      },
      {
        "method": "PUT",
        "path": "/api/mfa/recovery",
        "summary": "重新签发恢复码（需一次动态码校验，旧码作废）",
        "permission": [],
        "isPublic": false,
        "action": "安全中心 · 重签恢复码",
        "params": [
          {
            "name": "code",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/mfa/recovery\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"code\": \"示例值\"\n    }'",
          "requestBody": {
            "code": "示例值"
          }
        }
      }
    ]
  },
  {
    "group": "EntityHistory",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/entity-histories",
        "summary": "变更历史分页列表",
        "permission": [
          "system:history:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "entityType",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "entityId",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "action",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "operator",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/entity-histories?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/entity-histories/:id",
        "summary": "单条变更历史详情",
        "permission": [
          "system:history:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/entity-histories/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "IP 访问控制",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/ip-rules",
        "summary": "规则分页列表",
        "permission": [
          "monitor:ipRule:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "ip",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "ruleType",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "status",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/ip-rules?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/ip-rules/:id",
        "summary": "规则详情",
        "permission": [
          "monitor:ipRule:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/ip-rules/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/ip-rules",
        "summary": "新增规则",
        "permission": [
          "monitor:ipRule:add"
        ],
        "isPublic": false,
        "action": "IP 访问控制 · 新增",
        "params": [
          {
            "name": "ip",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "IP 或 CIDR 段",
            "example": "示例值"
          },
          {
            "name": "ruleType",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "规则类型：1 黑名单 / 2 白名单",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注（封禁原因等）",
            "example": "示例备注"
          },
          {
            "name": "expiresAt",
            "in": "body",
            "type": "string | null",
            "required": false,
            "description": "过期时间（ISO 字符串；不传表示永久）",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/ip-rules\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ip\": \"示例值\",\n      \"ruleType\": 1,\n      \"remark\": \"示例备注\",\n      \"expiresAt\": \"示例值\"\n    }'",
          "requestBody": {
            "ip": "示例值",
            "ruleType": 1,
            "remark": "示例备注",
            "expiresAt": "示例值"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/ip-rules/:id",
        "summary": "编辑规则（IP 不可改）",
        "permission": [
          "monitor:ipRule:edit"
        ],
        "isPublic": false,
        "action": "IP 访问控制 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "ruleType",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "规则类型",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "备注",
            "example": "示例备注"
          },
          {
            "name": "expiresAt",
            "in": "body",
            "type": "string | null",
            "required": false,
            "description": "过期时间",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/ip-rules/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"ruleType\": 1,\n      \"remark\": \"示例备注\",\n      \"expiresAt\": \"示例值\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "ruleType": 1,
            "remark": "示例备注",
            "expiresAt": "示例值"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/ip-rules/:id/hit-reset",
        "summary": "清空命中计数",
        "permission": [
          "monitor:ipRule:edit"
        ],
        "isPublic": false,
        "action": "IP 访问控制 · 清零命中",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/ip-rules/1/hit-reset\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/ip-rules/:id/status",
        "summary": "启停规则",
        "permission": [
          "monitor:ipRule:edit"
        ],
        "isPublic": false,
        "action": "IP 访问控制 · 启停",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/ip-rules/1/status\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/ip-rules/:id",
        "summary": "删除规则",
        "permission": [
          "monitor:ipRule:remove"
        ],
        "isPublic": false,
        "action": "IP 访问控制 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/ip-rules/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "LDAP",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/ldap/config",
        "summary": "配置视图（bindPassword 只回「是否已设置」）",
        "permission": [
          "system:ldap:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/ldap/config?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/ldap/test",
        "summary": "用已保存配置测试连接（只读：不落库）",
        "permission": [
          "system:ldap:query"
        ],
        "isPublic": false,
        "action": "LDAP · 测试连接",
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/ldap/test\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "POST",
        "path": "/api/ldap/test-preview",
        "summary": "用表单里的参数测试连接（保存前校验，不落库）",
        "permission": [
          "system:ldap:query"
        ],
        "isPublic": false,
        "action": "LDAP · 测试连接",
        "params": [
          {
            "name": "url",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "https://example.com"
          },
          {
            "name": "bindDn",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "bindPassword",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "baseDn",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "verifyCert",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "",
            "example": true
          },
          {
            "name": "startTls",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "",
            "example": true
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/ldap/test-preview\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"url\": \"https://example.com\",\n      \"bindDn\": \"示例值\",\n      \"bindPassword\": \"示例值\",\n      \"baseDn\": \"示例值\",\n      \"verifyCert\": true,\n      \"startTls\": true\n    }'",
          "requestBody": {
            "url": "https://example.com",
            "bindDn": "示例值",
            "bindPassword": "示例值",
            "baseDn": "示例值",
            "verifyCert": true,
            "startTls": true
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/ldap/config",
        "summary": "保存配置（停用时允许留空，见服务的校验口径）",
        "permission": [
          "system:ldap:edit"
        ],
        "isPublic": false,
        "action": "LDAP · 保存配置",
        "params": [
          {
            "name": "enabled",
            "in": "body",
            "type": "boolean",
            "required": true,
            "description": "",
            "example": true
          },
          {
            "name": "url",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "服务器地址（ldap:// 或 ldads://）",
            "example": "https://example.com"
          },
          {
            "name": "startTls",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "",
            "example": true
          },
          {
            "name": "verifyCert",
            "in": "body",
            "type": "boolean",
            "required": false,
            "description": "",
            "example": true
          },
          {
            "name": "bindDn",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "服务账号 DN",
            "example": "示例值"
          },
          {
            "name": "bindPassword",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "服务账号口令（留空 = 不修改原口令）",
            "example": "示例值"
          },
          {
            "name": "baseDn",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "用户搜索基准 DN",
            "example": "示例值"
          },
          {
            "name": "userFilter",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "过滤器模板，必须含 {{username}}",
            "example": "示例值"
          },
          {
            "name": "usernameAttr",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "emailAttr",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "nicknameAttr",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "defaultRoleCodes",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "默认角色编码（逗号分隔）",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/ldap/config\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"enabled\": true,\n      \"url\": \"https://example.com\",\n      \"startTls\": true,\n      \"verifyCert\": true,\n      \"bindDn\": \"示例值\",\n      \"bindPassword\": \"示例值\",\n      \"baseDn\": \"示例值\",\n      \"userFilter\": \"示例值\",\n      \"usernameAttr\": \"示例值\",\n      \"emailAttr\": \"示例值\",\n      \"nicknameAttr\": \"示例值\",\n      \"defaultRoleCodes\": \"示例值\"\n    }'",
          "requestBody": {
            "enabled": true,
            "url": "https://example.com",
            "startTls": true,
            "verifyCert": true,
            "bindDn": "示例值",
            "bindPassword": "示例值",
            "baseDn": "示例值",
            "userFilter": "示例值",
            "usernameAttr": "示例值",
            "emailAttr": "示例值",
            "nicknameAttr": "示例值",
            "defaultRoleCodes": "示例值"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/ldap/config",
        "summary": "清空配置（整行删除，回到「未配置 + 停用」初始态；含口令一并抹除）",
        "permission": [
          "system:ldap:edit"
        ],
        "isPublic": false,
        "action": "LDAP · 清空配置",
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/ldap/config\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      }
    ]
  },
  {
    "group": "MCP",
    "endpoints": [
      {
        "method": "POST",
        "path": "/api/mcp",
        "summary": "MCP JSON-RPC 端点（POST /api/mcp）。 支持的 method：initialize / ping / notifications/* / tools/list / tools/call",
        "permission": [
          "system:mcp:use"
        ],
        "isPublic": false,
        "action": "MCP · 调用工具",
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/mcp\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "isRawResponse": true
        }
      }
    ]
  },
  {
    "group": "Sse",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/sse/online-count",
        "summary": "当前在线连接数（健康检查用：前端可对比判断 SSE 是否已断）",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/sse/online-count?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/sse/stream",
        "summary": "SSE 连接入口：`GET /sse/stream`。 前端 `new EventSource(url)` 即可；断线由浏览器自动重连（onerror 里兜底退避）",
        "permission": [],
        "isPublic": true,
        "action": "",
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/sse/stream\"",
          "isRawResponse": true
        }
      },
      {
        "method": "POST",
        "path": "/api/sse/topics",
        "summary": "订阅 / 退订主题（当前仅 metrics；前端监控页挂载/卸载时调用）",
        "permission": [
          "monitor:server:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "topic",
            "in": "body",
            "type": "'metrics'",
            "required": true,
            "description": "监控指标主题。",
            "example": "metrics"
          },
          {
            "name": "enabled",
            "in": "body",
            "type": "boolean",
            "required": true,
            "description": "开启或暂停本连接的指标推送。",
            "example": true
          },
          {
            "name": "streamId",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "connected 帧返回的连接标识，用于隔离同一账号的标签页。",
            "example": "53c394df-1d98-4c5c-9d97-d4b0ae81b16c"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/sse/topics\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"topic\": \"metrics\",\n      \"enabled\": true,\n      \"streamId\": \"53c394df-1d98-4c5c-9d97-d4b0ae81b16c\"\n    }'",
          "requestBody": {
            "topic": "metrics",
            "enabled": true,
            "streamId": "53c394df-1d98-4c5c-9d97-d4b0ae81b16c"
          }
        }
      }
    ]
  },
  {
    "group": "下载中心",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/export-tasks",
        "summary": "我的导出任务（分页）",
        "permission": [
          "export:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "module",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/export-tasks?page=1&pageSize=1&module=%E7%A4%BA%E4%BE%8B%E5%80%BC\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 1,
            "module": "示例值"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/export-tasks/:id/download",
        "summary": "下载导出文件（res.download 底层 send 库，Range 断点续传天然支持）",
        "permission": [
          "export:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/export-tasks/1/download\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          },
          "isRawResponse": true
        }
      },
      {
        "method": "POST",
        "path": "/api/export-tasks",
        "summary": "创建导出任务（秒回；生成与通知在后台进行）",
        "permission": [
          "log:login:export",
          "log:operation:export",
          "log:http:export"
        ],
        "isPublic": false,
        "action": "下载中心 · 创建导出任务",
        "params": [
          {
            "name": "module",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "导出模块（决定用哪类日志的查询与表头）。",
            "example": "示例值"
          },
          {
            "name": "query",
            "in": "body",
            "type": "Record<string, unknown>",
            "required": false,
            "description": "筛选条件快照：前端把列表页当前的查询原样传来，后台按同一套 where 导出。 限深限长：只接受「键字符集合法 + 值为原始类型」的浅层对象， 拒绝嵌套对象/数组（导出条件不需要复杂结构，拒绝可防意外与滥用）。",
            "example": "示例值"
          },
          {
            "name": "timezoneOffset",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "时区偏移（分钟）：CSV 时间列按此时区格式化，与请求头同一口径。",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/export-tasks\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"module\": \"示例值\",\n      \"query\": \"示例值\",\n      \"timezoneOffset\": 1\n    }'",
          "requestBody": {
            "module": "示例值",
            "query": "示例值",
            "timezoneOffset": 1
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/export-tasks/:id",
        "summary": "删除任务（记录与文件一并删除）",
        "permission": [
          "export:list"
        ],
        "isPublic": false,
        "action": "下载中心 · 删除导出任务",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/export-tasks/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "任务队列",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/queue/jobs",
        "summary": "任务分页列表",
        "permission": [
          "system:queue:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "status",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "type",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "page",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/queue/jobs?status=%E7%A4%BA%E4%BE%8B%E5%80%BC&type=%E7%A4%BA%E4%BE%8B%E5%80%BC&page=1&pageSize=1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "status": "示例值",
            "type": "示例值",
            "page": 1,
            "pageSize": 1
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/queue/consume",
        "summary": "手动触发一次消费（运维排障用，绕过调度周期）",
        "permission": [
          "system:queue:add"
        ],
        "isPublic": false,
        "action": "任务队列 · 手动消费",
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/queue/consume\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "POST",
        "path": "/api/queue/jobs",
        "summary": "入队（幂等键命中时直接返回已有任务，不重复执行）",
        "permission": [
          "system:queue:add"
        ],
        "isPublic": false,
        "action": "任务队列 · 入队",
        "params": [
          {
            "name": "type",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "title",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "payload",
            "in": "body",
            "type": "Record<string, unknown>",
            "required": true,
            "description": "任务负载（处理器按 type 解释）",
            "example": "示例值"
          },
          {
            "name": "idemKey",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "幂等键：同键已在库直接返回已有任务（空 = 不去重）",
            "example": "示例值"
          },
          {
            "name": "maxAttempts",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "最大尝试次数（含首次，默认 3）",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/queue/jobs\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"type\": \"示例值\",\n      \"title\": \"示例值\",\n      \"payload\": \"示例值\",\n      \"idemKey\": \"示例值\",\n      \"maxAttempts\": 1\n    }'",
          "requestBody": {
            "type": "示例值",
            "title": "示例值",
            "payload": "示例值",
            "idemKey": "示例值",
            "maxAttempts": 1
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/queue/jobs/:id/replay",
        "summary": "重放（dead / done → pending 重新执行）",
        "permission": [
          "system:queue:replay"
        ],
        "isPublic": false,
        "action": "任务队列 · 重放",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/queue/jobs/1/replay\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "功能开关",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/feature-flags",
        "summary": "功能开关列表",
        "permission": [
          "system:feature:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/feature-flags?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/feature-flags",
        "summary": "新建功能开关",
        "permission": [
          "system:feature:edit"
        ],
        "isPublic": false,
        "action": "功能开关 · 新增",
        "params": [
          {
            "name": "flagKey",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "description",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "enabled",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/feature-flags\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"flagKey\": \"示例值\",\n      \"name\": \"log-archive\",\n      \"description\": \"示例值\",\n      \"enabled\": 1\n    }'",
          "requestBody": {
            "flagKey": "示例值",
            "name": "log-archive",
            "description": "示例值",
            "enabled": 1
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/feature-flags/:id",
        "summary": "编辑功能开关",
        "permission": [
          "system:feature:edit"
        ],
        "isPublic": false,
        "action": "功能开关 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "description",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/feature-flags/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"description\": \"示例值\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "name": "log-archive",
            "description": "示例值"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/feature-flags/:id/status",
        "summary": "切换启用状态",
        "permission": [
          "system:feature:edit"
        ],
        "isPublic": false,
        "action": "功能开关 · 切换状态",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "enabled",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/feature-flags/1/status\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"enabled\": 1\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "enabled": 1
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/feature-flags/:id",
        "summary": "删除功能开关",
        "permission": [
          "system:feature:remove"
        ],
        "isPublic": false,
        "action": "功能开关 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/feature-flags/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "告警中心",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/alert/channels",
        "summary": "渠道列表（敏感字段脱敏）",
        "permission": [
          "system:alert:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/alert/channels?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/alert/channels/:id",
        "summary": "渠道详情（编辑回显；敏感字段脱敏）",
        "permission": [
          "system:alert:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/alert/channels/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/alert/records",
        "summary": "投递记录分页列表",
        "permission": [
          "system:alert:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "status",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "eventType",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "page",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/alert/records?status=%E7%A4%BA%E4%BE%8B%E5%80%BC&eventType=%E7%A4%BA%E4%BE%8B%E5%80%BC&page=1&pageSize=1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "status": "示例值",
            "eventType": "示例值",
            "page": 1,
            "pageSize": 1
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/alert/rules",
        "summary": "规则列表",
        "permission": [
          "system:alert:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/alert/rules?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/alert/channels",
        "summary": "新增渠道",
        "permission": [
          "system:alert:add"
        ],
        "isPublic": false,
        "action": "告警中心 · 新增渠道",
        "params": [
          {
            "name": "type",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "config",
            "in": "body",
            "type": "Record<string, unknown>",
            "required": true,
            "description": "渠道配置 JSON（邮件 host/port/secure/user/pass/from/to；Webhook 类 webhook/url/secret）",
            "example": "示例值"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/alert/channels\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"type\": \"示例值\",\n      \"name\": \"log-archive\",\n      \"config\": \"示例值\",\n      \"status\": 1,\n      \"sort\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "requestBody": {
            "type": "示例值",
            "name": "log-archive",
            "config": "示例值",
            "status": 1,
            "sort": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/alert/channels/:id/test",
        "summary": "测试发送（立即向该渠道投一条测试告警并落库）",
        "permission": [
          "system:alert:edit"
        ],
        "isPublic": false,
        "action": "告警中心 · 测试发送",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/alert/channels/1/test\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/alert/records/:id/retry",
        "summary": "重投一条失败记录（原渠道集合）",
        "permission": [
          "system:alert:edit"
        ],
        "isPublic": false,
        "action": "告警中心 · 重试投递",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/alert/records/1/retry\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/alert/rules",
        "summary": "新增规则",
        "permission": [
          "system:alert:add"
        ],
        "isPublic": false,
        "action": "告警中心 · 新增规则",
        "params": [
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "eventType",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "事件类型（如 export.failed / login.bruteForce / monitor.disk）",
            "example": "示例值"
          },
          {
            "name": "level",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "channelIds",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "渠道 id 列表",
            "example": []
          },
          {
            "name": "cooldownSeconds",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "冷却秒数（0 = 不冷却）",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/alert/rules\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"eventType\": \"示例值\",\n      \"level\": \"示例值\",\n      \"channelIds\": [],\n      \"cooldownSeconds\": 1,\n      \"status\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "requestBody": {
            "name": "log-archive",
            "eventType": "示例值",
            "level": "示例值",
            "channelIds": [],
            "cooldownSeconds": 1,
            "status": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/alert/channels/:id",
        "summary": "更新渠道（未提供的敏感字段保留原值）",
        "permission": [
          "system:alert:edit"
        ],
        "isPublic": false,
        "action": "告警中心 · 编辑渠道",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "type",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "config",
            "in": "body",
            "type": "Record<string, unknown>",
            "required": true,
            "description": "渠道配置 JSON（邮件 host/port/secure/user/pass/from/to；Webhook 类 webhook/url/secret）",
            "example": "示例值"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/alert/channels/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"type\": \"示例值\",\n      \"name\": \"log-archive\",\n      \"config\": \"示例值\",\n      \"status\": 1,\n      \"sort\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "type": "示例值",
            "name": "log-archive",
            "config": "示例值",
            "status": 1,
            "sort": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/alert/rules/:id",
        "summary": "更新规则",
        "permission": [
          "system:alert:edit"
        ],
        "isPublic": false,
        "action": "告警中心 · 编辑规则",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "eventType",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "事件类型（如 export.failed / login.bruteForce / monitor.disk）",
            "example": "示例值"
          },
          {
            "name": "level",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "channelIds",
            "in": "body",
            "type": "number[]",
            "required": true,
            "description": "渠道 id 列表",
            "example": []
          },
          {
            "name": "cooldownSeconds",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "冷却秒数（0 = 不冷却）",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/alert/rules/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"eventType\": \"示例值\",\n      \"level\": \"示例值\",\n      \"channelIds\": [],\n      \"cooldownSeconds\": 1,\n      \"status\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "name": "log-archive",
            "eventType": "示例值",
            "level": "示例值",
            "channelIds": [],
            "cooldownSeconds": 1,
            "status": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/alert/channels/:id",
        "summary": "删除渠道",
        "permission": [
          "system:alert:remove"
        ],
        "isPublic": false,
        "action": "告警中心 · 删除渠道",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/alert/channels/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/alert/rules/:id",
        "summary": "删除规则",
        "permission": [
          "system:alert:remove"
        ],
        "isPublic": false,
        "action": "告警中心 · 删除规则",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/alert/rules/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "备份管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/backups",
        "summary": "备份列表",
        "permission": [
          "monitor:backup:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/backups?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/backups",
        "summary": "立即创建备份",
        "permission": [
          "monitor:backup:create"
        ],
        "isPublic": false,
        "action": "备份管理 · 创建备份",
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/backups\" \\\n  -H \"Authorization: Bearer <accessToken>\""
        }
      },
      {
        "method": "POST",
        "path": "/api/backups/:name/verify",
        "summary": "恢复校验",
        "permission": [
          "monitor:backup:verify"
        ],
        "isPublic": false,
        "action": "备份管理 · 恢复校验",
        "params": [
          {
            "name": "name",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/backups/log-archive/verify\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "name": "log-archive"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/backups/:name",
        "summary": "删除备份",
        "permission": [
          "monitor:backup:remove"
        ],
        "isPublic": false,
        "action": "备份管理 · 删除备份",
        "params": [
          {
            "name": "name",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/backups/log-archive\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "name": "log-archive"
          }
        }
      }
    ]
  },
  {
    "group": "开放 API",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/open/keys",
        "summary": "密钥列表（含所属用户；密钥本体永不下发）",
        "permission": [
          "system:apiKey:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "name",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "page",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/open/keys?name=log-archive&page=1&pageSize=1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "name": "log-archive",
            "page": 1,
            "pageSize": 1
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/open/keys/:id",
        "summary": "密钥详情",
        "permission": [
          "system:apiKey:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/open/keys/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/open/webhook-deliveries",
        "summary": "投递记录分页",
        "permission": [
          "system:webhook:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "status",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "event",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "page",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/open/webhook-deliveries?status=%E7%A4%BA%E4%BE%8B%E5%80%BC&event=%E7%A4%BA%E4%BE%8B%E5%80%BC&page=1&pageSize=1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "status": "示例值",
            "event": "示例值",
            "page": 1,
            "pageSize": 1
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/open/webhooks",
        "summary": "订阅列表",
        "permission": [
          "system:webhook:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/open/webhooks?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/open/webhooks/:id",
        "summary": "订阅详情",
        "permission": [
          "system:webhook:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/open/webhooks/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/open/keys",
        "summary": "签发密钥（明文仅此一次返回，请妥善保存）",
        "permission": [
          "system:apiKey:add"
        ],
        "isPublic": false,
        "action": "开放 API · 签发密钥",
        "params": [
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "userId",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "所属用户 id：Key 以该用户身份调用接口",
            "example": 1
          },
          {
            "name": "scopes",
            "in": "body",
            "type": "string[]",
            "required": false,
            "description": "权限范围：空 = 与所属用户一致；否则在其权限内取交集",
            "example": []
          },
          {
            "name": "allowIps",
            "in": "body",
            "type": "string[]",
            "required": false,
            "description": "允许的调用 IP / CIDR；空 = 不限制",
            "example": []
          },
          {
            "name": "expiresAt",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "过期时间 ISO 串；缺省 = 永久",
            "example": "示例值"
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/open/keys\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"userId\": 1,\n      \"scopes\": [],\n      \"allowIps\": [],\n      \"expiresAt\": \"示例值\",\n      \"remark\": \"示例备注\"\n    }'",
          "requestBody": {
            "name": "log-archive",
            "userId": 1,
            "scopes": [],
            "allowIps": [],
            "expiresAt": "示例值",
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/open/webhooks",
        "summary": "新增订阅",
        "permission": [
          "system:webhook:add"
        ],
        "isPublic": false,
        "action": "开放 API · 新增 Webhook",
        "params": [
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "url",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "https://example.com"
          },
          {
            "name": "events",
            "in": "body",
            "type": "string[]",
            "required": false,
            "description": "订阅事件名列表；空 = 全部事件",
            "example": []
          },
          {
            "name": "secret",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "签名密钥（更新时留空 = 不修改）",
            "example": "示例值"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/open/webhooks\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"url\": \"https://example.com\",\n      \"events\": [],\n      \"secret\": \"示例值\",\n      \"status\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "requestBody": {
            "name": "log-archive",
            "url": "https://example.com",
            "events": [],
            "secret": "示例值",
            "status": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/open/webhooks/:id/test",
        "summary": "手动测试推送（会真的向外部 URL 发一次请求，故按编辑权限控制）",
        "permission": [
          "system:webhook:edit"
        ],
        "isPublic": false,
        "action": "开放 API · 测试 Webhook",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/open/webhooks/1/test\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/open/keys/:id",
        "summary": "更新密钥配置（密钥本体不可改，轮换请删旧建新）",
        "permission": [
          "system:apiKey:edit"
        ],
        "isPublic": false,
        "action": "开放 API · 编辑密钥",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "scopes",
            "in": "body",
            "type": "string[]",
            "required": false,
            "description": "",
            "example": []
          },
          {
            "name": "allowIps",
            "in": "body",
            "type": "string[]",
            "required": false,
            "description": "",
            "example": []
          },
          {
            "name": "expiresAt",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/open/keys/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"scopes\": [],\n      \"allowIps\": [],\n      \"expiresAt\": \"示例值\",\n      \"remark\": \"示例备注\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "name": "log-archive",
            "scopes": [],
            "allowIps": [],
            "expiresAt": "示例值",
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/open/keys/:id/status",
        "summary": "启停密钥",
        "permission": [
          "system:apiKey:edit"
        ],
        "isPublic": false,
        "action": "开放 API · 启停密钥",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/open/keys/1/status\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/open/webhooks/:id",
        "summary": "更新订阅（secret 留空 = 不修改）",
        "permission": [
          "system:webhook:edit"
        ],
        "isPublic": false,
        "action": "开放 API · 编辑 Webhook",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "log-archive"
          },
          {
            "name": "url",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "https://example.com"
          },
          {
            "name": "events",
            "in": "body",
            "type": "string[]",
            "required": false,
            "description": "订阅事件名列表；空 = 全部事件",
            "example": []
          },
          {
            "name": "secret",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "签名密钥（更新时留空 = 不修改）",
            "example": "示例值"
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "remark",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例备注"
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/open/webhooks/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"url\": \"https://example.com\",\n      \"events\": [],\n      \"secret\": \"示例值\",\n      \"status\": 1,\n      \"remark\": \"示例备注\"\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "name": "log-archive",
            "url": "https://example.com",
            "events": [],
            "secret": "示例值",
            "status": 1,
            "remark": "示例备注"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/open/keys/:id",
        "summary": "删除密钥（立即失效）",
        "permission": [
          "system:apiKey:remove"
        ],
        "isPublic": false,
        "action": "开放 API · 删除密钥",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/open/keys/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/open/webhooks/:id",
        "summary": "删除订阅",
        "permission": [
          "system:webhook:remove"
        ],
        "isPublic": false,
        "action": "开放 API · 删除 Webhook",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/open/webhooks/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  },
  {
    "group": "数据导入",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/import/records",
        "summary": "导入记录分页",
        "permission": [
          "system:import:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "type",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "status",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "",
            "example": "示例值"
          },
          {
            "name": "page",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/import/records?type=%E7%A4%BA%E4%BE%8B%E5%80%BC&status=%E7%A4%BA%E4%BE%8B%E5%80%BC&page=1&pageSize=1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "type": "示例值",
            "status": "示例值",
            "page": 1,
            "pageSize": 1
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/import/types",
        "summary": "已注册的导入类型（前端下拉）",
        "permission": [
          "system:import:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/import/types?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/import/submit",
        "summary": "上传并入队（立即返回，执行进度见导入记录）",
        "permission": [
          "system:import:add"
        ],
        "isPublic": false,
        "action": "数据导入 · 上传",
        "params": [
          {
            "name": "type",
            "in": "query",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例值"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/import/submit?type=%E7%A4%BA%E4%BE%8B%E5%80%BC\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "type": "示例值"
          }
        }
      }
    ]
  },
  {
    "group": "租户管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/tenants",
        "summary": "平台租户列表与总开关",
        "permission": [],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/tenants?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/tenants",
        "summary": "开通企业及管理员",
        "permission": [],
        "isPublic": false,
        "action": "租户管理 · 开通企业",
        "params": [
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "企业名称",
            "example": "log-archive"
          },
          {
            "name": "enabled",
            "in": "body",
            "type": "boolean",
            "required": true,
            "description": "企业状态",
            "example": true
          },
          {
            "name": "userLimit",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "用户上限，包含管理员",
            "example": 1
          },
          {
            "name": "expiresAt",
            "in": "body",
            "type": "string | null",
            "required": false,
            "description": "到期时间，空表示长期",
            "example": "示例值"
          },
          {
            "name": "features",
            "in": "body",
            "type": "string[]",
            "required": true,
            "description": "选配功能",
            "example": []
          },
          {
            "name": "code",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "企业登录编码",
            "example": "示例值"
          },
          {
            "name": "adminName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "初始管理员账号",
            "example": "示例值"
          },
          {
            "name": "password",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "首次登录后需修改的密码",
            "example": "123456"
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/tenants\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"enabled\": true,\n      \"userLimit\": 1,\n      \"expiresAt\": \"示例值\",\n      \"features\": [],\n      \"code\": \"示例值\",\n      \"adminName\": \"示例值\",\n      \"password\": \"123456\"\n    }'",
          "requestBody": {
            "name": "log-archive",
            "enabled": true,
            "userLimit": 1,
            "expiresAt": "示例值",
            "features": [],
            "code": "示例值",
            "adminName": "示例值",
            "password": "123456"
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/tenants/:id",
        "summary": "修改企业状态、有效期、人数上限及功能",
        "permission": [],
        "isPublic": false,
        "action": "租户管理 · 编辑企业",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "name",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "企业名称",
            "example": "log-archive"
          },
          {
            "name": "enabled",
            "in": "body",
            "type": "boolean",
            "required": true,
            "description": "企业状态",
            "example": true
          },
          {
            "name": "userLimit",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "用户上限，包含管理员",
            "example": 1
          },
          {
            "name": "expiresAt",
            "in": "body",
            "type": "string | null",
            "required": false,
            "description": "到期时间，空表示长期",
            "example": "示例值"
          },
          {
            "name": "features",
            "in": "body",
            "type": "string[]",
            "required": true,
            "description": "选配功能",
            "example": []
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/tenants/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"name\": \"log-archive\",\n      \"enabled\": true,\n      \"userLimit\": 1,\n      \"expiresAt\": \"示例值\",\n      \"features\": []\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "name": "log-archive",
            "enabled": true,
            "userLimit": 1,
            "expiresAt": "示例值",
            "features": []
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/tenants/admin-mfa",
        "summary": "要求平台超级管理员和企业管理员完成二次验证",
        "permission": [],
        "isPublic": false,
        "action": "租户管理 · 设置管理员二次验证",
        "params": [
          {
            "name": "enabled",
            "in": "body",
            "type": "boolean",
            "required": true,
            "description": "是否开启对应策略",
            "example": true
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/tenants/admin-mfa\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"enabled\": true\n    }'",
          "requestBody": {
            "enabled": true
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/tenants/mode",
        "summary": "启用或关闭多租户",
        "permission": [],
        "isPublic": false,
        "action": "租户管理 · 切换多租户",
        "params": [
          {
            "name": "enabled",
            "in": "body",
            "type": "boolean",
            "required": true,
            "description": "是否开启对应策略",
            "example": true
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/tenants/mode\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"enabled\": true\n    }'",
          "requestBody": {
            "enabled": true
          }
        }
      }
    ]
  },
  {
    "group": "部门/岗位管理",
    "endpoints": [
      {
        "method": "GET",
        "path": "/api/depts",
        "summary": "部门列表（tree=1 时返回树）",
        "permission": [
          "system:dept:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "deptName",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "status",
            "in": "query",
            "type": "number",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "tree",
            "in": "query",
            "type": "string",
            "required": false,
            "description": "动态查询条件（运行时从 query 对象读取，类型依实现）"
          },
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/depts?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/depts/:id",
        "summary": "部门详情",
        "permission": [
          "system:dept:query"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/depts/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      },
      {
        "method": "GET",
        "path": "/api/depts/tree",
        "summary": "完整部门树（上级选择）",
        "permission": [
          "system:dept:list"
        ],
        "isPublic": false,
        "action": "",
        "params": [
          {
            "name": "page",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "页码，从 1 开始",
            "example": 1
          },
          {
            "name": "pageSize",
            "in": "query",
            "type": "integer",
            "required": false,
            "description": "每页条数",
            "example": 10
          }
        ],
        "examples": {
          "curl": "curl -X GET \"http://localhost:3100/api/depts/tree?page=1&pageSize=10\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "query": {
            "page": 1,
            "pageSize": 10
          }
        }
      },
      {
        "method": "POST",
        "path": "/api/depts",
        "summary": "新增部门",
        "permission": [
          "system:dept:add"
        ],
        "isPublic": false,
        "action": "部门/岗位管理 · 新增",
        "params": [
          {
            "name": "parentId",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "deptType",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "类型：1 部门 / 2 岗位（岗位为叶子节点，不能再挂下级）",
            "example": 1
          },
          {
            "name": "deptName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例部门"
          },
          {
            "name": "leader",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "张三"
          },
          {
            "name": "phone",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "13800138000"
          },
          {
            "name": "email",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "demo@example.com"
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X POST \"http://localhost:3100/api/depts\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"parentId\": 1,\n      \"deptType\": 1,\n      \"deptName\": \"示例部门\",\n      \"leader\": \"张三\",\n      \"phone\": \"13800138000\",\n      \"email\": \"demo@example.com\",\n      \"sort\": 1,\n      \"status\": 1\n    }'",
          "requestBody": {
            "parentId": 1,
            "deptType": 1,
            "deptName": "示例部门",
            "leader": "张三",
            "phone": "13800138000",
            "email": "demo@example.com",
            "sort": 1,
            "status": 1
          }
        }
      },
      {
        "method": "PUT",
        "path": "/api/depts/:id",
        "summary": "编辑部门",
        "permission": [
          "system:dept:edit"
        ],
        "isPublic": false,
        "action": "部门/岗位管理 · 编辑",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          },
          {
            "name": "parentId",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "deptType",
            "in": "body",
            "type": "number",
            "required": true,
            "description": "类型：1 部门 / 2 岗位（岗位为叶子节点，不能再挂下级）",
            "example": 1
          },
          {
            "name": "deptName",
            "in": "body",
            "type": "string",
            "required": true,
            "description": "",
            "example": "示例部门"
          },
          {
            "name": "leader",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "张三"
          },
          {
            "name": "phone",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "13800138000"
          },
          {
            "name": "email",
            "in": "body",
            "type": "string",
            "required": false,
            "description": "",
            "example": "demo@example.com"
          },
          {
            "name": "sort",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          },
          {
            "name": "status",
            "in": "body",
            "type": "number",
            "required": false,
            "description": "",
            "example": 1
          }
        ],
        "examples": {
          "curl": "curl -X PUT \"http://localhost:3100/api/depts/1\" \\\n  -H \"Authorization: Bearer <accessToken>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n      \"parentId\": 1,\n      \"deptType\": 1,\n      \"deptName\": \"示例部门\",\n      \"leader\": \"张三\",\n      \"phone\": \"13800138000\",\n      \"email\": \"demo@example.com\",\n      \"sort\": 1,\n      \"status\": 1\n    }'",
          "pathParams": {
            "id": "1"
          },
          "requestBody": {
            "parentId": 1,
            "deptType": 1,
            "deptName": "示例部门",
            "leader": "张三",
            "phone": "13800138000",
            "email": "demo@example.com",
            "sort": 1,
            "status": 1
          }
        }
      },
      {
        "method": "DELETE",
        "path": "/api/depts/:id",
        "summary": "删除部门",
        "permission": [
          "system:dept:remove"
        ],
        "isPublic": false,
        "action": "部门/岗位管理 · 删除",
        "params": [
          {
            "name": "id",
            "in": "path",
            "type": "string",
            "required": true,
            "description": "",
            "example": "1"
          }
        ],
        "examples": {
          "curl": "curl -X DELETE \"http://localhost:3100/api/depts/1\" \\\n  -H \"Authorization: Bearer <accessToken>\"",
          "pathParams": {
            "id": "1"
          }
        }
      }
    ]
  }
];
