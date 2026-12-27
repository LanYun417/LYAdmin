export interface ImportReport {
  total: number;
  created: number;
  failed: Array<{ line: number; message: string; label?: string }>;
}
export interface ImportOptions {
  request: (file: File) => Promise<ImportReport>;
  extensions?: string[];
  maxSize?: number;
  downloadTemplate?: () => Promise<void>;
  columnLabel?: string;
}
