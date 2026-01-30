import { Module } from '@nestjs/common'

import { DatabaseModule } from '../database/database.module'
import { EnvModule } from '../env/env.module'
import { StorageModule } from '../storage/storage.module'
import { DatabaseHealthService } from './database.health'
import { HealthService } from './health.service'
import { KafkaHealthService } from './kafka.health'
import { StorageHealthService } from './storage.health'

@Module({
  imports: [DatabaseModule, EnvModule, StorageModule],
  providers: [
    DatabaseHealthService,
    StorageHealthService,
    KafkaHealthService,
    HealthService,
  ],
  exports: [
    DatabaseHealthService,
    StorageHealthService,
    KafkaHealthService,
    HealthService,
  ],
})
export class HealthModule {}
