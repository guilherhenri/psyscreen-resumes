# Monitoring Module - Padrões e Convenções

> Herda de: ../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: feature-driven (Production Readiness)

## Visão Geral

Módulo responsável por monitoring, health checks e metrics export para observabilidade do sistema. Implementa health checks para componentes críticos e coleta de métricas via Kafka (arquitetura pura sem endpoints HTTP).

## Estrutura Interna

```
src/infra/monitoring/
├── metrics.service.ts              # Serviço de coleta de métricas
├── kafka-metrics-publisher.service.ts # Export de métricas via Kafka
├── monitoring.module.ts           # Configuração do módulo
└── CLAUDE.md                     # Este arquivo
```

## Padrões Específicos

### 1. Health Check Pattern

```typescript
// Implementar health checks para componentes críticos
@HealthCheck()
async checkDatabase(): Promise<HealthIndicatorResult> {
  try {
    await this.dataSource.query('SELECT 1')
    return {
      database: {
        status: 'up',
        info: { connection: 'healthy' }
      }
    }
  } catch (error) {
    return {
      database: {
        status: 'down',
        info: { error: error.message }
      }
    }
  }
}
```

### 2. Metrics Collection Pattern

```typescript
// Coletar métricas de negócio e infraestrutura
this.metricsService.incrementCounter('documents.processed', {
  status: 'success',
  mimeType: 'application/pdf'
})

this.metricsService.recordHistogram('document.processing.duration', durationMs, {
  operation: 'text-extraction',
  file_size: fileSize
})
```

### 3. Kafka Metrics Export Pattern

```typescript
// Exportar métricas via Kafka (sem endpoints HTTP)
await this.kafkaMetricsPublisher.publish({
  timestamp: Date.now(),
  service: 'documents-service',
  metrics: {
    counters: this.metricsService.getCounters(),
    histograms: this.metricsService.getHistograms(),
    gauges: this.metricsService.getGauges()
  }
})
```

## Regras Estritas

### ✅ SEMPRE neste módulo:

- **Implementar health checks** para todos os componentes críticos
- **Coletar métricas de negócio** (documents processed, processing time)
- **Exportar métricas via Kafka** (arquitetura pura)
- **Monitorar status externo** (Supabase, Kafka, PostgreSQL)
- **Incluir contexto** nas métricas (documentId, operation, status)
- **Usar naming convention** padronizada para métricas
- **Implementar graceful degradation** em falhas de monitoring

### ❌ NUNCA neste módulo:

- **Expor endpoints HTTP** para métricas (usar Kafka apenas)
- **Coletar PII** ou dados sensíveis nas métricas
- **Criar métricas sem contexto** (sem labels/tags)
- **Depender de monitoring** para funcionamento do core
- **Implementar lógica de negócio** no monitoring

## Exemplos Representativos

### Metrics Service Completo

```typescript
@Injectable()
export class MetricsService {
  private counters = new Map<string, number>()
  private histograms = new Map<string, number[]>()
  private gauges = new Map<string, number>()

  incrementCounter(name: string, labels: Record<string, string> = {}): void {
    const key = this.buildKey(name, labels)
    const current = this.counters.get(key) || 0
    this.counters.set(key, current + 1)
  }

  recordHistogram(name: string, value: number, labels: Record<string, string> = {}): void {
    const key = this.buildKey(name, labels)
    if (!this.histograms.has(key)) {
      this.histograms.set(key, [])
    }
    this.histograms.get(key)!.push(value)
  }

  setGauge(name: string, value: number, labels: Record<string, string> = {}): void {
    const key = this.buildKey(name, labels)
    this.gauges.set(key, value)
  }

  getCounters(): Record<string, number> {
    return Object.fromEntries(this.counters)
  }

  getHistograms(): Record<string, { count: number; sum: number; avg: number }> {
    const result: Record<string, any> = {}
    
    for (const [key, values] of this.histograms.entries()) {
      if (values.length === 0) continue
      
      const sum = values.reduce((a, b) => a + b, 0)
      result[key] = {
        count: values.length,
        sum,
        avg: sum / values.length
      }
    }
    
    return result
  }

  getGauges(): Record<string, number> {
    return Object.fromEntries(this.gauges)
  }

  private buildKey(name: string, labels: Record<string, string>): string {
    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}="${v}"`)
      .join(',')
    
    return labelStr ? `${name}{${labelStr}}` : name
  }
}
```

### Kafka Metrics Publisher

```typescript
@Injectable()
export class KafkaMetricsPublisher {
  constructor(
    private readonly kafkaService: KafkaService,
    private readonly logger: AppLoggerService
  ) {}

  async publish(metricsData: MetricsData): Promise<void> {
    try {
      await this.kafkaService.send('metrics.documents-service', {
        key: 'metrics',
        value: JSON.stringify(metricsData),
        headers: {
          'content-type': 'application/json',
          'service': 'documents-service',
          'timestamp': Date.now().toString()
        }
      })

      this.logger.debug('Metrics published', {
        operation: 'kafka-metrics-publish',
        metricsCount: Object.keys(metricsData.metrics).length
      })
    } catch (error) {
      this.logger.error('Failed to publish metrics', {
        operation: 'kafka-metrics-publish',
        error: error.message
      })
      // Não falhar o serviço por erro em metrics
    }
  }
}
```

### Health Checks Implementation

```typescript
@Injectable()
export class HealthCheckService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly supabaseService: SupabaseStorageService,
    private readonly kafkaService: KafkaService
  ) {}

  @HealthCheck()
  async checkDatabase(): Promise<HealthIndicatorResult> {
    try {
      const start = Date.now()
      await this.dataSource.query('SELECT 1')
      const duration = Date.now() - start

      return {
        database: {
          status: 'up',
          info: { 
            connection: 'healthy',
            responseTimeMs: duration
          }
        }
      }
    } catch (error) {
      return {
        database: {
          status: 'down',
          info: { error: error.message }
        }
      }
    }
  }

  @HealthCheck()
  async checkStorage(): Promise<HealthIndicatorResult> {
    try {
      const start = Date.now()
      await this.supabaseService.client.storage.from('health').list()
      const duration = Date.now() - start

      return {
        storage: {
          status: 'up',
          info: { 
            provider: 'supabase',
            responseTimeMs: duration
          }
        }
      }
    } catch (error) {
      return {
        storage: {
          status: 'down',
          info: { error: error.message }
        }
      }
    }
  }

  @HealthCheck()
  async checkKafka(): Promise<HealthIndicatorResult> {
    try {
      const admin = this.kafkaService.admin()
      await admin.connect()
      const metadata = await admin.describeCluster()
      await admin.disconnect()

      return {
        kafka: {
          status: 'up',
          info: { 
            brokers: metadata.brokers.length,
            clusterId: metadata.clusterId
          }
        }
      }
    } catch (error) {
      return {
        kafka: {
          status: 'down',
          info: { error: error.message }
        }
      }
    }
  }
}
```

### Uso em Use Cases

```typescript
@Injectable()
export class ExtractDocumentText {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    private readonly textExtractor: TextExtractor,
    private readonly metricsService: MetricsService,
    private readonly logger: AppLoggerService
  ) {}

  async execute(request: ExtractDocumentTextRequest): Promise<ExtractDocumentTextResponse> {
    const startTime = Date.now()
    const traceId = this.logger.generateTraceId()

    try {
      // ... lógica do use case

      const duration = Date.now() - startTime

      // Métricas de sucesso
      this.metricsService.incrementCounter('documents.processed', {
        status: 'success',
        mimeType: request.mimeType
      })

      this.metricsService.recordHistogram('document.processing.duration', duration, {
        operation: 'text-extraction',
        mimeType: request.mimeType
      })

      this.logger.info('Document processed successfully', {
        operation: 'extract-document-text',
        documentId: document.id,
        duration,
        traceId
      })

      return right({ document })
    } catch (error) {
      const duration = Date.now() - startTime

      // Métricas de erro
      this.metricsService.incrementCounter('documents.processed', {
        status: 'error',
        error_type: error.constructor.name,
        mimeType: request.mimeType
      })

      this.metricsService.recordHistogram('document.processing.duration', duration, {
        operation: 'text-extraction',
        status: 'error'
      })

      this.logger.error('Document processing failed', {
        operation: 'extract-document-text',
        fileId: request.fileId,
        duration,
        traceId,
        error: error.message
      })

      return left(error)
    }
  }
}
```

### Configuração do Módulo

```typescript
@Module({
  providers: [
    MetricsService,
    KafkaMetricsPublisher,
    HealthCheckService,
  ],
  exports: [MetricsService, KafkaMetricsPublisher, HealthCheckService],
})
export class MonitoringModule {}
```

## Naming Conventions para Métricas

### Counters
- `documents.processed` - Total de documentos processados
- `documents.uploaded` - Total de uploads realizados
- `kafka.messages.produced` - Mensagens produzidas no Kafka
- `kafka.messages.consumed` - Mensagens consumidas do Kafka

### Histograms
- `document.processing.duration` - Tempo de processamento de documentos
- `database.query.duration` - Tempo de queries no banco
- `storage.upload.duration` - Tempo de upload para storage
- `kafka.produce.duration` - Tempo para produzir mensagem

### Gauges
- `active.connections` - Conexões ativas no banco
- `queue.size` - Tamanho da fila de processamento
- `memory.usage` - Uso de memória do serviço

## Dependências

- **Internas**: 
  - AppLoggerService (para logging)
  - Serviços externos (Database, Storage, Kafka)
- **Externas**: 
  - @nestjs/common (Injectable)
  - @nestjs/terminus (HealthCheck decorators)

## NUNCA nesta pasta

- **Expor endpoints HTTP** para métricas (usar Kafka apenas)
- **Coletar dados sensíveis** (PII, credenciais, etc)
- **Implementar lógica de negócio** no monitoring
- **Depender de monitoring** para funcionamento do core
- **Criar métricas sem contexto** ou labels
- **Bloquear operações** por falha no monitoring
