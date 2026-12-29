---
name: ly-admin-dev
description: 在 ly-admin 仓库中进行二次开发、修复和验证。用于定位 Vue 3 页面与 NestJS 接口，新增或调整业务模块、Prisma 数据模型、动态菜单、角色权限和多租户功能，优化弱网加载、小连接池、并发写入和实时推送，以及排查本项目的联调、构建和部署问题。
---

# ly-admin 二次开发

从仓库根目录工作。先用 `package.json`、`ly-admin-api/` 和 `ly-admin-web/` 确认项目。参考文中的命令均从根目录执行，文件名按仓库内大小写书写。即使工具没有技能加载器，也可直接按这里的相对链接读取 Markdown。

## 先定位，再决定改动范围

1. 从用户要完成的操作确定入口、使用者和可验证的结果。先看 `git status --short` 和涉及文件的已有差异，保留他人的工作。咨询、分析和实现按用户要求区分。
2. 已知模块名时运行下面的只读脚本。用 `--list` 查看模块名。脚本只寻找静态引用，未命中时再按页面文案、权限码、接口路径或模型名查找。无需启动应用。

   ```sh
   node .agents/skills/ly-admin-dev/scripts/locate.mjs config
   node .agents/skills/ly-admin-dev/scripts/locate.mjs --components
   node .agents/skills/ly-admin-dev/scripts/locate.mjs --component ProTable
   ```

3. 沿已有功能追踪页面、`src/api`、控制器、服务、模型和测试，选最接近的实现。修改契约时同时查详情、下拉选项、导入导出、缓存和其他调用方。只改受影响的部分。若文档与当前版本不同，以实际源码、脚本和可复现的测试为准，说明影响。
4. 确定数据属于平台、企业、部门还是本人。把可用功能、菜单/接口权限、数据范围分别落实。涉及持久化前核对数据库目标，应用启动也会写种子数据。
5. 补能验证需求的测试，先跑相关检查，再按变更范围扩大。说明哪些行为已验证、哪些受环境限制，以及存量用户是否需要迁移、重新授权或重新登录。发布、提交和推送遵循当前协作者的要求与授权。

## 按任务读取

| 当前任务                                   | 阅读内容                                            |
| ------------------------------------------ | --------------------------------------------------- |
| 初次上手、找同类模块、运行环境、生成器     | [环境与代码地图](references/project.md)             |
| 调整已有功能、新增完整业务模块             | [参数筛选和设备台账两个实例](references/recipes.md) |
| NestJS 接口、DTO、事务、错误、接口文档     | [服务端开发](references/backend.md)                 |
| Vue 页面、表单、动态路由、移动端、性能     | [前端开发](references/frontend.md)                  |
| Prisma 模型、迁移、种子和已有库升级        | [数据变更](references/database.md)                  |
| 身份、菜单、授权、数据权限、租户开关和隔离 | [权限与多租户](references/access.md)                |
| 日志、文件、批量导入、导出、任务、推送     | [公共能力](references/services.md)                  |
| 首屏与弱网、接口性能、连接池、过载与并发   | [性能测量与并发回归](references/performance.md)     |
| 选择测试、排错、CI、构建与部署             | [验证与交付](references/verification.md)            |

跨端需求先看实例，再按缺口查对应专题。已有详细规范位于 `knowledge/`，用各专题末尾的文件名定位，避免一次加载全部文档、生成代码或构建产物。
