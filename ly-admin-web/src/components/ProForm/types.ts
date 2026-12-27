import type { DictOptionsProps, DictValue } from '@/composables/useDictOptions';

export type FieldKey<T extends object> = Extract<keyof T, string>;
export type FieldOption = { label: string; value: DictValue; disabled?: boolean };
/** 支持的控件刻意收敛，业务控件通过同名插槽提供。 */
export type FormField<T extends object> = {
  prop: FieldKey<T>;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  /** 独占一行 */
  full?: boolean;
} & (
  | { kind?: 'text' | 'textarea'; maxlength?: number }
  | { kind: 'select'; options: FieldOption[] }
  | ({ kind: 'dict' } & DictOptionsProps)
  | { kind: 'number'; min?: number; max?: number; precision?: number }
  | { kind: 'amount'; precision?: number; negative?: boolean; currency?: string }
  | { kind: 'date' | 'switch' | 'slot' }
);
