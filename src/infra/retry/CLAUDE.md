# Retry Module - Padrões e Convenções

> Herda de: ../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: feature-driven (Production Readiness)

## Visão Geral

Módulo responsável por implementar retry policies e circuit breaker para operações externas (Kafka, Supabase, APIs). Garante resiliência do sistema com exponential backoff, jitter e proteção contra cascading failures.

## Estrutura Interna

```
src/infra/retry/
├── retry.service.ts           # Serviço principal de retry
├── circuit-breaker.service.ts # Circuit breaker implementation
├── retry-options.ts          # Configurações e tipos
├── retry.module.ts           # Configuração do módulo
└── CLAUDE.md                # Este arquivo
```

## Padrões Específicos

### 1. Retry Pattern

```typescript
// Padrão básico de retry com exponential backoff
const result = await this.retryService.execute(
  async () => {
    return await this.supabase.upload(file)
  },
  {
    maxAttempts: 3,
    baseDelayMs: 1000,
    backoffMultiplier: 2,
    jitter: true
  }
)
```

### 2. Circuit Breaker Pattern

```typescript
// Proteger contra falhas em cascata
const circuitBreaker = new CircuitBreaker({
  failureThreshold: 5,        // Abrir após 5 falhas
  resetTimeoutMs: 30000,     // Tentar reset após 30s
  monitoringPeriodMs: 60000  // Período de monitoramento
})

const result = await circuitBreaker.execute(async () => {
  return await this.externalService.call()
})
```

### 3. Configurações Padrão

```typescript
interface RetryOptions {
  maxAttempts: number        // Máximo de tentativas (default: 3)
  baseDelayMs: number       // Delay inicial em ms (default: 1000)
  backoffMultiplier: number // Multiplicador do backoff (default: 2)
  jitter: boolean          // Adicionar jitter aleatório (default: true)
  onRetry?: (attempt: number, error: Error) => void // Callback de retry
}

interface CircuitBreakerOptions {
  failureThreshold: number     // Limite de falhas para abrir (default: 5)
  resetTimeoutMs: number      // Timeout para tentar reset (default: 30000)
  monitoringPeriodMs: number  // Período de monitoramento (default: 60000)
  onStateChange?: (state: CircuitBreakerState) => void // Callback de mudança
}
```

## Regras Estritas

### ✅ SEMPRE neste módulo:

- **Usar retry** para operações externas (APIs, database, storage)
- **Configurar exponential backoff** com jitter para evitar thundering herd
- **Implementar circuit breaker** para serviços críticos
- **Logar tentativas de retry** com contexto
- **Configurar limites razoáveis** (maxAttempts: 3-5)
- **Adicionar jitter** para distribuir tentativas
- **Monitorar estado do circuit breaker**

### ❌ NUNCA neste módulo:

- **Usar retry infinito** (sempre ter limite máximo)
- **Ignorar circuit breaker** em serviços críticos
- **Configurar delays muito curtos** (menos que 100ms)
- **Esquecer logging** em tentativas de retry
- **Implementar retry** para operações idempotentes apenas

## Exemplos Representativos

### Retry Service Completo

```typescript
@Injectable()
export class RetryService {
  async execute<T>(
    operation: () => Promise<T>,
    options: RetryOptions = {}
  ): Promise<T> {
    const {
      maxAttempts = 3,
      baseDelayMs = 1000,
      backoffMultiplier = 2,
      jitter = true,
      onRetry
    } = options

    let lastError: Error

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation()
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error))

        if (attempt === maxAttempts) {
          throw lastError
        }

        const delay = this.calculateDelay(attempt, baseDelayMs, backoffMultiplier, jitter)
        
        if (onRetry) {
          onRetry(attempt, lastError)
        }

        await this.sleep(delay)
      }
    }

    throw lastError!
  }

  private calculateDelay(
    attempt: number,
    baseDelay: number,
    multiplier: number,
    useJitter: boolean
  ): number {
    let delay = baseDelay * Math.pow(multiplier, attempt - 1)
    
    if (useJitter) {
      // Adicionar jitter de ±25%
      const jitterAmount = delay * 0.25
      delay += (Math.random() - 0.5) * 2 * jitterAmount
    }
    
    return Math.max(delay, 100) // Mínimo 100ms
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
```

### Circuit Breaker Completo

```typescript
export enum CircuitBreakerState {
  CLOSED = 'closed',
  OPEN = 'open',
  HALF_OPEN = 'half_open'
}

@Injectable()
export class CircuitBreaker {
  private state: CircuitBreakerState = CircuitBreakerState.CLOSED
  private failureCount: number = 0
  private lastFailureTime: number = 0
  private successCount: number = 0

  constructor(
    private readonly options: CircuitBreakerOptions,
    private readonly logger: AppLoggerService
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === CircuitBreakerState.OPEN) {
      if (this.shouldAttemptReset()) {
        this.setState(CircuitBreakerState.HALF_OPEN)
      } else {
        throw new Error('Circuit breaker is OPEN')
      }
    }

    try {
      const result = await operation()
      this.onSuccess()
      return result
    } catch (error) {
      this.onFailure()
      throw error
    }
  }

  private onSuccess(): void {
    this.failureCount = 0
    
    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.successCount++
      if (this.successCount >= 3) { // 3 sucessos consecutivos para fechar
        this.setState(CircuitBreakerState.CLOSED)
      }
    }
  }

  private onFailure(): void {
    this.failureCount++
    this.lastFailureTime = Date.now()
    this.successCount = 0

    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.setState(CircuitBreakerState.OPEN)
    } else if (this.failureCount >= this.options.failureThreshold) {
      this.setState(CircuitBreakerState.OPEN)
    }
  }

  private shouldAttemptReset(): boolean {
    return Date.now() - this.lastFailureTime >= this.options.resetTimeoutMs
  }

  private setState(newState: CircuitBreakerState): void {
    const oldState = this.state
    this.state = newState
    
    this.logger.info('Circuit breaker state changed', {
      operation: 'circuit-breaker',
      oldState,
      newState,
      failureCount: this.failureCount,
      lastFailureTime: this.lastFailureTime
    })

    if (this.options.onStateChange) {
      this.options.onStateChange(newState)
    }
  }
}
```

### Uso em Serviços Externos

```typescript
@Injectable()
export class SupabaseStorageService extends Uploader {
  constructor(
    private readonly envService: EnvService,
    private readonly retryService: RetryService,
    private readonly circuitBreaker: CircuitBreaker,
    private readonly logger: AppLoggerService
  ) {
    super()
  }

  async upload(params: UploadParams): Promise<{ url: string }> {
    const traceId = this.logger.generateTraceId()

    return this.retryService.execute(
      async () => {
        return this.circuitBreaker.execute(async () => {
          this.logger.info('Attempting upload', {
            operation: 'supabase-upload',
            fileName: params.fileName,
            traceId
          })

          const result = await this.client.storage
            .from('documents')
            .upload(params.fileName, params.file)

          this.logger.info('Upload successful', {
            operation: 'supabase-upload',
            fileName: params.fileName,
            traceId
          })

          return { url: result.data.path }
        })
      },
      {
        maxAttempts: 3,
        baseDelayMs: 1000,
        backoffMultiplier: 2,
        jitter: true,
        onRetry: (attempt, error) => {
          this.logger.warn('Upload retry attempt', {
            operation: 'supabase-upload',
            fileName: params.fileName,
            attempt,
            error: error.message,
            traceId
          })
        }
      }
    )
  }
}
```

### Configuração do Módulo

```typescript
@Module({
  providers: [
    RetryService,
    {
      provide: CircuitBreaker,
      useFactory: (logger: AppLoggerService) => {
        return new CircuitBreaker({
          failureThreshold: 5,
          resetTimeoutMs: 30000,
          monitoringPeriodMs: 60000,
          onStateChange: (state) => {
            logger.info('Circuit breaker state changed', {
              operation: 'circuit-breaker-config',
              state
            })
          }
        }, logger)
      },
      inject: [AppLoggerService]
    }
  ],
  exports: [RetryService, CircuitBreaker],
})
export class RetryModule {}
```

## Configurações Recomendadas

### Para APIs Externas
```typescript
{
  maxAttempts: 3,
  baseDelayMs: 1000,
  backoffMultiplier: 2,
  jitter: true
}
```

### Para Database
```typescript
{
  maxAttempts: 2,
  baseDelayMs: 500,
  backoffMultiplier: 2,
  jitter: false
}
```

### Para Storage (S3/Supabase)
```typescript
{
  maxAttempts: 3,
  baseDelayMs: 2000,
  backoffMultiplier: 2,
  jitter: true
}
```

## Dependências

- **Internas**: 
  - AppLoggerService (para logging)
- **Externas**: 
  - @nestjs/common (Injectable)

## NUNCA nesta pasta

- **Implementar lógica de negócio** (isso vai para domain)
- **Criar retry sem limite** (sempre ter maxAttempts)
- **Ignorar idempotência** (só retry em operações idempotentes)
- **Configurar delays muito curtos** (pode causar sobrecarga)
- **Esquecer circuit breaker** em serviços críticos
