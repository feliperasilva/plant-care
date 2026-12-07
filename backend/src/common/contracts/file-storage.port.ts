export const FILE_STORAGE_PORT = Symbol('FILE_STORAGE_PORT');

export interface SaveFileInput {
  folder: string;
  buffer: Buffer;
  extension: string;
}

/**
 * Abstraction for object/file storage providers (DIP).
 */
export interface FileStoragePort {
  save(input: SaveFileInput): Promise<string>;
  delete(fileUrl: string): Promise<void>;
}
