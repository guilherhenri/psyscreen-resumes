import { Module } from '@nestjs/common'

import { Uploader } from '@/domain/application/storage/uploader'

import { EnvModule } from '../env/env.module'
import { SupabaseStorageService } from './supabase-storage.service'

@Module({
  imports: [EnvModule],
  providers: [
    {
      provide: Uploader,
      useClass: SupabaseStorageService,
    },
  ],
  exports: [Uploader],
})
export class StorageModule {}
