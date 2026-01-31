import { Module } from '@nestjs/common'

import { AppLogger } from '@/infra/logging/app-logger.service'
import { LoggingModule } from '@/infra/logging/logging.module'

import { CircuitBreakerService } from './circuit-breaker.service'
import { RetryService } from './retry.service'
import { DEFAULT_CIRCUIT_BREAKER_OPTIONS } from './retry-options'

@Module({
  imports: [LoggingModule],
  providers: [
    RetryService,
    {
      provide: CircuitBreakerService,
      useFactory: (logger: AppLogger) =>
        new CircuitBreakerService(DEFAULT_CIRCUIT_BREAKER_OPTIONS, logger),
      inject: [AppLogger],
    },
  ],
  exports: [RetryService, CircuitBreakerService],
})
export class RetryModule {}
