import { Global, Module } from '@nestjs/common';
import { FILE_STORAGE_PORT } from '../../common/contracts/file-storage.port';
import { LocalFileStorageService } from './local-file-storage.service';

@Global()
@Module({
  providers: [
    LocalFileStorageService,
    {
      provide: FILE_STORAGE_PORT,
      useExisting: LocalFileStorageService,
    },
  ],
  exports: [FILE_STORAGE_PORT, LocalFileStorageService],
})
export class StorageModule {}
