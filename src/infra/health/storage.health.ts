import { Injectable, Logger } from '@nestjs/common'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

import { EnvService } from '../env/env.service'

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy'
  latency?: number
  error?: string
  timestamp: Date
}

@Injectable()
export class StorageHealthService {
  private readonly logger = new Logger(StorageHealthService.name)
  private readonly supabase: SupabaseClient

  constructor(private readonly envService: EnvService) {
    const supabaseUrl = this.envService.get('SUPABASE_URL')
    const supabaseServiceRoleKey = this.envService.get(
      'SUPABASE_SERVICE_ROLE_KEY'
    )

    this.supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  }

  async checkHealth(): Promise<HealthCheckResult> {
    const startTime = Date.now()

    try {
      const { error } = await this.supabase.storage.listBuckets()

      const latency = Date.now() - startTime

      if (error) {
        throw new Error(`Supabase storage error: ${error.message}`)
      }

      this.logger.log(`Storage health check passed - ${latency}ms`)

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
        `Storage health check failed - ${latency}ms: ${errorMessage}`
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
