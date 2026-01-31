import { Module } from '@nestjs/common'

import { EnvModule } from '@/infra/env/env.module'

import { AppLogger } from './app-logger.service'

@Module({
  imports: [EnvModule],
  providers: [AppLogger],
  exports: [AppLogger],
})
export class LoggingModule {}
