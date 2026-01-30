import { Injectable, Logger } from '@nestjs/common'
import { DataSource } from 'typeorm'

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy'
  latency?: number
  error?: string
  timestamp: Date
}

@Injectable()
export class DatabaseHealthService {
  private readonly logger = new Logger(DatabaseHealthService.name)

  constructor(private readonly dataSource: DataSource) {}

  async checkHealth(): Promise<HealthCheckResult> {
    const startTime = Date.now()

    try {
      await this.dataSource.query('SELECT 1')
      const latency = Date.now() - startTime

      this.logger.log(`Database health check passed - ${latency}ms`)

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
        `Database health check failed - ${latency}ms: ${errorMessage}`
      )

      return {
        status: 'unhealthy',
        latency,
        error: errorMessage,
        timestamp: new Date(),
      }
    }
  }
}
