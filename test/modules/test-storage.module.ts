import { Module } from '@nestjs/common'

import { EnvModule } from '@/infra/env/env.module'
import { StorageModule } from '@/infra/storage/storage.module'
import { SupabaseStorageService } from '@/infra/storage/supabase-storage.service'

@Module({
  imports: [EnvModule, StorageModule],
  providers: [SupabaseStorageService],
  exports: [StorageModule, SupabaseStorageService],
})
export class TestStorageModule {}
