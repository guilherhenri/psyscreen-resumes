import { Injectable, Logger } from '@nestjs/common'
import { type Admin, Kafka } from 'kafkajs'

import { EnvService } from '../env/env.service'

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy'
  latency?: number
  error?: string
  timestamp: Date
}

@Injectable()
export class KafkaHealthService {
  private readonly logger = new Logger(KafkaHealthService.name)
  private readonly kafka: Kafka
  private readonly admin: Admin

  constructor(private readonly envService: EnvService) {
    const kafkaBroker = this.envService.get('KAFKA_BROKER')

    this.kafka = new Kafka({
      clientId: 'documents-health-check',
      brokers: [kafkaBroker],
    })

    this.admin = this.kafka.admin()
  }

  async checkHealth(): Promise<HealthCheckResult> {
    const startTime = Date.now()

    try {
      await this.admin.connect()
      const metadata = await this.admin.fetchTopicMetadata()
      await this.admin.disconnect()

      const latency = Date.now() - startTime

      this.logger.log(
        `Kafka health check passed - ${latency}ms - ${metadata.topics.length} topics found`
      )

      return {
        status: 'healthy',
        latency,
        timestamp: new Date(),
      }
    } catch (error) {
      const latency = Date.now() - startTime
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error'

      this.logger.error(
        `Kafka health check failed - ${latency}ms: ${errorMessage}`
      )

      return {
        status: 'unhealthy',
        latency,
        error: errorMessage,
        timestamp: new Date(),
      }
    }
  }

  async onModuleDestroy() {
    try {
      await this.admin.disconnect()
    } catch (error) {
      this.logger.warn('Failed to disconnect Kafka admin client', error)
    }
  }
}
