/**
 * 数据库备份服务。
 * 模块职责：把 scripts/db-backup.mjs 的列目录 / 备份 / 恢复校验 / 删除能力暴露为后台接口。
 *
 * 安全：
 * - 备份文件名只允许固定字符集（防路径穿越）；
 * - 全部通过 execFile 调用固定脚本，不拼接 shell 命令（防命令注入）；
 * - 备份目录固定在 ly-admin-api/backups，不接受外部路径参数。
 */
import { Injectable } from '@nestjs/common';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { AppException } from '../../common/exception/app.exception.js';

export interface BackupItem {
  name: string;
  bytes: number;
  createdAt: Date;
}

const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*\.sql\.gz$/;

@Injectable()
export class BackupService {
  private readonly apiDir = process.cwd();
  private readonly backupDir = path.join(this.apiDir, 'backups');
  private readonly scriptPath = path.join(this.apiDir, '..', 'scripts', 'db-backup.mjs');

  private assertName(name: string): string {
    if (!NAME_PATTERN.test(name) || path.basename(name) !== name) {
      throw AppException.badRequest('备份文件名非法');
    }
    const full = path.join(this.backupDir, name);
    if (path.dirname(full) !== this.backupDir) {
      throw AppException.badRequest('备份文件名非法');
    }
    return full;
  }

  private runScript(args: string[], timeoutMs: number): Promise<{ ok: boolean; output: string }> {
    return new Promise((resolve) => {
      execFile(
        'node',
        [this.scriptPath, ...args],
        { cwd: this.apiDir, timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 },
        (error, stdout, stderr) => {
          const output = `${stdout ?? ''}${stderr ?? ''}`.trim().slice(0, 2000);
          resolve({ ok: !error, output });
        },
      );
    });
  }

  /** 列出现有备份（新→旧）。 */
  list(): BackupItem[] {
    if (!fs.existsSync(this.backupDir)) {
      return [];
    }
    return fs
      .readdirSync(this.backupDir)
      .filter((name) => NAME_PATTERN.test(name))
      .map((name) => {
        const stat = fs.statSync(path.join(this.backupDir, name));
        return { name, bytes: stat.size, createdAt: stat.mtime };
      })
      .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
  }

  /** 立即创建一份备份（同步等待脚本完成）。 */
  async create(): Promise<{ name: string; output: string }> {
    fs.mkdirSync(this.backupDir, { recursive: true });
    const result = await this.runScript([], 300_000);
    if (!result.ok) {
      throw AppException.badRequest(`备份失败：${result.output || '脚本执行异常'}`);
    }
    const latest = this.list()[0];
    if (!latest) {
      throw AppException.badRequest('备份失败：未生成备份文件');
    }
    return { name: latest.name, output: result.output };
  }

  /** 恢复校验（导入临时库核对表数量）。 */
  async verify(name: string): Promise<{ ok: boolean; output: string }> {
    const full = this.assertName(name);
    if (!fs.existsSync(full)) {
      throw AppException.notFound('备份文件不存在');
    }
    return this.runScript(['--verify', name], 300_000);
  }

  /** 删除指定备份。 */
  remove(name: string): void {
    const full = this.assertName(name);
    if (!fs.existsSync(full)) {
      throw AppException.notFound('备份文件不存在');
    }
    fs.rmSync(full, { force: true });
  }
}
