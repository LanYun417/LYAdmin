import type { PageResult } from '@/types/api';
import type { FieldKey } from '@/components/ProForm/types';

export interface TableColumn<T extends object> {
  prop: FieldKey<T>;
  label: string;
  width?: number | string;
  minWidth?: number | string;
  align?: 'left' | 'center' | 'right';
  tooltip?: boolean;
  /** 在列设置里不能隐藏。 */
  required?: boolean;
  defaultVisible?: boolean;
  formatter?: (row: T, index: number) => string | number;
}
export type TableRequest<T extends object, Q extends object> = (
  query: Q & { page: number; pageSize: number },
) => Promise<PageResult<T> | T[]>;
