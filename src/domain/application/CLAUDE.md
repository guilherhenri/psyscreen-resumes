# Regras - Application Layer

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-29 | Modo: folder-focused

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

  async execute(request: ExtractDocumentTextRequest): Promise<ExtractDocumentTextResponse> {
    // Validação
    if (!isValidType(request.mimeType)) {
      return left(new InvalidDocumentTypeError(request.mimeType))
    }

    // Orquestração
    const publicUrl = await this.uploader.getPublicUrl(request.fileId)
    const extractedText = await this.textExtractor.extractFromUrl(publicUrl, request.mimeType)
    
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

### ❌ NUNCA nesta camada:
- **Implementar repositórios** (isso vai para infra)
- **Colocar lógica de negócio** (isso vai para entities)
- **Acessar banco de dados** diretamente
- **Usar exceptions** para fluxo normal
- **Depender de frameworks** específicos (além do NestJS básico)
- **Criar entidades sem factories** em testes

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
    const extractedText = await this.textExtractor.extractFromUrl(publicUrl, mimeType)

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
    return /^(application\/pdf)$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(mimeType)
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
      mimeType: 'application/pdf'
    })

    expect(result.isRight()).toBe(true)
    expect(result.value.document.originalName).toBe('document.pdf')
  })
})
```

## Dependências
- **Internas**: 
  - @/core/* (Either, Optional, Entity)
  - @/domain/enterprise/* (Entities)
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
