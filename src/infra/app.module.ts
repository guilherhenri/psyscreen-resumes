import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { envSchema } from './env/env'
import { HandlersModule } from './handlers/handlers.module'
import { HealthModule } from './health/health.module'
// import { LoggingModule } from './logging/logging.module'
// import { MonitoringModule } from './monitoring/monitoring.module'
// import { RetryModule } from './retry/retry.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      validate: (env) => envSchema.parse(env),
      isGlobal: true,
    }),
    // LoggingModule,
    // RetryModule,
    // MonitoringModule,
    HandlersModule,
    HealthModule,
  ],
})
export class AppModule {}
