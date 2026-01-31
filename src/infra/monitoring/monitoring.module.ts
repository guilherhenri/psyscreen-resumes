import { Module } from '@nestjs/common'

import { LoggingModule } from '@/infra/logging/logging.module'

import { KafkaMetricsPublisher } from './kafka-metrics-publisher.service'
import { MetricsService } from './metrics.service'

@Module({
  imports: [LoggingModule],
  providers: [MetricsService, KafkaMetricsPublisher],
  exports: [MetricsService, KafkaMetricsPublisher],
})
export class MonitoringModule {}
