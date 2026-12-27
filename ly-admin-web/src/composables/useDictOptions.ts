import { useDict } from './useDict';
import type { DictDataItem } from '@/types/api';

export interface DictOptionsProps {
  /** 指定 options 时使用本地选项，不访问字典接口。 */
  dictType?: string;
  options?: DictDataItem[];
  valueType?: 'string' | 'number' | 'boolean';
}

export type DictValue = string | number | boolean;

function convert(value: string, kind: DictOptionsProps['valueType']): DictValue | undefined {
  if (kind === 'number') {
    if (!value.trim()) return;
    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
  }
  if (kind === 'boolean') {
    if (value === '1' || value === 'true') return true;
    if (value === '0' || value === 'false') return false;
    return;
  }
  return value;
}

export function useDictOptions(props: DictOptionsProps) {
  const { options, loading, reload } = useDict(() => (props.options ? '' : (props.dictType ?? '')));
  const items = computed(() => {
    const kind = props.valueType ?? (props.dictType === 'sys_common_status' ? 'number' : 'string');
    const choices = new Map<DictValue, string>();
    for (const item of props.options ?? options.value) {
      const value = convert(item.value, kind);
      if (value !== undefined && !choices.has(value)) choices.set(value, item.label);
    }
    return Array.from(choices, ([value, label]) => ({ value, label }));
  });
  return { items, loading, reload };
}
