# Regras - Health Check Infrastructure

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: full-scan

## Visão Geral

Camada de infraestrutura de health checks contendo implementações para monitoramento de componentes críticos do sistema (database, storage, Kafka). Esta camada fornece **indicadores de saúde** para observabilidade e monitoring.

## Estrutura Interna

```
src/infra/health/
├── health.module.ts           # Módulo NestJS com health checks
├── health.service.ts          # Serviço principal de health checks
├── database.health.ts         # Health check para PostgreSQL/TypeORM
├── kafka.health.ts            # Health check para Kafka
└── storage.health.ts          # Health check para Supabase Storage
```

## Padrões Específicos

### Organização de Arquivos
- **health.module.ts**: Configuração do módulo com health indicators
- **health.service.ts**: Serviço principal com @HealthCheck()
- **component.health.ts**: Health indicators específicos por componente

### Naming Conventions
- **Serviço**: HealthService
- **Indicadores**: ComponentHealth (DatabaseHealth, KafkaHealth, StorageHealth)
- **Módulo**: HealthModule
- **Arquivos**: kebab-case.ts (database.health.ts)

### Imports/Exports
- **Importar HealthCheckService** de @nestjs/terminus
- **Exportar HealthService** do módulo
- **Usar @HealthCheck()** decorator

## Padrões Fundamentais

### 1. Module Pattern com Health Indicators

```typescript
@Module({
  imports: [
    TerminusModule,
    DatabaseModule,
    StorageModule,
    KafkaModule,
  ],
  providers: [
    HealthService,
    DatabaseHealth,
    KafkaHealth,
    StorageHealth,
  ],
  controllers: [HealthService],
})
export class HealthModule {}
```

### 2. Health Service Pattern

```typescript
@Controller('health')
export class HealthService {
  constructor(
    private readonly health: HealthCheckService,
    private readonly databaseHealth: DatabaseHealth,
    private readonly kafkaHealth: KafkaHealth,
    private readonly storageHealth: StorageHealth,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.databaseHealth.isHealthy(),
      () => this.kafkaHealth.isHealthy(),
      () => this.storageHealth.isHealthy(),
    ])
  }
}
```

### 3. Database Health Indicator Pattern

```typescript
@Injectable()
export class DatabaseHealth implements HealthIndicator {
  constructor(
    private readonly dataSource: DataSource,
    private readonly logger: AppLoggerService,
  ) {}

  async isHealthy(): Promise<HealthIndicatorResult> {
    try {
      const start = Date.now()
      await this.dataSource.query('SELECT 1')
      const duration = Date.now() - start

      this.logger.info('Database health check passed', {
        operation: 'health-check',
        component: 'database',
        duration,
        status: 'healthy',
      })

      return {
        database: {
          status: 'up',
          info: {
            connection: 'healthy',
            responseTime: `${duration}ms`,
          },
        },
      }
    } catch (error) {
      this.logger.error('Database health check failed', {
        operation: 'health-check',
        component: 'database',
        error: error.message,
        status: 'unhealthy',
      })

      throw new HealthCheckError('Database connection failed', {
        database: {
          status: 'down',
          info: {
            error: error.message,
          },
        },
      })
    }
  }
}
```

### 4. Kafka Health Indicator Pattern

```typescript
@Injectable()
export class KafkaHealth implements HealthIndicator {
  constructor(
    private readonly kafkaService: KafkaService,
    private readonly logger: AppLoggerService,
  ) {}

  async isHealthy(): Promise<HealthIndicatorResult> {
    try {
      const start = Date.now()
      const admin = this.kafkaService.getAdmin()
      await admin.connect()
      await admin.listTopics()
      await admin.disconnect()
      const duration = Date.now() - start

      this.logger.info('Kafka health check passed', {
        operation: 'health-check',
        component: 'kafka',
        duration,
        status: 'healthy',
      })

      return {
        kafka: {
          status: 'up',
          info: {
            connection: 'healthy',
            responseTime: `${duration}ms`,
          },
        },
      }
    } catch (error) {
      this.logger.error('Kafka health check failed', {
        operation: 'health-check',
        component: 'kafka',
        error: error.message,
        status: 'unhealthy',
      })

      throw new HealthCheckError('Kafka connection failed', {
        kafka: {
          status: 'down',
          info: {
            error: error.message,
          },
        },
      })
    }
  }
}
```

### 5. Storage Health Indicator Pattern

```typescript
@Injectable()
export class StorageHealth implements HealthIndicator {
  constructor(
    private readonly storageService: SupabaseStorageService,
    private readonly logger: AppLoggerService,
  ) {}

  async isHealthy(): Promise<HealthIndicatorResult> {
    try {
      const start = Date.now()
      
      // Test basic connectivity with a small file
      const testFileName = `health-check-${Date.now()}.txt`
      const testContent = Buffer.from('health-check')
      
      await this.storageService.upload(testContent, testFileName)
      await this.storageService.getPublicUrl(testFileName)
      
      const duration = Date.now() - start

      this.logger.info('Storage health check passed', {
        operation: 'health-check',
        component: 'storage',
        duration,
        status: 'healthy',
      })

      return {
        storage: {
          status: 'up',
          info: {
            connection: 'healthy',
            responseTime: `${duration}ms`,
          },
        },
      }
    } catch (error) {
      this.logger.error('Storage health check failed', {
        operation: 'health-check',
        component: 'storage',
        error: error.message,
        status: 'unhealthy',
      })

      throw new HealthCheckError('Storage connection failed', {
        storage: {
          status: 'down',
          info: {
            error: error.message,
          },
        },
      })
    }
  }
}
```

## Regras Estritas

### ✅ SEMPRE nesta camada:
- **Usar @HealthCheck()** decorator no endpoint principal
- **Implementar HealthIndicator** para cada componente
- **Medir tempo de resposta** em cada health check
- **Usar structured logging** com status e duração
- **Retornar status 'up'/'down'** padronizados
- **Incluir informações de debug** em caso de falha
- **Testar conectividade real** (não apenas booleanos)

### ❌ NUNCA nesta camada:
- **Fazer health checks síncronos** que possam bloquear
- **Expor credenciais** ou dados sensíveis nos logs
- **Retornar informações detalhadas** em produção
- **Esquecer timeout** para health checks externos
- **Ignorar tratamento de erros** específicos
- **Criar health checks muito pesados**

## Exemplos Representativos

### Módulo Completo

```typescript
// src/infra/health/health.module.ts
import { Module } from '@nestjs/common'
import { TerminusModule } from '@nestjs/terminus'

import { DatabaseModule } from '@/infra/database/database.module'
import { StorageModule } from '@/infra/storage/storage.module'
import { LoggingModule } from '@/infra/logging/logging.module'

import { DatabaseHealth } from './database.health'
import { KafkaHealth } from './kafka.health'
import { StorageHealth } from './storage.health'
import { HealthService } from './health.service'

@Module({
  imports: [
    TerminusModule,
    DatabaseModule,
    StorageModule,
    LoggingModule,
  ],
  providers: [
    HealthService,
    DatabaseHealth,
    KafkaHealth,
    StorageHealth,
  ],
  controllers: [HealthService],
  exports: [HealthService],
})
export class HealthModule {}
```

### Serviço Principal Completo

```typescript
// src/infra/health/health.service.ts
import { Controller, Get } from '@nestjs/common'
import { HealthCheck, HealthCheckService } from '@nestjs/terminus'

import { DatabaseHealth } from './database.health'
import { KafkaHealth } from './kafka.health'
import { StorageHealth } from './storage.health'

@Controller('health')
export class HealthService {
  constructor(
    private readonly health: HealthCheckService,
    private readonly databaseHealth: DatabaseHealth,
    private readonly kafkaHealth: KafkaHealth,
    private readonly storageHealth: StorageHealth,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.databaseHealth.isHealthy(),
      () => this.kafkaHealth.isHealthy(),
      () => this.storageHealth.isHealthy(),
    ])
  }

  @Get('database')
  @HealthCheck()
  checkDatabase() {
    return this.health.check([
      () => this.databaseHealth.isHealthy(),
    ])
  }

  @Get('kafka')
  @HealthCheck()
  checkKafka() {
    return this.health.check([
      () => this.kafkaHealth.isHealthy(),
    ])
  }

  @Get('storage')
  @HealthCheck()
  checkStorage() {
    return this.health.check([
      () => this.storageHealth.isHealthy(),
    ])
  }
}
```

## Testes

### Health Check Tests

```typescript
// src/infra/health/database.health.spec.ts
import { Test, TestingModule } from '@nestjs/testing'
import { DataSource } from 'typeorm'

import { AppLoggerService } from '@/infra/logging/app-logger.service'

import { DatabaseHealth } from './database.health'

describe('DatabaseHealth', () => {
  let health: DatabaseHealth
  let dataSource: DataSource
  let logger: AppLoggerService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DatabaseHealth,
        {
          provide: DataSource,
          useValue: {
            query: jest.fn(),
          },
        },
        {
          provide: AppLoggerService,
          useValue: {
            info: jest.fn(),
            error: jest.fn(),
          },
        },
      ],
    }).compile()

    health = module.get<DatabaseHealth>(DatabaseHealth)
    dataSource = module.get<DataSource>(DataSource)
    logger = module.get<AppLoggerService>(AppLoggerService)
  })

  it('should return healthy status when database is accessible', async () => {
    dataSource.query.mockResolvedValue(undefined)

    const result = await health.isHealthy()

    expect(result.database.status).toBe('up')
    expect(result.database.info.connection).toBe('healthy')
    expect(logger.info).toHaveBeenCalledWith(
      'Database health check passed',
      expect.any(Object)
    )
  })

  it('should throw HealthCheckError when database is not accessible', async () => {
    dataSource.query.mockRejectedValue(new Error('Connection failed'))

    await expect(health.isHealthy()).rejects.toThrow('Database connection failed')
    expect(logger.error).toHaveBeenCalledWith(
      'Database health check failed',
      expect.any(Object)
    )
  })
})
```

## Dependências

- **Internas**: 
  - @/infra/database/DataSource (TypeORM)
  - @/infra/storage/SupabaseStorageService
  - @/infra/logging/AppLoggerService
- **Externas**: 
  - @nestjs/common
  - @nestjs/terminus

## NUNCA nesta pasta

- **Expor informações sensíveis** nos health checks
- **Criar health checks muito lentos** ou pesados
- **Esquecer tratamento de erros** específicos
- **Retornar detalhes internos** em produção
- **Ignorar logging** de status e performance
- **Criar health checks síncronos** bloqueantes
