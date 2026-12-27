export interface RemoteQuery {
  keyword: string;
  page: number;
  pageSize: number;
}

export interface RemoteOption<T extends string | number = string | number> {
  label: string;
  value: T;
  disabled?: boolean;
}

export type LoadOptions<T extends string | number = string | number> = (
  query: RemoteQuery,
) => Promise<RemoteOption<T>[] | { list: RemoteOption<T>[]; total: number }>;
