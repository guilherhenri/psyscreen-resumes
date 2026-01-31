# Regras - Text Extraction Infrastructure

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: full-scan

## Visão Geral

Camada de infraestrutura de extração de texto contendo implementações concretas para processamento de documentos usando office-text-extractor. Esta camada **implementa a interface TextExtractor** definida na application layer.

## Estrutura Interna

```
src/infra/extraction/
├── extraction.module.ts          # Módulo NestJS com inversão de dependência
└── office-text-extractor.ts     # Implementação concreta do TextExtractor
```

## Padrões Específicos

### Organização de Arquivos
- **extraction.module.ts**: Configuração do módulo com inversão de dependência
- **office-text-extractor.ts**: Implementação concreta extends TextExtractor

### Naming Conventions
- **Serviço**: OfficeTextExtractorService
- **Módulo**: ExtractionModule
- **Arquivos**: kebab-case.ts (office-text-extractor.ts)

### Imports/Exports
- **Importar interface TextExtractor** de domain/application
- **Exportar apenas interface TextExtractor** do módulo

## Padrões Fundamentais

### 1. Module Pattern com Inversão de Dependência

```typescript
@Module({
  providers: [
    {
      provide: TextExtractor,
      useClass: OfficeTextExtractorService,
    },
  ],
  exports: [TextExtractor],
})
export class ExtractionModule {}
```

### 2. Service Implementation Pattern

```typescript
@Injectable()
export class OfficeTextExtractorService extends TextExtractor {
  constructor(
    private readonly logger: AppLoggerService,
    private readonly retryService: RetryService
  ) {
    super()
  }

  async extract(buffer: Buffer, fileType: string): Promise<string> {
    const traceId = this.logger.generateTraceId()

    this.logger.info('Text extraction started', {
      operation: 'extract-text',
      fileType,
      bufferSize: buffer.length,
      traceId,
    })

    try {
      const result = await this.retryService.execute(
        async () => {
          const extractor = new TextExtractor(buffer)
          return await extractor.extractAsync()
        },
        {
          maxAttempts: 2,
          backoffMultiplier: 1.5,
          jitter: true,
        }
      )

      this.logger.info('Text extraction completed', {
        operation: 'extract-text',
        fileType,
        textLength: result.length,
        traceId,
        success: true,
      })

      return result
    } catch (error) {
      this.logger.error('Text extraction failed', {
        operation: 'extract-text',
        fileType,
        traceId,
        error: error.message,
      })

      throw new TextExtractionFailedError(fileType, error.message)
    }
  }
}
```

### 3. URL-based Extraction Pattern

```typescript
async extractFromUrl(url: string, fileType: string): Promise<string> {
  const traceId = this.logger.generateTraceId()

  this.logger.info('URL-based text extraction started', {
    operation: 'extract-from-url',
    url,
    fileType,
    traceId,
  })

  try {
    // Download file from URL
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Failed to download file: ${response.statusText}`)
    }

    const buffer = Buffer.from(await response.arrayBuffer())

    // Extract text from downloaded buffer
    const result = await this.extract(buffer, fileType)

    this.logger.info('URL-based text extraction completed', {
      operation: 'extract-from-url',
      url,
      textLength: result.length,
      traceId,
      success: true,
    })

    return result
  } catch (error) {
    this.logger.error('URL-based text extraction failed', {
      operation: 'extract-from-url',
      url,
      traceId,
      error: error.message,
    })

    throw new TextExtractionFailedError(fileType, error.message)
  }
}
```

## Regras Estritas

### ✅ SEMPRE nesta camada:
- **Estender TextExtractor** interface da application layer
- **Usar @Injectable()** no serviço
- **Implementar retry policies** para operações de extração
- **Usar structured logging** com tracing context
- **Tratar erros específicos** do extractor
- **Validar tipos de arquivo** suportados
- **Implementar ambos os métodos**: extract() e extractFromUrl()

### ❌ NUNCA nesta camada:
- **Exportar classe concreta** (apenas interface TextExtractor)
- **Processar tipos de arquivo** não suportados sem validação
- **Esquecer retry policies** para extrações
- **Ignorar logging** em operações críticas
- **Expor conteúdo completo** dos documentos nos logs
- **Criar métodos públicos** além da interface TextExtractor

## Exemplos Representativos

### Serviço Completo

```typescript
// src/infra/extraction/office-text-extractor.ts
import { Injectable } from '@nestjs/common'
import { TextExtractor as OfficeTextExtractor } from 'office-text-extractor'

import { AppLoggerService } from '@/infra/logging/app-logger.service'
import { RetryService } from '@/infra/retry/retry.service'
import { TextExtractor } from '@/domain/application/extraction/text-extractor'

@Injectable()
export class OfficeTextExtractorService extends TextExtractor {
  constructor(
    private readonly logger: AppLoggerService,
    private readonly retryService: RetryService
  ) {
    super()
  }

  async extract(buffer: Buffer, fileType: string): Promise<string> {
    const traceId = this.logger.generateTraceId()

    this.logger.info('Text extraction started', {
      operation: 'extract-text',
      fileType,
      bufferSize: buffer.length,
      traceId,
    })

    try {
      // Validate file type
      if (!this.isSupportedFileType(fileType)) {
        throw new UnsupportedFileTypeError(fileType)
      }

      const result = await this.retryService.execute(
        async () => {
          const extractor = new OfficeTextExtractor(buffer)
          return await extractor.extractAsync()
        },
        {
          maxAttempts: 2,
          backoffMultiplier: 1.5,
          jitter: true,
        }
      )

      this.logger.info('Text extraction completed', {
        operation: 'extract-text',
        fileType,
        textLength: result.length,
        traceId,
        success: true,
      })

      return result
    } catch (error) {
      this.logger.error('Text extraction failed', {
        operation: 'extract-text',
        fileType,
        traceId,
        error: error.message,
      })

      throw new TextExtractionFailedError(fileType, error.message)
    }
  }

  async extractFromUrl(url: string, fileType: string): Promise<string> {
    const traceId = this.logger.generateTraceId()

    this.logger.info('URL-based text extraction started', {
      operation: 'extract-from-url',
      url,
      fileType,
      traceId,
    })

    try {
      // Validate file type
      if (!this.isSupportedFileType(fileType)) {
        throw new UnsupportedFileTypeError(fileType)
      }

      // Download file from URL
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(`Failed to download file: ${response.statusText}`)
      }

      const buffer = Buffer.from(await response.arrayBuffer())

      // Extract text from downloaded buffer
      const result = await this.extract(buffer, fileType)

      this.logger.info('URL-based text extraction completed', {
        operation: 'extract-from-url',
        url,
        textLength: result.length,
        traceId,
        success: true,
      })

      return result
    } catch (error) {
      this.logger.error('URL-based text extraction failed', {
        operation: 'extract-from-url',
        url,
        traceId,
        error: error.message,
      })

      throw new TextExtractionFailedError(fileType, error.message)
    }
  }

  private isSupportedFileType(fileType: string): boolean {
    const supportedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]
    return supportedTypes.includes(fileType)
  }
}
```

### Módulo Completo

```typescript
// src/infra/extraction/extraction.module.ts
import { Module } from '@nestjs/common'

import { LoggingModule } from '@/infra/logging/logging.module'
import { RetryModule } from '@/infra/retry/retry.module'
import { TextExtractor } from '@/domain/application/extraction/text-extractor'

import { OfficeTextExtractorService } from './office-text-extractor'

@Module({
  imports: [LoggingModule, RetryModule],
  providers: [
    {
      provide: TextExtractor,
      useClass: OfficeTextExtractorService,
    },
  ],
  exports: [TextExtractor],
})
export class ExtractionModule {}
```

## Testes

### Unit Tests

```typescript
// src/infra/extraction/office-text-extractor.spec.ts
import { Test, TestingModule } from '@nestjs/testing'

import { LoggingModule } from '@/infra/logging/logging.module'
import { RetryModule } from '@/infra/retry/retry.module'

import { OfficeTextExtractorService } from './office-text-extractor'

describe('OfficeTextExtractorService', () => {
  let service: OfficeTextExtractorService
  let module: TestingModule

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [LoggingModule, RetryModule],
      providers: [OfficeTextExtractorService],
    }).compile()

    service = module.get<OfficeTextExtractorService>(OfficeTextExtractorService)
  })

  it('should extract text from PDF buffer', async () => {
    const pdfBuffer = Buffer.from('%PDF-1.4 sample content')
    
    const result = await service.extract(pdfBuffer, 'application/pdf')
    
    expect(result).toBeDefined()
    expect(typeof result).toBe('string')
  })

  it('should extract text from URL', async () => {
    const testUrl = 'https://example.com/document.pdf'
    
    // Mock fetch to return test PDF
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(Buffer.from('%PDF-1.4 sample content')),
    })

    const result = await service.extractFromUrl(testUrl, 'application/pdf')
    
    expect(result).toBeDefined()
    expect(typeof result).toBe('string')
  })

  it('should reject unsupported file types', async () => {
    const buffer = Buffer.from('image content')
    
    await expect(
      service.extract(buffer, 'image/jpeg')
    ).rejects.toThrow('Unsupported file type')
  })
})
```

## Dependências

- **Internas**: 
  - @/domain/application/extraction/TextExtractor (interface)
  - @/infra/logging/AppLoggerService (logging)
  - @/infra/retry/RetryService (retry policies)
- **Externas**: 
  - office-text-extractor
  - @nestjs/common

## NUNCA nesta pasta

- **Exportar classe concreta** OfficeTextExtractorService
- **Processar tipos de arquivo** não suportados
- **Esquecer retry policies** para extrações
- **Ignorar structured logging** com tracing
- **Expor conteúdo completo** dos documentos nos logs
- **Criar métodos públicos** além da interface TextExtractor
