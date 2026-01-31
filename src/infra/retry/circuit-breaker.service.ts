import { Injectable } from '@nestjs/common'

import { AppLogger } from '@/infra/logging/app-logger.service'

import type { CircuitBreakerOptions } from './retry-options'

export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

@Injectable()
export class CircuitBreakerService {
  private state = CircuitState.CLOSED
  private failureCount = 0
  private lastFailureTime = 0
  private successCount = 0

  constructor(
    private readonly options: CircuitBreakerOptions,
    private readonly logger: AppLogger
  ) {}

  async execute<T>(operation: () => Promise<T>, context?: string): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      if (this.shouldAttemptReset()) {
        this.state = CircuitState.HALF_OPEN
        this.logger.logWithFields(
          'Circuit breaker transitioning to HALF_OPEN',
          {
            state: this.state,
            context,
          },
          'CircuitBreakerService'
        )
      } else {
        const error = new Error('Circuit breaker is OPEN')
        this.logger.logError(error, 'CircuitBreakerService', {
          state: this.state,
          failureCount: this.failureCount,
          context,
        })
        throw error
      }
    }

    try {
      this.logger.logWithFields(
        `Executing operation with circuit breaker state: ${this.state}`,
        {
          state: this.state,
          failureCount: this.failureCount,
          context,
        },
        'CircuitBreakerService'
      )

      const result = await operation()

      this.onSuccess(context)
      return result
    } catch (error) {
      this.onFailure(context)
      throw error
    }
  }

  private onSuccess(context?: string): void {
    this.failureCount = 0

    if (this.state === CircuitState.HALF_OPEN) {
      this.successCount++
      this.logger.logWithFields(
        `Operation succeeded in HALF_OPEN state (success count: ${this.successCount})`,
        {
          state: this.state,
          successCount: this.successCount,
          context,
        },
        'CircuitBreakerService'
      )

      if (this.successCount >= 3) {
        this.state = CircuitState.CLOSED
        this.successCount = 0
        this.logger.logWithFields(
          'Circuit breaker transitioning to CLOSED',
          {
            state: this.state,
            context,
          },
          'CircuitBreakerService'
        )
      }
    } else {
      this.logger.logWithFields(
        'Operation succeeded in CLOSED state',
        {
          state: this.state,
          context,
        },
        'CircuitBreakerService'
      )
    }
  }

  private onFailure(context?: string): void {
    this.failureCount++
    this.lastFailureTime = Date.now()

    this.logger.logError(
      new Error(`Operation failed (failure count: ${this.failureCount})`),
      'CircuitBreakerService',
      {
        state: this.state,
        failureCount: this.failureCount,
        failureThreshold: this.options.failureThreshold,
        context,
      }
    )

    if (this.failureCount >= this.options.failureThreshold) {
      this.state = CircuitState.OPEN
      this.logger.logWithFields(
        'Circuit breaker transitioning to OPEN',
        {
          state: this.state,
          failureCount: this.failureCount,
          failureThreshold: this.options.failureThreshold,
          context,
        },
        'CircuitBreakerService'
      )
    }

    if (this.state === CircuitState.HALF_OPEN) {
      this.successCount = 0
      this.state = CircuitState.OPEN
      this.logger.logWithFields(
        'Circuit breaker reverting to OPEN due to failure in HALF_OPEN',
        {
          state: this.state,
          successCount: this.successCount,
          context,
        },
        'CircuitBreakerService'
      )
    }
  }

  private shouldAttemptReset(): boolean {
    return Date.now() - this.lastFailureTime >= this.options.resetTimeout
  }

  getState(): CircuitState {
    return this.state
  }

  getFailureCount(): number {
    return this.failureCount
  }

  reset(): void {
    this.state = CircuitState.CLOSED
    this.failureCount = 0
    this.lastFailureTime = 0
    this.successCount = 0

    this.logger.logWithFields(
      'Circuit breaker manually reset',
      {
        state: this.state,
      },
      'CircuitBreakerService'
    )
  }
}
