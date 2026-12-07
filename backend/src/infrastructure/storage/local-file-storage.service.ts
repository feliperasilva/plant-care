import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  FileStoragePort,
  SaveFileInput,
} from '../../common/contracts/file-storage.port';

const DEFAULT_UPLOADS_DIR = './uploads';
const PUBLIC_UPLOADS_PREFIX = '/uploads/';

/**
 * Stores uploaded files on local disk (Docker volume friendly).
 */
@Injectable()
export class LocalFileStorageService implements FileStoragePort {
  private readonly logger = new Logger(LocalFileStorageService.name);
  private readonly baseDir: string;

  constructor() {
    const rawDir = process.env.UPLOADS_DIR?.trim() || DEFAULT_UPLOADS_DIR;
    this.baseDir = path.resolve(rawDir);
  }

  async save(input: SaveFileInput): Promise<string> {
    const safeFolder = input.folder.replace(/[^a-zA-Z0-9_-]/g, '');
    const targetDir = path.join(this.baseDir, safeFolder);
    await mkdir(targetDir, { recursive: true });

    const filename = `${randomUUID()}${input.extension}`;
    const fullPath = path.join(targetDir, filename);
    await writeFile(fullPath, input.buffer);

    return `${PUBLIC_UPLOADS_PREFIX}${safeFolder}/${filename}`;
  }

  async delete(fileUrl: string): Promise<void> {
    if (!fileUrl.startsWith(PUBLIC_UPLOADS_PREFIX)) {
      return;
    }

    const relativePath = fileUrl.slice(PUBLIC_UPLOADS_PREFIX.length);
    const resolvedPath = path.resolve(this.baseDir, relativePath);

    if (!resolvedPath.startsWith(`${this.baseDir}${path.sep}`)) {
      this.logger.warn(`Blocked unsafe file delete path: ${fileUrl}`);
      return;
    }

    try {
      await unlink(resolvedPath);
    } catch (error) {
      const nodeError = error as NodeJS.ErrnoException;
      if (nodeError.code !== 'ENOENT') {
        this.logger.warn(
          `Failed to remove file "${fileUrl}": ${nodeError.message}`,
        );
      }
    }
  }
}
