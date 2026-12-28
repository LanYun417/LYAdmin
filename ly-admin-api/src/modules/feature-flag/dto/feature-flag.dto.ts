import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

/** 新建功能开关。 */
export class CreateFeatureFlagDto {
  @IsString({ message: '开关标识非法' })
  @MinLength(2, { message: '开关标识至少 2 个字符' })
  @MaxLength(64, { message: '开关标识最长 64 个字符' })
  @Matches(/^[a-z][a-z0-9-]*$/, { message: '开关标识只能包含小写字母、数字和短横线，且以字母开头' })
  flagKey!: string;

  @IsString({ message: '开关名称非法' })
  @MinLength(1, { message: '开关名称不能为空' })
  @MaxLength(100, { message: '开关名称最长 100 个字符' })
  name!: string;

  @IsOptional()
  @IsString({ message: '说明非法' })
  @MaxLength(500, { message: '说明最长 500 个字符' })
  description?: string;

  @IsOptional()
  @IsIn([0, 1], { message: '启用状态只能是 0 或 1' })
  enabled?: number;
}

/** 编辑功能开关（名称与说明可改，标识不可改）。 */
export class UpdateFeatureFlagDto {
  @IsOptional()
  @IsString({ message: '开关名称非法' })
  @MinLength(1, { message: '开关名称不能为空' })
  @MaxLength(100, { message: '开关名称最长 100 个字符' })
  name?: string;

  @IsOptional()
  @IsString({ message: '说明非法' })
  @MaxLength(500, { message: '说明最长 500 个字符' })
  description?: string;
}

/** 切换启用状态。 */
export class UpdateFeatureFlagStatusDto {
  @IsIn([0, 1], { message: '启用状态只能是 0 或 1' })
  enabled!: number;
}
