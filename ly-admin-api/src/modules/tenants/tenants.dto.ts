import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { FEATURES } from '../../common/tenant/tenant-context.js';
import {
  PASSWORD_COMPLEXITY_REGEX,
  PASSWORD_COMPLEXITY_MESSAGE,
  PASSWORD_LENGTH_MESSAGE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '../../common/auth/password-policy.js';
import { REGEX } from '../../common/config/constants.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class TenantModeDto {
  /** 是否允许企业登录 */
  @Transform(({ obj, key }) => obj[key])
  @IsBoolean({ message: '请指定开关状态' })
  enabled!: boolean;
}

export class TenantSettingsDto {
  /** 企业名称 */
  @IsString()
  @Transform(trim)
  @IsNotEmpty({ message: '请输入企业名称' })
  @MaxLength(100)
  name!: string;
  /** 企业状态 */
  @Transform(({ obj, key }) => obj[key])
  @IsBoolean()
  enabled!: boolean;
  /** 用户上限，包含管理员 */
  @IsInt()
  @Min(1)
  @Max(1000000)
  userLimit!: number;
  /** 到期时间，空表示长期 */
  @IsOptional()
  @IsISO8601({ strict: true }, { message: '到期时间格式错误' })
  expiresAt?: string | null;
  /** 选配功能 */
  @IsArray()
  @ArrayUnique()
  @IsIn(FEATURES, { each: true, message: '包含不支持的企业功能' })
  features!: string[];
}

export class CreateTenantDto extends TenantSettingsDto {
  /** 企业登录编码 */
  @Transform(trim)
  @Matches(/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,31}$/, {
    message: '企业编码为 3～32 位字母、数字、下划线或短横线，以字母或数字开头',
  })
  code!: string;
  /** 初始管理员账号 */
  @Transform(trim)
  @Matches(REGEX.USERNAME, { message: '管理员账号为 3～20 位字母、数字或下划线' })
  adminName!: string;
  /** 首次登录后需修改的密码 */
  @Transform(trim)
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: PASSWORD_LENGTH_MESSAGE })
  @MaxLength(PASSWORD_MAX_LENGTH, { message: PASSWORD_LENGTH_MESSAGE })
  @Matches(PASSWORD_COMPLEXITY_REGEX, { message: PASSWORD_COMPLEXITY_MESSAGE })
  password!: string;
}
