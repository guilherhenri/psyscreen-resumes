# Regras - Environment Variables Infrastructure

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: full-scan

## Visão Geral

Camada de infraestrutura de variáveis de ambiente contendo validação de configurações com Zod schema e serviço centralizado de acesso. Esta camada fornece **acesso tipado e validado** às variáveis de ambiente do sistema.

## Estrutura Interna

```
src/infra/env/
├── env.ts                    # Zod schema de validação
├── env.service.ts            # Serviço centralizado de acesso
└── env.module.ts             # Configuração do módulo
```

## Padrões Específicos

### Organização de Arquivos
- **env.ts**: Schema Zod com validação e tipos
- **env.service.ts**: Serviço centralizado com método get()
- **env.module.ts**: Módulo com ConfigModule global

### Naming Conventions
- **Schema**: Env (type) e envSchema (const)
- **Serviço**: EnvService
- **Módulo**: EnvModule
- **Variáveis**: SCREAMING_SNAKE_CASE

### Imports/Exports
- **Importar z** para validação
- **Exportar Env type** para uso em outros módulos
- **Exportar EnvService** do módulo

## Padrões Fundamentais

### 1. Zod Schema Pattern

```typescript
import { z } from 'zod'

const envSchema = z.object({
  // Database
  DATABASE_HOST: z.string().default('localhost'),
  DATABASE_PORT: z.coerce.number().default(5432),
  DATABASE_USERNAME: z.string(),
  DATABASE_PASSWORD: z.string(),
  DATABASE_NAME: z.string(),
  DATABASE_SCHEMA: z.string().optional(),

  // Supabase
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string(),
  SUPABASE_BUCKET_NAME: z.string().default('documents'),

  // Kafka
  KAFKA_BROKERS: z.string().transform((val) => val.split(',')),
  KAFKA_CLIENT_ID: z.string().default('documents-service'),
  KAFKA_GROUP_ID: z.string().default('documents-service-group'),

  // Service
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
})

export type Env = z.infer<typeof envSchema>
export const envValidationSchema = envSchema
```

### 2. EnvService Pattern

```typescript
@Injectable()
export class EnvService {
  constructor(private readonly env: Env) {}

  get<T extends keyof Env>(key: T): Env[T] {
    return this.env[key]
  }

  // Helpers para variáveis comuns
  getDatabaseConfig() {
    return {
      host: this.get('DATABASE_HOST'),
      port: this.get('DATABASE_PORT'),
      username: this.get('DATABASE_USERNAME'),
      password: this.get('DATABASE_PASSWORD'),
      database: this.get('DATABASE_NAME'),
      schema: this.get('DATABASE_SCHEMA'),
    }
  }

  getSupabaseConfig() {
    return {
      url: this.get('SUPABASE_URL'),
      serviceRoleKey: this.get('SUPABASE_SERVICE_ROLE_KEY'),
      bucketName: this.get('SUPABASE_BUCKET_NAME'),
    }
  }

  getKafkaConfig() {
    return {
      brokers: this.get('KAFKA_BROKERS'),
      clientId: this.get('KAFKA_CLIENT_ID'),
      groupId: this.get('KAFKA_GROUP_ID'),
    }
  }

  isDevelopment(): boolean {
    return this.get('NODE_ENV') === 'development'
  }

  isProduction(): boolean {
    return this.get('NODE_ENV') === 'production'
  }

  isTest(): boolean {
    return this.get('NODE_ENV') === 'test'
  }
}
```

### 3. Module Pattern com Configuração Global

```typescript
@Module({
  imports: [
    ConfigModule.forRoot({
      validate: (env) => envValidationSchema.parse(env),
      isGlobal: true,
    }),
  ],
  providers: [EnvService],
  exports: [EnvService],
})
export class EnvModule {}
```

## Regras Estritas

### ✅ SEMPRE nesta camada:
- **Usar Zod schema** para validação de todas as variáveis
- **Fornecer defaults** para variáveis opcionais
- **Exportar Env type** para tipagem automática
- **Usar EnvService** para acesso centralizado
- **Validar URLs** com .url() quando aplicável
- **Transformar strings** em arrays/numbers quando necessário
- **Documentar variáveis** no .env.example

### ❌ NUNCA nesta camada:
- **Usar process.env** diretamente fora do EnvService
- **Esquecer validação** para variáveis obrigatórias
- **Expor credenciais** em logs ou erros
- **Criar variáveis** sem documentação no .env.example
- **Usar ConfigService** diretamente (sempre via EnvService)
- **Ignorar tipagem** das variáveis de ambiente

## Exemplos Representativos

### Schema Completo

```typescript
// src/infra/env/env.ts
import { z } from 'zod'

const envSchema = z.object({
  // Service Configuration
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),

  // Database Configuration
  DATABASE_HOST: z.string().default('localhost'),
  DATABASE_PORT: z.coerce.number().default(5432),
  DATABASE_USERNAME: z.string(),
  DATABASE_PASSWORD: z.string(),
  DATABASE_NAME: z.string(),
  DATABASE_SCHEMA: z.string().optional(),

  // Supabase Configuration
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string(),
  SUPABASE_BUCKET_NAME: z.string().default('documents'),

  // Kafka Configuration
  KAFKA_BROKERS: z.string().transform((val) => val.split(',')),
  KAFKA_CLIENT_ID: z.string().default('documents-service'),
  KAFKA_GROUP_ID: z.string().default('documents-service-group'),
  KAFKA_TOPICS: z.object({
    DOCUMENT_UPLOADED: z.string().default('document.uploaded'),
    DOCUMENT_PROCESSED: z.string().default('document.processed'),
    METRICS: z.string().default('metrics.documents-service'),
  }),

  // Logging Configuration
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  LOG_FORMAT: z.enum(['json', 'pretty']).default('json'),

  // Retry Configuration
  RETRY_MAX_ATTEMPTS: z.coerce.number().default(3),
  RETRY_BASE_DELAY_MS: z.coerce.number().default(1000),
  RETRY_BACKOFF_MULTIPLIER: z.coerce.number().default(2),

  // Health Check Configuration
  HEALTH_CHECK_INTERVAL_MS: z.coerce.number().default(30000),
  HEALTH_CHECK_TIMEOUT_MS: z.coerce.number().default(5000),

  // Metrics Configuration
  METRICS_EXPORT_INTERVAL_MS: z.coerce.number().default(60000),
  METRICS_RETENTION_HOURS: z.coerce.number().default(24),
})

export type Env = z.infer<typeof envSchema>
export const envValidationSchema = envSchema
```

### Serviço Completo

```typescript
// src/infra/env/env.service.ts
import { Injectable } from '@nestjs/common'
import type { Env } from './env'

@Injectable()
export class EnvService {
  constructor(private readonly env: Env) {}

  get<T extends keyof Env>(key: T): Env[T] {
    return this.env[key]
  }

  // Database helpers
  getDatabaseConfig() {
    return {
      host: this.get('DATABASE_HOST'),
      port: this.get('DATABASE_PORT'),
      username: this.get('DATABASE_USERNAME'),
      password: this.get('DATABASE_PASSWORD'),
      database: this.get('DATABASE_NAME'),
      schema: this.get('DATABASE_SCHEMA'),
    }
  }

  getDatabaseUrl(): string {
    const config = this.getDatabaseConfig()
    return `postgresql://${config.username}:${config.password}@${config.host}:${config.port}/${config.database}`
  }

  // Supabase helpers
  getSupabaseConfig() {
    return {
      url: this.get('SUPABASE_URL'),
      serviceRoleKey: this.get('SUPABASE_SERVICE_ROLE_KEY'),
      bucketName: this.get('SUPABASE_BUCKET_NAME'),
    }
  }

  // Kafka helpers
  getKafkaConfig() {
    return {
      brokers: this.get('KAFKA_BROKERS'),
      clientId: this.get('KAFKA_CLIENT_ID'),
      groupId: this.get('KAFKA_GROUP_ID'),
      topics: this.get('KAFKA_TOPICS'),
    }
  }

  // Service helpers
  getServiceConfig() {
    return {
      nodeEnv: this.get('NODE_ENV'),
      port: this.get('PORT'),
    }
  }

  // Logging helpers
  getLoggingConfig() {
    return {
      level: this.get('LOG_LEVEL'),
      format: this.get('LOG_FORMAT'),
    }
  }

  // Retry helpers
  getRetryConfig() {
    return {
      maxAttempts: this.get('RETRY_MAX_ATTEMPTS'),
      baseDelayMs: this.get('RETRY_BASE_DELAY_MS'),
      backoffMultiplier: this.get('RETRY_BACKOFF_MULTIPLIER'),
    }
  }

  // Health check helpers
  getHealthCheckConfig() {
    return {
      intervalMs: this.get('HEALTH_CHECK_INTERVAL_MS'),
      timeoutMs: this.get('HEALTH_CHECK_TIMEOUT_MS'),
    }
  }

  // Metrics helpers
  getMetricsConfig() {
    return {
      exportIntervalMs: this.get('METRICS_EXPORT_INTERVAL_MS'),
      retentionHours: this.get('METRICS_RETENTION_HOURS'),
    }
  }

  // Environment helpers
  isDevelopment(): boolean {
    return this.get('NODE_ENV') === 'development'
  }

  isProduction(): boolean {
    return this.get('NODE_ENV') === 'production'
  }

  isTest(): boolean {
    return this.get('NODE_ENV') === 'test'
  }
}
```

### Módulo Completo

```typescript
// src/infra/env/env.module.ts
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { envValidationSchema } from './env'
import { EnvService } from './env.service'

@Module({
  imports: [
    ConfigModule.forRoot({
      validate: (env) => envValidationSchema.parse(env),
      isGlobal: true,
    }),
  ],
  providers: [EnvService],
  exports: [EnvService],
})
export class EnvModule {}
```

## .env.example

```bash
# Service Configuration
NODE_ENV=development
PORT=3000

# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=password
DATABASE_NAME=documents_db
DATABASE_SCHEMA=public

# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_BUCKET_NAME=documents

# Kafka Configuration
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=documents-service
KAFKA_GROUP_ID=documents-service-group

# Logging Configuration
LOG_LEVEL=info
LOG_FORMAT=json

# Retry Configuration
RETRY_MAX_ATTEMPTS=3
RETRY_BASE_DELAY_MS=1000
RETRY_BACKOFF_MULTIPLIER=2

# Health Check Configuration
HEALTH_CHECK_INTERVAL_MS=30000
HEALTH_CHECK_TIMEOUT_MS=5000

# Metrics Configuration
METRICS_EXPORT_INTERVAL_MS=60000
METRICS_RETENTION_HOURS=24
```

## Testes

### Env Service Tests

```typescript
// src/infra/env/env.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing'
import { ConfigModule } from '@nestjs/config'

import { EnvService } from './env.service'
import { envValidationSchema } from './env'

describe('EnvService', () => {
  let service: EnvService
  let module: TestingModule

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          validate: (env) => envValidationSchema.parse(env),
          isGlobal: true,
          load: [
            () => ({
              NODE_ENV: 'test',
              DATABASE_HOST: 'localhost',
              DATABASE_USERNAME: 'test',
              DATABASE_PASSWORD: 'test',
              DATABASE_NAME: 'test_db',
              SUPABASE_URL: 'https://test.supabase.co',
              SUPABASE_SERVICE_ROLE_KEY: 'test-key',
              KAFKA_BROKERS: 'localhost:9092',
            }),
          ],
        }),
      ],
    }).compile()

    service = module.get<EnvService>(EnvService)
  })

  it('should return environment variables', () => {
    expect(service.get('NODE_ENV')).toBe('test')
    expect(service.get('DATABASE_HOST')).toBe('localhost')
  })

  it('should return database config', () => {
    const config = service.getDatabaseConfig()
    expect(config.host).toBe('localhost')
    expect(config.username).toBe('test')
  })

  it('should check environment', () => {
    expect(service.isTest()).toBe(true)
    expect(service.isDevelopment()).toBe(false)
    expect(service.isProduction()).toBe(false)
  })
})
```

## Dependências

- **Internas**: Nenhuma (camada mais baixa de configuração)
- **Externas**: 
  - zod (validação de schema)
  - @nestjs/config (ConfigModule)

## NUNCA nesta pasta

- **Usar process.env** diretamente fora do EnvService
- **Esquecer validação** para variáveis obrigatórias
- **Expor informações sensíveis** em logs ou erros
- **Criar variáveis** sem documentação
- **Ignorar tipagem** das variáveis
- **Usar ConfigService** diretamente em outros módulos
