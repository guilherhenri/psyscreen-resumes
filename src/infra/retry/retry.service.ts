import { Injectable } from '@nestjs/common'

import { AppLogger } from '@/infra/logging/app-logger.service'

import type { RetryOptions } from './retry-options'

@Injectable()
export class RetryService {
  constructor(private readonly logger: AppLogger) {}

  async executeWithRetry<T>(
    operation: () => Promise<T>,
    options: Partial<RetryOptions> = {},
    context?: string
  ): Promise<T> {
    const config = {
      maxAttempts: 3,
      baseDelay: 1000,
      maxDelay: 30000,
      backoffMultiplier: 2,
      jitter: true,
      ...options,
    }

    let lastError: Error = new Error('Unknown error')
    let attempt = 0

    while (attempt < config.maxAttempts) {
      attempt++

      try {
        this.logger.logWithFields(
          `Executing operation (attempt ${attempt}/${config.maxAttempts})`,
          {
            attempt,
            maxAttempts: config.maxAttempts,
            context,
          },
          'RetryService'
        )

        const result = await operation()

        if (attempt > 1) {
          this.logger.logWithFields(
            `Operation succeeded after ${attempt} attempts`,
            {
              attempt,
              context,
            },
            'RetryService'
          )
        }

        return result
      } catch (error) {
        lastError = error as Error

        this.logger.logError(lastError, 'RetryService', {
          attempt,
          maxAttempts: config.maxAttempts,
          context,
          willRetry: attempt < config.maxAttempts,
        })

        if (attempt >= config.maxAttempts) {
          break
        }

        const delay = this.calculateDelay(attempt, config)
        this.logger.logWithFields(
          `Waiting ${delay}ms before retry`,
          {
            delay,
            attempt,
            context,
          },
          'RetryService'
        )

        await this.sleep(delay)
      }
    }

    this.logger.logError(
      new Error(
        `Operation failed after ${config.maxAttempts} attempts: ${lastError.message}`
      ),
      'RetryService',
      {
        maxAttempts: config.maxAttempts,
        context,
        finalError: lastError.message,
      }
    )

    throw lastError
  }

  private calculateDelay(attempt: number, config: RetryOptions): number {
    let delay =
      config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1)

    if (config.maxDelay && delay > config.maxDelay) {
      delay = config.maxDelay
    }

    if (config.jitter) {
      // Add random jitter between 0-25% of the delay
      const jitterAmount = delay * 0.25 * Math.random()
      delay += jitterAmount
    }

    return Math.floor(delay)
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }
}
