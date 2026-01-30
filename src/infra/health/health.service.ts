import { Injectable, Logger } from '@nestjs/common'

import {
  DatabaseHealthService,
  type HealthCheckResult,
} from './database.health'
import {
  type HealthCheckResult as KafkaHealthCheckResult,
  KafkaHealthService,
} from './kafka.health'
import {
  type HealthCheckResult as StorageHealthCheckResult,
  StorageHealthService,
} from './storage.health'

export interface OverallHealthResult {
  status: 'healthy' | 'unhealthy' | 'degraded'
  services: {
    database: HealthCheckResult
    storage: StorageHealthCheckResult
    kafka: KafkaHealthCheckResult
  }
  timestamp: Date
}

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name)

  constructor(
    private readonly databaseHealth: DatabaseHealthService,
    private readonly storageHealth: StorageHealthService,
    private readonly kafkaHealth: KafkaHealthService
  ) {}

  async checkOverallHealth(): Promise<OverallHealthResult> {
    this.logger.log('Starting overall health check...')

    const [database, storage, kafka] = await Promise.allSettled([
      this.databaseHealth.checkHealth(),
      this.storageHealth.checkHealth(),
      this.kafkaHealth.checkHealth(),
    ])

    const services = {
      database: this.getServiceResult(database),
      storage: this.getServiceResult(storage),
      kafka: this.getServiceResult(kafka),
    }

    const unhealthyCount = Object.values(services).filter(
      (service) => service.status === 'unhealthy'
    ).length

    let status: 'healthy' | 'unhealthy' | 'degraded'

    if (unhealthyCount === 0) {
      status = 'healthy'
    } else if (unhealthyCount === 3) {
      status = 'unhealthy'
    } else {
      status = 'degraded'
    }

    const result: OverallHealthResult = {
      status,
      services,
      timestamp: new Date(),
    }

    this.logger.log(
      `Health check completed: ${status} - Database: ${services.database.status}, Storage: ${services.storage.status}, Kafka: ${services.kafka.status}`
    )

    return result
  }

  private getServiceResult(
    result: PromiseSettledResult<HealthCheckResult>
  ): HealthCheckResult {
    if (result.status === 'fulfilled') {
      return result.value
    }

    return {
      status: 'unhealthy' as const,
      error: result.reason?.message || 'Unknown error',
      timestamp: new Date(),
    }
  }
}
