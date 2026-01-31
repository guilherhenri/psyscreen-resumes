# Logging Module - Padrões e Convenções

> Herda de: ../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: feature-driven (Production Readiness)

## Visão Geral

Módulo responsável por structured logging com tracing context para observabilidade completa do sistema. Implementa logging em JSON com metadados estruturados e trace IDs para correlação de eventos.

## Estrutura Interna

```
src/infra/logging/
├── app-logger.service.ts    # Serviço principal de logging
├── logging.module.ts         # Configuração do módulo
└── CLAUDE.md               # Este arquivo
```

## Padrões Específicos

### 1. Structured Logging Pattern

```typescript
// Sempre usar logging estruturado com contexto
this.logger.info('Operation started', {
  operation: 'extract-document-text',
  documentId: document.id,
  traceId: this.generateTraceId(),
  metadata: {
    fileName: document.originalName,
    mimeType: document.mimeType
  }
})

// Para erros, incluir stack trace e contexto
this.logger.error('Operation failed', {
  operation: 'extract-document-text',
  documentId: document.id,
  traceId,
  error: error.message,
  stack: error.stack,
  metadata: {
    retryAttempt: attempt,
    totalAttempts: maxAttempts
  }
})
```

### 2. Trace ID Generation

```typescript
// Gerar trace ID no início das operações
const traceId = this.logger.generateTraceId()

// Propagar trace ID em todos os logs da operação
this.logger.info('Step completed', {
  operation: 'multi-step-process',
  step: 'validation',
  traceId,
  // ... outros metadados
})
```

### 3. Log Levels

- **info**: Operações normais, estado do sistema
- **warn**: Recuperação de erro, condições anômalas mas esperadas
- **error**: Falhas que requerem atenção
- **debug**: Informação detalhada para debugging (apenas em dev)

### 4. Campos Obrigatórios

```typescript
interface LogContext {
  operation: string        // Nome da operação
  traceId?: string        // ID para correlação
  documentId?: string    // ID do documento (se aplicável)
  error?: string         // Mensagem de erro (se aplicável)
  metadata?: object      // Metadados adicionais
}
```

## Regras Estritas

### ✅ SEMPRE neste módulo:

- **Usar structured logging** com objetos JSON
- **Incluir trace ID** para correlação de eventos
- **Adicionar operation name** em todos os logs
- **Logar início e fim** de operações críticas
- **Incluir contexto específico** (documentId, fileId, etc)
- **Logar erros com stack trace** e contexto completo
- **Usar níveis apropriados** (info/warn/error/debug)

### ❌ NUNCA neste módulo:

- **Usar console.log** direto (sempre via AppLogger)
- **Logar informações sensíveis** (senhas, tokens, etc)
- **Criar logs sem contexto** (mensagens soltas)
- **Logar em formato não-estruturado**
- **Esquecer trace ID** em operações assíncronas

## Exemplos Representativos

### Serviço Completo

```typescript
@Injectable()
export class AppLoggerService {
  private readonly logger: Logger

  constructor() {
    this.logger = new Logger(AppLoggerService.name)
  }

  generateTraceId(): string {
    return `trace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  info(message: string, context: LogContext): void {
    this.logger.log(message, this.formatContext(context))
  }

  warn(message: string, context: LogContext): void {
    this.logger.warn(message, this.formatContext(context))
  }

  error(message: string, context: LogContext): void {
    this.logger.error(message, this.formatContext(context))
  }

  debug(message: string, context: LogContext): void {
    if (process.env.NODE_ENV === 'development') {
      this.logger.debug(message, this.formatContext(context))
    }
  }

  private formatContext(context: LogContext): string {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      service: 'documents-service',
      ...context
    })
  }
}
```

### Uso em Use Cases

```typescript
@Injectable()
export class ExtractDocumentText {
  constructor(
    private readonly logger: AppLoggerService,
    // ... outras dependências
  ) {}

  async execute(request: ExtractDocumentTextRequest): Promise<ExtractDocumentTextResponse> {
    const traceId = this.logger.generateTraceId()

    this.logger.info('Starting text extraction', {
      operation: 'extract-document-text',
      fileId: request.fileId,
      originalName: request.originalName,
      mimeType: request.mimeType,
      traceId
    })

    try {
      // ... lógica do use case

      this.logger.info('Text extraction completed', {
        operation: 'extract-document-text',
        documentId: document.id,
        traceId,
        metadata: {
          extractedTextLength: document.extractedText.length,
          processingTimeMs: Date.now() - startTime
        }
      })

      return right({ document })
    } catch (error) {
      this.logger.error('Text extraction failed', {
        operation: 'extract-document-text',
        fileId: request.fileId,
        traceId,
        error: error.message,
        stack: error.stack
      })

      return left(new TextExtractionFailedError(request.fileId, request.mimeType, error))
    }
  }
}
```

### Uso em Infraestrutura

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
      operation: 'supabase-upload',
      fileName: params.fileName,
      fileSize: params.file.length,
      traceId
    })

    try {
      const result = await this.client.storage
        .from('documents')
        .upload(params.fileName, params.file)

      this.logger.info('Upload completed', {
        operation: 'supabase-upload',
        fileName: params.fileName,
        traceId,
        metadata: {
          path: result.data.path,
          fullText: result.data.fullPath
        }
      })

      return { url: result.data.path }
    } catch (error) {
      this.logger.error('Upload failed', {
        operation: 'supabase-upload',
        fileName: params.fileName,
        traceId,
        error: error.message,
        metadata: {
          errorCode: error.error_code,
          statusCode: error.status
        }
      })

      throw error
    }
  }
}
```

## Configuração do Módulo

```typescript
@Module({
  providers: [AppLoggerService],
  exports: [AppLoggerService],
})
export class LoggingModule {}
```

## Dependências

- **Internas**: Nenhuma (serviço puro)
- **Externas**: @nestjs/common (Logger)

## NUNCA nesta pasta

- **Implementar lógica de negócio** (isso vai para domain)
- **Acessar banco de dados** diretamente
- **Criar acoplamento** com serviços específicos
- **Logar informações sensíveis** (PII, credenciais)
- **Usar para debugging excessivo** em produção
