import { Injectable } from '@nestjs/common'
import { ClientKafka } from '@nestjs/microservices'

import { AppLogger } from '@/infra/logging/app-logger.service'

export interface MetricEvent {
  timestamp: string
  service: string
  metric: string
  value: number
  labels: Record<string, string>
  type: 'counter' | 'gauge' | 'histogram'
}

@Injectable()
export class KafkaMetricsPublisher {
  constructor(
    private readonly kafkaClient: ClientKafka,
    private readonly logger: AppLogger
  ) {}

  async publishDocumentProcessingMetric(
    documentType: string,
    status: 'success' | 'error',
    duration: number
  ): Promise<void> {
    const metric: MetricEvent = {
      timestamp: new Date().toISOString(),
      service: 'documents-service',
      metric: 'document_processing_duration_seconds',
      value: duration,
      labels: {
        document_type: documentType,
        status,
      },
      type: 'histogram',
    }

    await this.publishMetric(metric)
  }

  async publishDocumentProcessingError(
    documentType: string,
    errorType: string
  ): Promise<void> {
    const metric: MetricEvent = {
      timestamp: new Date().toISOString(),
      service: 'documents-service',
      metric: 'document_processing_errors_total',
      value: 1,
      labels: {
        document_type: documentType,
        error_type: errorType,
      },
      type: 'counter',
    }

    await this.publishMetric(metric)
  }

  async publishCircuitBreakerState(
    serviceName: string,
    state: 'CLOSED' | 'OPEN' | 'HALF_OPEN'
  ): Promise<void> {
    const stateValue = state === 'CLOSED' ? 0 : state === 'OPEN' ? 1 : 2

    const metric: MetricEvent = {
      timestamp: new Date().toISOString(),
      service: 'documents-service',
      metric: 'circuit_breaker_state',
      value: stateValue,
      labels: {
        service: serviceName,
      },
      type: 'gauge',
    }

    await this.publishMetric(metric)
  }

  async publishDatabaseConnections(count: number): Promise<void> {
    const metric: MetricEvent = {
      timestamp: new Date().toISOString(),
      service: 'documents-service',
      metric: 'database_active_connections',
      value: count,
      labels: {},
      type: 'gauge',
    }

    await this.publishMetric(metric)
  }

  async publishCustomMetric(
    metricName: string,
    value: number,
    labels: Record<string, string> = {},
    type: 'counter' | 'gauge' | 'histogram' = 'gauge'
  ): Promise<void> {
    const metric: MetricEvent = {
      timestamp: new Date().toISOString(),
      service: 'documents-service',
      metric: metricName,
      value,
      labels,
      type,
    }

    await this.publishMetric(metric)
  }

  private async publishMetric(metric: MetricEvent): Promise<void> {
    try {
      this.kafkaClient.emit('metrics.events', {
        key: `${metric.service}:${metric.metric}`,
        value: metric,
      })

      this.logger.logWithFields(
        `Metric published to Kafka: ${metric.metric}`,
        {
          metric: metric.metric,
          value: metric.value,
          labels: metric.labels,
        },
        'KafkaMetricsPublisher'
      )
    } catch (error) {
      this.logger.logError(error as Error, 'KafkaMetricsPublisher', {
        metric: metric.metric,
        value: metric.value,
      })
    }
  }

  // Método para publicar métricas periodicamente (pode ser chamado por um scheduler)
  async publishSystemMetrics(): Promise<void> {
    try {
      // Publica métricas do sistema
      const memoryUsage = process.memoryUsage()

      await this.publishCustomMetric(
        'nodejs_memory_heap_used_bytes',
        memoryUsage.heapUsed,
        {},
        'gauge'
      )
      await this.publishCustomMetric(
        'nodejs_memory_heap_total_bytes',
        memoryUsage.heapTotal,
        {},
        'gauge'
      )
      await this.publishCustomMetric(
        'nodejs_memory_external_bytes',
        memoryUsage.external,
        {},
        'gauge'
      )

      const cpuUsage = process.cpuUsage()
      await this.publishCustomMetric(
        'nodejs_cpu_user_seconds',
        cpuUsage.user / 1000000,
        {},
        'gauge'
      )
      await this.publishCustomMetric(
        'nodejs_cpu_system_seconds',
        cpuUsage.system / 1000000,
        {},
        'gauge'
      )

      this.logger.log(
        'System metrics published to Kafka',
        'KafkaMetricsPublisher'
      )
    } catch (error) {
      this.logger.logError(error as Error, 'KafkaMetricsPublisher', {
        operation: 'publishSystemMetrics',
      })
    }
  }
}
