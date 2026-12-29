# 复用公共能力

以下后端路径相对 `ly-admin-api/src/`，前端路径相对 `ly-admin-web/src/`。选与任务相关的小节。涉及跨请求处理时同时检查 [身份与租户范围](access.md)。

## 参数和字典

- 可运营的业务设置看 `modules/config/config.service.ts`、`prisma/seed.service.ts` 和前端 `views/system/config/`。确定唯一键、所属工作区、初始值、单位、上下限、谁可查看或修改、何时生效。读取和保存共享校验。保留旧库已调整的值，更新后清理对应缓存。
- 登录用户能读取部分业务配置，敏感配置走受保护的环境配置或项目已有的专用存储。前端隐藏输入值不能代替服务端授权。环境变量改动同步 `ly-admin-api/.env.example`、部署配置示例和文档，不写实际秘密。
- 固定枚举沿用已有类型。需要运营维护的选项用字典，核对 `modules/dict/`、前端 `api/dict.ts` 和 `composables/useDict.ts`，验证禁用项、历史值显示、字典修改后的失效与切换工作区。

## 日志和审计

| 需要改变的行为               | 首先检查                                                                                                   |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 访问记录、慢请求、异步入库   | `common/log/http-access-log.middleware.ts`、`http-log-queue.service.ts`、`trace-id.middleware.ts`          |
| 谁执行了写操作、哪些字段变化 | `operation-log.decorator.ts`、`operation-log.interceptor.ts`、`operation-snapshot.ts`、`operation-diff.ts` |
| 日志列表、删除、下载         | `modules/logs/`、`modules/export/`、前端 `views/log/`                                                      |
| 保留条数、轮换、归档         | `common/log/log-limits.ts`、`log-retention.service.ts`、`file-logger.service.ts`、`log-file-store.ts`      |

- 通过 `common/log/log-privacy.ts` 的 `auditPath`、`metadataOnly`、`isSensitiveField` 统一处理路径和字段。认证、凭据、名单导入等操作只保留审计元数据。新增日志时检查请求、响应、异常和差异快照，避免完整查询串、正文、Cookie、验证码和口令进入日志。排障可用 traceId 关联。
- HTTP、操作、登录、任务四类数据库日志的初始上限分别为 50,000，可通过 `sys.log.http.maxRows`、`sys.log.operation.maxRows`、`sys.log.login.maxRows`、`sys.log.task.maxRows` 在参数管理调整。行数与时间清理并存。核对保留开关、所在工作区、批量写后 `written` 调度和定时任务。异步清理允许短时积压，验证清理完成后保留最新记录以及时间相同时的 ID 顺序。
- 文件日志是平台共享资源。`sys.log.file.maxSizeMiB` 控制单文件，`sys.log.file.totalMaxSizeMiB` 控制原始文件与归档总量。平台管理员更新时需保持正整数和单文件不大于总量。缩容时测试旧文件、归档、并发改值和非法配置。仅用隔离样本目录测试清理。

## 文件和富文本

- 入口在 `modules/files/`，分片流程对照 `chunk-upload.service.ts` 与前端 `utils/chunkedFile.ts`。单文件与分片合并复用 `common/file/upload.config.ts`、`modules/files/files.service.ts` 的文件种类、大小、存储和元数据规则。直传和分片合并经 `storePrepared` 在同一空间内串行提交元数据。校验、计算摘要和清理磁盘在事务外完成。校验上传所有者、分片完整性、合并并发、重复提交、失败清理和空间限制。
- 临时分片目录 `v2.<企业 ID>.<账号 ID>.<标识>` 使用服务端认证上下文。旧版临时分片无法确认所有者，升级后重新选择文件上传，旧目录按过期策略清理。校验状态、写入、取消和合并都按相同范围定位。
- `POST /files/chunk?ack=1` 只确认 `received`，省略参数时兼容旧客户端并返回 `uploaded`。首次上传和恢复都通过 `GET /files/chunk/status` 获取完整序号和 `maxTotalSize`。`sys_file.size` 是有符号 INT，单文件不能超过 2,147,483,647 字节，累计配额仍在短事务中核算。不对直传和合并做网络重放。换号或组件销毁时只中止本地任务，避免以新身份发出清理请求。
- 物理路径与外部 URL 分开。通过 `common/file/storage-layout.ts` 处理相对路径和文件定位，企业文件读取经过 `tenant-assets.ts`。图片处理查 `file-guards.ts`。验证同内容文件在不同企业的归属、下载、缩略图、删除和去重行为。
- 编辑器入口 `components/VditorEditor/`，静态依赖位于 `ly-admin-web/public/vditor/`。保留自托管资源与安全头约束。展示用户内容时使用已有安全渲染方式，处理链接和外部内容的可信范围。

## 导入和导出

- 用户名单看 `modules/users/user-list-import.service.ts` 与 `views/system/user/components/UserListImport.vue`。每行一个姓名，账号和昵称都取该姓名。检查行号、空行、重复、同名账户、共用部门和角色、初始口令规则、可分配范围与人数配额。保留跳过原因，区分整批条件不成立和单行失败。
- 用户 CSV 看 `modules/users/users-import.service.ts`，通用异步导入看 `common/queue/import/import.service.ts` 的 `register` 和 `submit`。复用 `common/utils/csv-parse.ts`，限定文件、记录和并发数量。处理 BOM、引号、换行、重复数据及部分提交后的重试。避免输出包含敏感行的错误明细。
- 流式 CSV 参考 `common/utils/csv-stream.ts` 的 `writeCsvStream`。使用稳定排序、分批读取、正确转义、时区与表格公式安全处理。大数据导出可参考 `modules/export/export-task.service.ts` 的排队、工作区恢复和完成通知。
- 扩展下载中心同步 `EXPORT_MODULES`、DTO、控制器、生成逻辑、前端 `api/exportTask.ts` 与 `composables/useAsyncExport.ts`。现有异步导出重点处理日志。新类型需校验具体模块的导出权限，并约束任务创建人、数据范围、列表、下载、删除、失败重试和过期文件清理。

## 队列、定时任务与实时通知

- 后台队列看 `common/queue/queue.service.ts` 的 `registerHandler`、`enqueue` 与 `consumeDue`。业务提供可重放的处理器和恰当的 `idemKey`，核对失败次数、并发领取、重启恢复和死信。无键任务应各自创建，`!auto:` 前缀的 UUID 由服务生成。相同键属于不同类型或提交人时应返回冲突。不要把整套登录凭据放入持久化载荷。
- 定时任务在 `modules/task/task.registry.ts` 的 `buildTaskRegistry` 注册，调度与运行记录看 `task.service.ts`。复用已有分布式锁与超时策略。先界定平台任务还是逐企业任务，核对停用、重复触发和部分失败后的行为。
- 站内通知看 `modules/notice/notice.service.ts`，明确接收人和部门范围，注意空目标的全员语义。`common/event/event-bus.ts` 向 `modules/sse/sse.service.ts` 传递事件。前端使用 `utils/sse.ts`、`composables/useSse.ts` 和 `store/modules/notice.ts`。确定事件接收范围，避免向所有连接广播私人数据。测试断线重连、登出、企业停用及重复订阅时角标和未读数的一致性。
- 监控订阅依赖 `monitor:server:list` 与连接首帧的 `streamId`。沿用命名心跳事件、慢连接等待 `drain` 和标签页切换时停订的处理，详见[性能与并发](performance.md)。

参考 `knowledge/后端开发规范/09-日志与可观测.md` 和 `10-文件与静态资源.md`。
