import type { FormField } from '@/components/ProForm/types';

export type EditableColumn<T extends object> = FormField<T> & {
  minWidth?: number;
  readonly?: boolean;
};
