# 服务端开发

路径相对 `ly-admin-api/`。普通增删改查先读 `src/modules/config/config.controller.ts` 与 `config.service.ts`，涉及数据范围再看 `src/modules/users/users.service.ts`。个人收件箱的访问策略见 `src/modules/notice/notice.controller.ts`，不可照搬到管理接口。

## 请求和模块

1. `src/app.setup.ts` 设置 `api` 前缀、请求体解析、全局校验和静态服务。`src/app.module.ts` 注册中间件、身份和权限守卫、统一响应、操作日志与异常过滤器。新增端点通常只写相对路径，例如 `@Controller('configs')` 配合 `@Get(':id')`。
2. 在 `src/modules/<域>/` 放 `*.module.ts`、`*.controller.ts`、`*.service.ts` 和 `dto/`。控制器负责协议与访问声明，服务负责规则、查询和事务。模块注册 `controllers`、`providers`，按需 `exports`，由消费模块 `imports`。根模块引入新模块，核对实际启动后的注册情况。
3. 后端 TypeScript 使用 ESM，相对源码导入以 `.js` 结尾。纯类型用 `import type`。Nest 依赖注入使用的类、校验管道需要的 DTO 和运行时装饰器保留值导入，避免运行时缺少元数据。
4. 为每个管理动作确定 `@RequirePermissions`，写入按现有约定加 `@OperationLog`，用 `@CurrentUser()` 取操作者。路由若同时有 `search`、`export` 和 `:id`，优先声明固定路径。核对 [权限与多租户](access.md) 中的控制器和方法名匹配。

## 输入与查询

- 请求体用 class-validator DTO。`ValidationPipe` 开启 `whitelist`、`transform` 和隐式转换，未装饰属性可能被剥离。按字段指定类型、长度、枚举、数组上限及每项规则，数字可显式 `@Type(() => Number)`。区分未传、空串、`null`、`false` 和 `0`。对布尔字符串定义明确解析规则。编辑 DTO 排除只读键，更新前挑选可写字段。
- 路径数字 ID 复用 `src/common/dto/id-param.dto.ts`。列表常用 `@Query() query: Record<string, unknown>` 配合 `src/common/utils/utils.ts` 的 `readString`、`readNumber` 和 `parsePagination`。原始查询对象仍需自行校验枚举与排序白名单，特别检查非法筛选是否会扩大范围。
- `parsePagination` 返回 `page/pageSize/offset/limit`。使用 `skip: offset`、`take: limit`，默认页长 10，上限 100。将业务筛选、归属和可见范围合并到同一个 `where`，并行执行互相独立的 `findMany` 与 `count`，用 `buildPageResult(list, total, page, pageSize)` 返回。对同一时间的记录追加唯一 ID 做稳定排序。
- 模型访问注入 `PrismaService`。固定选择列、批量查关联、限制结果数。检查列表、详情及导出在相同条件下的可见数据。大结果集考虑按主键分批或流式输出。增加索引前核实真实的筛选、排序、分页与写入开销。

## 写操作

- 在服务内检查不可变字段、状态迁移和引用对象的可用范围。改多张关联表时进入 `this.prisma.$transaction(async (tx) => …)`，所有需原子提交的读写使用同一 `tx`。避免事务内远程请求和无界循环。并发创建靠数据库唯一约束兜底，将已知冲突转为业务异常。
- 对并发敏感设置，参考 `ConfigService.updateConfig` 更新平台日志文件上限时的行锁、原值比对和联合校验。提交成功后再使相应缓存失效、发事件。需显示操作前后差异的字段用 `src/common/log/operation-snapshot.ts` 的 `recordBefore`、`recordAfter`，先裁剪敏感信息。
- 容量、金额和 ID 跨数据库、JSON 和表单时明确精度及单位。现有数字 ID 入库常用 `BigInt(id)`，返回时按公开类型映射。可能超过安全整数的值应约定字符串格式并同步调用端。不要直接返回包含 BigInt、密码散列或内部标记的整行。

## 返回值与文档

| 场景           | 项目写法                                                                                                                                                 |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 普通 JSON      | 直接返回业务值，`ResponseInterceptor` 产生 `{ code: 200, message, data }`。成功 POST 也由 `OkExpressAdapter` 统一为 HTTP 200                             |
| 自定义成功提示 | 返回 `ResponseEnvelope<T>`，例如 `{ __raw: true, data: null, message: '删除成功' }`。该内部标志仍会经过正常包装                                          |
| 业务失败       | 使用 `AppException.badRequest/forbidden/notFound/conflict` 等，交给 `src/common/exception/all-exceptions.filter.ts` 处理。对调用方验证状态、业务码和提示 |
| CSV、二进制等  | 参照下载控制器的 `@RawResponse()`、响应头与流结束处理，验证错误分支回到可读错误消息                                                                      |

修改接口时写清控制器方法的 JSDoc、请求 DTO 和返回类型。`pnpm --dir ly-admin-api run docs:gen` 从源码生成 `src/modules/docs/api-docs.generated.ts` 与 `openapi.generated.ts`，核对受影响端点、权限、字段和示例。动态解析的查询参数需要额外核实文档输出。同步 Web 类型、调用方和契约测试。仅改业务实现时按实际差异决定是否更新生成物。

可查 `knowledge/后端开发规范/04-分层与模块约定.md`、`06-响应与异常.md`、`08-DTO与校验.md`、`14-接口文档.md`。
