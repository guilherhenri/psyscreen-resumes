# Infraestrutura - Padrões e Convenções

> Última atualização: 2026-01-31 | Modo: feature-driven (Production Readiness)

## 📁 Estrutura de Módulos

### 🏗️ Padrão de Inversão de Dependência

Todos os módulos de infraestrutura seguem o padrão de **Inversão de Dependência**:

```typescript
@Module({
  imports: [DependênciasExternas],
  providers: [
    {
      provide: InterfaceAbstrata, // Ex: Uploader
      useClass: ImplementaçãoConcreta, // Ex: SupabaseStorageService
    },
  ],
  exports: [InterfaceAbstrata],
})
export class StorageModule {}
```

#### ✅ **Regras Obrigatórias**

1. **Sempre injetar interfaces abstratas**, nunca classes concretas
2. **Exportar apenas interfaces**, não implementações
3. **Usar `provide: Interface, useClass: Implementação`**
4. **Importar módulos de dependência** (ex: `EnvModule`)

### 🌍 EnvService - Padrão Centralizado

O `EnvService` é o **único ponto de acesso** às variáveis de ambiente:

```typescript
// ✅ CORRETO - Uso direto do EnvService
constructor(private readonly envService: EnvService) {
  const url = this.envService.get('SUPABASE_URL')
  const key = this.envService.get('SUPABASE_SERVICE_ROLE_KEY')
}

// ❌ ERRADO - ConfigService direto
constructor(private readonly configService: ConfigService<Env>) {
  const url = this.configService.get('SUPABASE_URL')
}
```

#### 🔄 **Fluxo de Adição de Variáveis**

1. **Adicionar ao schema** em `src/infra/env/env.ts`
2. **Adicionar ao `.env.example`** (documentação)
3. **Usar via `envService.get('VAR_NAME')`**
4. **Tipagem automática** via `Env` type

### 📦 Estrutura de Pastas

```
src/infra/
├── database/          # TypeORM e configurações de DB
├── env/              # Variáveis de ambiente e validação
├── extraction/       # Implementações concretas de extração
├── handlers/         # Kafka handlers e consumers
├── storage/          # Implementações de storage
├── logging/          # Structured logging e tracing
├── retry/            # Retry policies e circuit breaker
├── monitoring/       # Metrics e health checks
└── http/             # Controllers HTTP (se necessário)
```

### 🎯 Padrões por Tipo de Componente

#### **Storage Modules**

- Interface: `Uploader` (domain layer)
- Implementação: `SupabaseStorageService`
- Módulo: `StorageModule`
- Dependência: `EnvModule`

#### **Extraction Modules**

- Interface: `TextExtractor` (domain layer)
- Implementação: `OfficeTextExtractorService`
- Módulo: `ExtractionModule`
- Dependência: Nenhuma (puro)

#### **Database Modules**

- Interface: `DocumentsRepository` (domain layer)
- Implementação: `TypeOrmDocumentsRepository`
- Módulo: `DatabaseModule`
- Dependência: `EnvModule`

#### **Logging Modules**

- Serviço: `AppLoggerService`
- Módulo: `LoggingModule`
- Dependência: Nenhuma (singleton global)
- Padrão: Structured JSON com tracing

#### **Retry Modules**

- Serviço: `RetryService`
- Módulo: `RetryModule`
- Dependência: Nenhuma (singleton global)
- Padrão: Exponential backoff com jitter

#### **Monitoring Modules**

- Serviço: `HealthCheckService`, `MetricsService`
- Módulo: `MonitoringModule`
- Dependência: Módulos que quer monitorar
- Padrão: Health checks + metrics export

### 🔧 Configuração de Serviços

#### **Padrão Constructor**

```typescript
@Injectable()
export class SupabaseStorageService extends Uploader {
  constructor(private readonly envService: EnvService) {
    super()
    // Configuração inicial
    this.client = createClient(
      this.envService.get('SUPABASE_URL'),
      this.envService.get('SUPABASE_SERVICE_ROLE_KEY')
    )
  }
}
```

#### **Validação de Ambiente**

- Schema Zod em `env.ts` garante tipos
- Erros em startup se variáveis faltam
- Defaults para valores opcionais

### 📋 Checklist de Novos Módulos

- [ ] Interface abstrata no domain layer
- [ ] Implementação concreta extends/implements interface
- [ ] Module com inversão de dependência
- [ ] Export apenas da interface
- [ ] Import de dependências necessárias
- [ ] Uso do `EnvService` para variáveis de ambiente
- [ ] Testes com implementações fake
- [ ] **Logging**: Usar AppLogger com tracing context
- [ ] **Retry**: Envolver operações externas com RetryService
- [ ] **Health Check**: Implementar check para componentes críticos

### 🚫 **NÃO FAZER**

- ❌ Injetar classes concretas em outros módulos
- ❌ Exportar implementações concretas
- ❌ Usar `ConfigService` diretamente
- ❌ Esquecer de adicionar variáveis ao `.env.example`
- ❌ Criar módulos sem interface abstrata
- ❌ Esquecer logging em operações críticas
- ❌ Ignorar retry policies para operações externas

### ✅ **FAZER SEMPRE**

- ✅ Seguir padrão de inversão de dependência
- ✅ Usar `EnvService` para ambiente
- ✅ Documentar novas variáveis no `.env.example`
- ✅ Exportar apenas interfaces
- ✅ Manter implementações desacopladas
- ✅ Adicionar structured logging em todas as operações
- ✅ Implementar retry para operações externas (Kafka, Supabase)
- ✅ Criar health checks para componentes críticos

## 🚀 **Bootstrap e AppModule**

### **AppModule - Módulo Raiz**

- **Importar apenas `HandlersModule`**
- **ConfigModule global** com validação
- **Delegar dependências** para módulos especializados

### **Main.ts - Bootstrap**

- **KafkaOptions tipado** e configurável
- **Variáveis de ambiente** com defaults `??`
- **Sem console logs** no bootstrap

_Ver `BOOTSTRAP.md` para detalhes completos de configuração._

---

## 🔄 Exemplo Prático Completo

### 1. Domain Layer (Interface)

```typescript
// src/domain/application/storage/uploader.ts
export abstract class Uploader {
  abstract upload(params: UploadParams): Promise<{ url: string }>
  abstract generatePresignedUrl(
    params: PresignedUrlParams
  ): Promise<PresignedUrlResponse>
}
```

### 2. Infra Layer (Implementação)

```typescript
// src/infra/storage/supabase-storage.service.ts
@Injectable()
export class SupabaseStorageService extends Uploader {
  constructor(private readonly envService: EnvService) {
    super()
  }

  async upload(params: UploadParams): Promise<{ url: string }> {
    // Implementação usando envService
  }
}
```

### 3. Module (Inversão)

```typescript
// src/infra/storage/storage.module.ts
@Module({
  imports: [EnvModule],
  providers: [
    {
      provide: Uploader,
      useClass: SupabaseStorageService,
    },
  ],
  exports: [Uploader],
})
export class StorageModule {}
```

### 4. AppModule (Bootstrap)

```typescript
// src/infra/app.module.ts
@Module({
  imports: [
    ConfigModule.forRoot({
      validate: (env) => envSchema.parse(env),
      isGlobal: true,
    }),
    HandlersModule, // Apenas handlers module!
  ],
})
export class AppModule {}
```

### 5. Uso em Use Cases

```typescript
// src/domain/application/use-cases/generate-presigned-url.ts
@Injectable()
export class GeneratePresignedUrl {
  constructor(
    private readonly uploader: Uploader // Interface abstrata
  ) {}
}
```

## 🔄 Production Patterns

### 1. Structured Logging Pattern

```typescript
@Injectable()
export class SupabaseStorageService extends Uploader {
  constructor(
    private readonly envService: EnvService,
    private readonly logger: AppLoggerService
  ) {
    super()
  }

  async upload(params: UploadParams): Promise<{ url: string }> {
    const traceId = this.logger.generateTraceId()

    this.logger.info('Upload started', {
      operation: 'upload',
      fileName: params.fileName,
      fileSize: params.file.length,
      traceId,
    })

    try {
      const result = await this.retryService.execute(
        () =>
          this.client.storage
            .from('documents')
            .upload(params.fileName, params.file),
        { maxAttempts: 3, backoffMultiplier: 2 }
      )

      this.logger.info('Upload completed', {
        operation: 'upload',
        fileName: params.fileName,
        traceId,
        success: true,
      })

      return { url: result.data.path }
    } catch (error) {
      this.logger.error('Upload failed', {
        operation: 'upload',
        fileName: params.fileName,
        traceId,
        error: error.message,
      })
      throw error
    }
  }
}
```

### 2. Retry Pattern

```typescript
@Injectable()
export class KafkaDocumentHandler {
  constructor(
    private readonly retryService: RetryService,
    private readonly logger: AppLoggerService
  ) {}

  async handle(event: DocumentUploadedEvent): Promise<void> {
    await this.retryService.execute(
      async () => {
        this.logger.info('Processing document', {
          documentId: event.documentId,
          operation: 'kafka-handler',
        })

        // Lógica de processamento
        await this.processDocument(event)

        this.logger.info('Document processed successfully', {
          documentId: event.documentId,
          operation: 'kafka-handler',
        })
      },
      {
        maxAttempts: 3,
        backoffMultiplier: 2,
        jitter: true,
        onRetry: (attempt, error) => {
          this.logger.warn('Retry attempt', {
            documentId: event.documentId,
            attempt,
            error: error.message,
          })
        },
      }
    )
  }
}
```

### 3. Health Check Pattern

```typescript
@Injectable()
export class DatabaseHealthCheck {
  constructor(private readonly dataSource: DataSource) {}

  @HealthCheck()
  async checkDatabase(): Promise<HealthIndicatorResult> {
    try {
      await this.dataSource.query('SELECT 1')
      return {
        database: {
          status: 'up',
          info: { connection: 'healthy' },
        },
      }
    } catch (error) {
      return {
        database: {
          status: 'down',
          info: { error: error.message },
        },
      }
    }
  }
}
```
