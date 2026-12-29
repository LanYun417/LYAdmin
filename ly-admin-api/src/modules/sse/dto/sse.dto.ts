import { IsBoolean, IsIn, IsOptional, IsUUID } from 'class-validator';

/** 主题订阅开关入参。 */
export class SseTopicDto {
  /** 监控指标主题。 */
  @IsIn(['metrics'], { message: '仅支持订阅 metrics 主题' })
  topic!: 'metrics';

  /** 开启或暂停本连接的指标推送。 */
  @IsBoolean({ message: 'enabled 必须为布尔值' })
  enabled!: boolean;

  /** connected 帧返回的连接标识，用于隔离同一账号的标签页。 */
  @IsOptional()
  @IsUUID()
  streamId?: string;
}
