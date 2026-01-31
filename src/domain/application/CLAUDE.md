# Regras - Application Layer

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: feature-driven (Production Readiness)

## Visão Geral

Camada de Application contendo casos de uso (use cases), interfaces de repositórios e serviços de aplicação. Esta camada **orquestra o fluxo de negócio** sem conter lógica de negócio propriamente dita, delegando para as entidades do domínio.

## Estrutura Interna

```
src/domain/application/
├── extraction/        # Interfaces para extração de texto
├── repositories/      # Interfaces de repositórios (Ports)
├── storage/          # Interfaces para upload/storage
└── use-cases/        # Casos de uso concretos
    ├── errors/       # Erros específicos dos use cases
    └── *.spec.ts     # Testes unitários
```

## Padrões Específicos

### Organização de Arquivos

- **use-cases/**: Classes concretas com @Injectable()
- **repositories/**: Interfaces abstratas (Ports)
- **extraction/**: Interfaces para serviços externos
- **storage/**: Interfaces para upload/download
- **errors/**: Classes de erro específicas

### Naming Conventions

- **Use Cases**: Verbo + Substantivo (ExtractDocumentText)
- **Interfaces**: Nome descritivo + sufixo (DocumentsRepository)
- **Erros**: Nome específico + sufixo Error (InvalidDocumentTypeError)
- **Arquivos**: kebab-case.ts (extract-document-text.ts)

### Imports/Exports

- **Importar entidades** de domain/enterprise
- **Importar core types** (@/core/either, @/core/optional)
- **Exportar interfaces** para infra implementar
- **Usar path aliases** @/ para src

## Padrões Fundamentais

### 1. Use Case Pattern

```typescript
@Injectable()
export class ExtractDocumentText {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    private readonly uploader: Uploader,
    private readonly textExtractor: TextExtractor
  ) {}

  async execute(
    request: ExtractDocumentTextRequest
  ): Promise<ExtractDocumentTextResponse> {
    // Validação
    if (!isValidType(request.mimeType)) {
      return left(new InvalidDocumentTypeError(request.mimeType))
    }

    // Orquestração
    const publicUrl = await this.uploader.getPublicUrl(request.fileId)
    const extractedText = await this.textExtractor.extractFromUrl(
      publicUrl,
      request.mimeType
    )

    // Criação de entidade
    const document = Document.create({
      originalName: request.originalName,
      url: publicUrl,
      extractedText,
    })

    // Persistência
    await this.documentsRepository.create(document)

    return right({ document })
  }
}
```

### 2. Repository Interface Pattern

```typescript
export abstract class DocumentsRepository {
  abstract create(document: Document): Promise<void>
  abstract findById(id: string): Promise<Document | null>
  abstract findByUrl(url: string): Promise<Document | null>
  // NUNCA implementações concretas aqui
}
```

### 3. Service Interface Pattern

```typescript
export abstract class TextExtractor {
  abstract extract(buffer: Buffer, fileType: string): Promise<string>
  abstract extractFromUrl(url: string, fileType: string): Promise<string>
}

export abstract class Uploader {
  abstract upload(file: Buffer, fileName: string): Promise<{ fileId: string }>
  abstract getPublicUrl(fileId: string): Promise<string>
}
```

### 4. Error Pattern

```typescript
export class InvalidDocumentTypeError extends Error implements UseCaseError {
  constructor(public readonly mimeType: string) {
    super(`Invalid document type: ${mimeType}`)
  }
}
```

## Regras Estritas

### ✅ SEMPRE nesta camada:

- **Usar @Injectable()** em use cases
- **Retornar Either<L, R>** em todos os use cases
- **Injetar dependências** via construtor readonly
- **Criar interfaces** para repositórios e serviços
- **Validar inputs** no início do use case
- **Orquestrar fluxo** sem lógica de negócio
- **Testar unitariamente** cada use case
- **Propagar erros** com contexto específico
- **Adicionar logging** para operações críticas

### ❌ NUNCA nesta camada:

- **Implementar repositórios** (isso vai para infra)
- **Colocar lógica de negócio** (isso vai para entities)
- **Acessar banco de dados** diretamente
- **Usar exceptions** para fluxo normal
- **Depender de frameworks** específicos (além do NestJS básico)
- **Criar entidades sem factories** em testes
- **Ignorar tratamento de erros** específicos do domínio

## Exemplos Representativos

### Use Case Completo

```typescript
// src/domain/application/use-cases/extract-document-text.ts
import { Injectable } from '@nestjs/common'
import { type Either, left, right } from '@/core/either'
import { Document } from '@/domain/enterprise/entities/document'

import { TextExtractor } from '../extraction/text-extractor'
import { DocumentsRepository } from '../repositories/documents-repository'
import { Uploader } from '../storage/uploader'
import { InvalidDocumentTypeError } from './errors/invalid-document-type'

interface ExtractDocumentTextRequest {
  fileId: string
  originalName: string
  mimeType: string
}

type ExtractDocumentTextResponse = Either<
  InvalidDocumentTypeError,
  {
    document: Document
  }
>

@Injectable()
export class ExtractDocumentText {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    private readonly uploader: Uploader,
    private readonly textExtractor: TextExtractor
  ) {}

  async execute({
    fileId,
    originalName,
    mimeType,
  }: ExtractDocumentTextRequest): Promise<ExtractDocumentTextResponse> {
    // Validação de input
    if (!this.isValidDocumentType(mimeType)) {
      return left(new InvalidDocumentTypeError(mimeType))
    }

    // Orquestração do fluxo
    const publicUrl = await this.uploader.getPublicUrl(fileId)
    const extractedText = await this.textExtractor.extractFromUrl(
      publicUrl,
      mimeType
    )

    // Delegar lógica para entidade
    const document = Document.create({
      originalName,
      url: publicUrl,
      extractedText,
    })

    // Persistência via interface
    await this.documentsRepository.create(document)

    return right({ document })
  }

  private isValidDocumentType(mimeType: string): boolean {
    return /^(application\/pdf)$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(
      mimeType
    )
  }
}
```

### Repository Interface

```typescript
// src/domain/application/repositories/documents-repository.ts
import type { Document } from '@/domain/enterprise/entities/document'

export abstract class DocumentsRepository {
  abstract create(document: Document): Promise<void>
  abstract findById(id: string): Promise<Document | null>
  abstract findByUrl(url: string): Promise<Document | null>
  abstract delete(id: string): Promise<void>
}
```

### Service Interface

```typescript
// src/domain/application/extraction/text-extractor.ts
export abstract class TextExtractor {
  abstract extract(buffer: Buffer, fileType: string): Promise<string>
  abstract extractFromUrl(url: string, fileType: string): Promise<string>
}
```

### Error Class

```typescript
// src/domain/application/use-cases/errors/invalid-document-type.ts
import { UseCaseError } from '@/core/errors/use-case-error'

export class InvalidDocumentTypeError extends Error implements UseCaseError {
  constructor(public readonly mimeType: string) {
    super(`Invalid document type: ${mimeType}`)
  }
}
```

## Testes

### Estrutura de Testes

```typescript
// src/domain/application/use-cases/extract-document-text.spec.ts
import { InMemoryDocumentsRepository } from '@/test/repositories/in-memory-documents-repository'
import { FakeUploader } from '@/test/storage/fake-uploader'
import { FakeTextExtractor } from '@/test/extraction/fake-text-extractor'
import { ExtractDocumentText } from './extract-document-text'

describe('ExtractDocumentText', () => {
  let documentsRepository: InMemoryDocumentsRepository
  let uploader: FakeUploader
  let textExtractor: FakeTextExtractor
  let sut: ExtractDocumentText

  beforeEach(() => {
    documentsRepository = new InMemoryDocumentsRepository()
    uploader = new FakeUploader()
    textExtractor = new FakeTextExtractor()
    sut = new ExtractDocumentText(documentsRepository, uploader, textExtractor)
  })

  it('should extract text from valid document', async () => {
    const result = await sut.execute({
      fileId: 'file-id',
      originalName: 'document.pdf',
      mimeType: 'application/pdf',
    })

    expect(result.isRight()).toBe(true)
    expect(result.value.document.originalName).toBe('document.pdf')
  })
})
```

## 🔄 Error Handling Patterns

### 1. Domain-Specific Error Classes

```typescript
// src/domain/application/use-cases/errors/document-upload-failed.ts
import { UseCaseError } from '@/core/errors/use-case-error'

export class DocumentUploadFailedError extends Error implements UseCaseError {
  constructor(
    public readonly documentId: string,
    public readonly reason: string,
    public readonly originalError?: Error
  ) {
    super(`Document upload failed: ${reason}`)
    this.name = 'DocumentUploadFailedError'
  }
}

// src/domain/application/use-cases/errors/text-extraction-failed.ts
export class TextExtractionFailedError extends Error implements UseCaseError {
  constructor(
    public readonly documentId: string,
    public readonly mimeType: string,
    public readonly originalError?: Error
  ) {
    super(`Text extraction failed for ${mimeType} document`)
    this.name = 'TextExtractionFailedError'
  }
}
```

### 2. Enhanced Use Case with Error Context

```typescript
@Injectable()
export class ExtractDocumentText {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    private readonly uploader: Uploader,
    private readonly textExtractor: TextExtractor,
    private readonly logger: AppLoggerService // Adicionado logging
  ) {}

  async execute({
    fileId,
    originalName,
    mimeType,
  }: ExtractDocumentTextRequest): Promise<ExtractDocumentTextResponse> {
    const traceId = this.logger.generateTraceId()

    this.logger.info('Starting text extraction', {
      operation: 'extract-document-text',
      fileId,
      originalName,
      mimeType,
      traceId,
    })

    // Validação de input com erro específico
    if (!this.isValidDocumentType(mimeType)) {
      const error = new InvalidDocumentTypeError(mimeType)
      this.logger.warn('Invalid document type', {
        operation: 'extract-document-text',
        mimeType,
        traceId,
        error: error.message,
      })
      return left(error)
    }

    try {
      // Orquestração com tratamento de erro específico
      const publicUrl = await this.uploader.getPublicUrl(fileId)

      const extractedText = await this.textExtractor.extractFromUrl(
        publicUrl,
        mimeType
      )

      // Delegar lógica para entidade
      const document = Document.create({
        originalName,
        url: publicUrl,
        extractedText,
      })

      // Persistência via interface
      await this.documentsRepository.create(document)

      this.logger.info('Text extraction completed', {
        operation: 'extract-document-text',
        documentId: document.id,
        traceId,
        success: true,
      })

      return right({ document })
    } catch (error) {
      // Erro específico com contexto
      const extractionError = new TextExtractionFailedError(
        fileId,
        mimeType,
        error instanceof Error ? error : new Error(String(error))
      )

      this.logger.error('Text extraction failed', {
        operation: 'extract-document-text',
        fileId,
        mimeType,
        traceId,
        error: extractionError.message,
        originalError: error instanceof Error ? error.message : String(error),
      })

      return left(extractionError)
    }
  }

  private isValidDocumentType(mimeType: string): boolean {
    return /^(application\/pdf)$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(
      mimeType
    )
  }
}
```

### 3. Error Recovery Pattern

```typescript
@Injectable()
export class ConfirmUpload {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    private readonly uploader: Uploader,
    private readonly logger: AppLoggerService
  ) {}

  async execute({
    fileId,
    originalName,
    mimeType,
  }: ConfirmUploadRequest): Promise<ConfirmUploadResponse> {
    const traceId = this.logger.generateTraceId()

    try {
      // Verificar se o arquivo realmente existe no storage
      const publicUrl = await this.uploader.getPublicUrl(fileId)

      // Criar documento com status "uploaded"
      const document = Document.create({
        originalName,
        url: publicUrl,
        extractedText: '', // Ainda não extraído
      })

      await this.documentsRepository.create(document)

      this.logger.info('Upload confirmed', {
        operation: 'confirm-upload',
        documentId: document.id,
        fileId,
        traceId,
      })

      return right({ document })
    } catch (error) {
      // Tentar recuperação: verificar se documento já existe
      const existingDoc = await this.documentsRepository.findByUrl(
        `https://storage.url/${fileId}`
      )

      if (existingDoc) {
        this.logger.warn('Document already exists, returning existing', {
          operation: 'confirm-upload',
          documentId: existingDoc.id,
          fileId,
          traceId,
        })
        return right({ document: existingDoc })
      }

      const confirmError = new UploadConfirmationFailedError(
        fileId,
        error instanceof Error ? error.message : String(error)
      )

      this.logger.error('Upload confirmation failed', {
        operation: 'confirm-upload',
        fileId,
        traceId,
        error: confirmError.message,
      })

      return left(confirmError)
    }
  }
}
```

### 4. Validation Error Pattern

```typescript
@Injectable()
export class GeneratePresignedUrl {
  constructor(
    private readonly uploader: Uploader,
    private readonly logger: AppLoggerService
  ) {}

  async execute({
    fileName,
    fileType,
  }: GeneratePresignedUrlRequest): Promise<GeneratePresignedUrlResponse> {
    const traceId = this.logger.generateTraceId()

    // Validações específicas com erros detalhados
    if (!fileName || fileName.trim().length === 0) {
      const error = new InvalidFileNameError(fileName)
      this.logger.warn('Invalid file name', {
        operation: 'generate-presigned-url',
        fileName,
        traceId,
        error: error.message,
      })
      return left(error)
    }

    if (!this.isValidFileType(fileType)) {
      const error = new InvalidDocumentTypeError(fileType)
      this.logger.warn('Invalid file type', {
        operation: 'generate-presigned-url',
        fileType,
        traceId,
        error: error.message,
      })
      return left(error)
    }

    try {
      const presignedUrl = await this.uploader.generatePresignedUrl({
        fileName,
        fileType,
        expiresIn: 900, // 15 minutos
      })

      this.logger.info('Presigned URL generated', {
        operation: 'generate-presigned-url',
        fileName,
        fileType,
        traceId,
      })

      return right({ presignedUrl })
    } catch (error) {
      const generateError = new PresignedUrlGenerationFailedError(
        fileName,
        error instanceof Error ? error.message : String(error)
      )

      this.logger.error('Presigned URL generation failed', {
        operation: 'generate-presigned-url',
        fileName,
        traceId,
        error: generateError.message,
      })

      return left(generateError)
    }
  }

  private isValidFileType(fileType: string): boolean {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]
    return allowedTypes.includes(fileType)
  }
}
```

## Dependências

- **Internas**:
  - @/core/\* (Either, Optional, Entity)
  - @/domain/enterprise/\* (Entities)
- **Externas**:
  - @nestjs/common (Injectable)
  - Nenhuma outra dependência externa

## NUNCA nesta pasta

- **Implementações concretas** de repositórios
- **Lógica de negócio específica** das entidades
- **Acesso direto a banco** ou APIs
- **Validações complexas** (isso vai para entities)
- **Controllers ou handlers** (isso vai para infra)
- **Mappers ou conversores** (isso vai para infra)
