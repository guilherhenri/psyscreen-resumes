# Regras - Test Layer

> Herda de: ../CLAUDE.md  
> Última atualização: 2026-01-29 | Modo: folder-focused

## Visão Geral

Camada de testes contendo factories, repositórios em memória, helpers e configurações para testes unitários e de integração. Esta camada fornece **infraestrutura de testes** isolada e reutilizável para todo o projeto.

## Estrutura Interna

```
test/
├── config/           # Configurações para testes (Kafka, clients)
├── extraction/       # Doubles para extração de texto
├── factories/        # Factory pattern para criar entidades
├── helpers/          # Helpers utilitários para testes
├── repositories/     # Repositórios em memória
├── storage/          # Doubles para storage/upload
└── setup-integration.ts # Setup para testes de integração
```

## Padrões Específicos

### Organização de Arquivos
- **factories/**: Funções make*() com faker
- **repositories/**: Implementações em memória das interfaces
- **helpers/**: Funções utilitárias para setup/teardown
- **config/**: Configurações específicas de teste
- **extraction/**: Fake implementations para serviços externos

### Naming Conventions
- **Factories**: make + NomeEntidade (makeDocument)
- **Repositories**: InMemory + Nome + Repository (InMemoryDocumentsRepository)
- **Fakes**: Fake + NomeServiço (FakeTextExtractor, FakeUploader)
- **Config**: Nome + .config.ts (kafka.config.ts)

### Imports/Exports
- **Importar entidades** de @/domain/enterprise
- **Importar interfaces** de @/domain/application
- **Importar @faker-js/faker** para dados aleatórios
- **Usar path aliases** @test/* para test files

## Padrões Fundamentais

### 1. Factory Pattern
```typescript
// test/factories/make-document.ts
import { faker } from '@faker-js/faker'
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { Document, type DocumentProps } from '@/domain/enterprise/entities/document'

export function makeDocument(
  override: Partial<DocumentProps> = {},
  id?: UniqueEntityID
) {
  const document = Document.create(
    {
      originalName: faker.system.commonFileName('pdf'),
      extractedText: faker.lorem.paragraph(),
      url: faker.internet.url(),
      createdAt: faker.date.recent(),
      ...override,
    },
    id
  )

  return document
}
```

### 2. In-Memory Repository Pattern
```typescript
// test/repositories/in-memory-documents-repository.ts
import { DomainEvents } from '@/core/events/domain-events'
import type { DocumentsRepository } from '@/domain/application/repositories/documents-repository'
import type { Document } from '@/domain/enterprise/entities/document'

export class InMemoryDocumentsRepository implements DocumentsRepository {
  public items: Array<Document> = []

  async create(document: Document): Promise<void> {
    this.items.push(document)
    DomainEvents.dispatchEventsForAggregate(document.id)
  }

  async findById(id: string): Promise<Document | null> {
    return this.items.find(item => item.id.toString() === id) || null
  }

  async findByUrl(url: string): Promise<Document | null> {
    return this.items.find(item => item.url === url) || null
  }
}
```

### 3. Fake Service Pattern
```typescript
// test/extraction/fake-text-extractor.ts
import { TextExtractor } from '@/domain/application/extraction/text-extractor'

export class FakeTextExtractor implements TextExtractor {
  async extract(buffer: Buffer, fileType: string): Promise<string> {
    return 'Fake extracted text from buffer'
  }

  async extractFromUrl(url: string, fileType: string): Promise<string> {
    return `Fake extracted text from ${url}`
  }
}
```

### 4. Integration Test Setup
```typescript
// test/setup-integration.ts
import { randomUUID } from 'node:crypto'
import { DataSource } from 'typeorm'
import { getDataSourceOptions } from '@/infra/database/data-source'
import { envSchema } from '@/infra/env/env'

process.env.DATABASE_SCHEMA = randomUUID()
process.env.SUPABASE_BUCKET_NAME = 'documents-test'

const env = envSchema.parse(process.env)
jest.setTimeout(60000)

const dataSource = new DataSource(getDataSourceOptions())

beforeAll(async () => {
  await dataSource.initialize()
  await dataSource.query(`CREATE SCHEMA IF NOT EXISTS "${env.DATABASE_SCHEMA}"`)
  await dataSource.runMigrations()
})

afterAll(async () => {
  await dataSource.query(`DROP SCHEMA IF EXISTS "${env.DATABASE_SCHEMA}" CASCADE`)
  await dataSource.destroy()
})
```

## Regras Estritas

### ✅ SEMPRE nesta camada:
- **Usar factories** para criar entidades em testes
- **Implementar interfaces** completas nos fakes
- **Usar @faker-js/faker** para dados realistas
- **Dispatch domain events** nos repositórios em memória
- **Criar schemas isolados** para testes de integração
- **Limpar recursos** após os testes
- **Usar beforeEach/afterEach** para isolamento

### ❌ NUNCA nesta camada:
- **Acessar banco real** em testes unitários
- **Criar factories sem faker** (dados fixos)
- **Implementar interfaces parciais** nos fakes
- **Esquecer de limpar** recursos entre testes
- **Usar dados hardcoded** (exceto em casos específicos)
- **Compartilhar estado** entre testes

## Exemplos Representativos

### Factory Completa
```typescript
// test/factories/make-document.ts
import { faker } from '@faker-js/faker'
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { Document, type DocumentProps } from '@/domain/enterprise/entities/document'

export function makeDocument(
  override: Partial<DocumentProps> = {},
  id?: UniqueEntityID
) {
  const document = Document.create(
    {
      originalName: faker.system.commonFileName('pdf'),
      extractedText: faker.lorem.paragraphs(3),
      url: faker.internet.url(),
      createdAt: faker.date.recent(),
      ...override,
    },
    id
  )

  return document
}

// Factory com dados específicos para testes
export function makeDocumentWithText(text: string, id?: UniqueEntityID) {
  return makeDocument({ extractedText: text }, id)
}

// Factory com PDF específico
export function makePdfDocument(name?: string, id?: UniqueEntityID) {
  return makeDocument({
    originalName: name || faker.system.commonFileName('pdf'),
  }, id)
}
```

### In-Memory Repository Completo
```typescript
// test/repositories/in-memory-documents-repository.ts
import { DomainEvents } from '@/core/events/domain-events'
import type { DocumentsRepository } from '@/domain/application/repositories/documents-repository'
import type { Document } from '@/domain/enterprise/entities/document'

export class InMemoryDocumentsRepository implements DocumentsRepository {
  public items: Array<Document> = []

  async create(document: Document): Promise<void> {
    this.items.push(document)
    DomainEvents.dispatchEventsForAggregate(document.id)
  }

  async findById(id: string): Promise<Document | null> {
    return this.items.find(item => item.id.toString() === id) || null
  }

  async findByUrl(url: string): Promise<Document | null> {
    return this.items.find(item => item.url === url) || null
  }

  async delete(id: string): Promise<void> {
    const index = this.items.findIndex(item => item.id.toString() === id)
    if (index !== -1) {
      this.items.splice(index, 1)
    }
  }

  // Helper para testes
  clear() {
    this.items = []
  }

  // Helper para verificar estado
  findByIdExists(id: string): boolean {
    return this.items.some(item => item.id.toString() === id)
  }
}
```

### Fake Service Completo
```typescript
// test/extraction/fake-text-extractor.ts
import { TextExtractor } from '@/domain/application/extraction/text-extractor'

export class FakeTextExtractor implements TextExtractor {
  private extractedTexts = new Map<string, string>()

  async extract(buffer: Buffer, fileType: string): Promise<string> {
    // Simular extração baseada no tipo de arquivo
    if (fileType === 'application/pdf') {
      return 'Fake PDF content extracted from buffer'
    }
    return 'Fake document content extracted from buffer'
  }

  async extractFromUrl(url: string, fileType: string): Promise<string> {
    // Retornar texto customizado se configurado
    if (this.extractedTexts.has(url)) {
      return this.extractedTexts.get(url)!
    }

    // Simular extração baseada no tipo
    if (fileType === 'application/pdf') {
      return `Fake PDF content from ${url}`
    }
    return `Fake document content from ${url}`
  }

  // Helper para configurar texto específico em testes
  setExtractedText(url: string, text: string) {
    this.extractedTexts.set(url, text)
  }

  // Helper para verificar chamadas
  getExtractedTexts(): Map<string, string> {
    return new Map(this.extractedTexts)
  }

  clear() {
    this.extractedTexts.clear()
  }
}
```

### Fake Storage
```typescript
// test/storage/fake-uploader.ts
import { Uploader } from '@/domain/application/storage/uploader'

export class FakeUploader implements Uploader {
  public uploadedFiles: Array<{
    fileId: string
    fileName: string
    buffer: Buffer
  }> = []

  async upload(file: Buffer, fileName: string): Promise<{ fileId: string }> {
    const fileId = `fake-file-${Math.random()}`
    this.uploadedFiles.push({
      fileId,
      fileName,
      file,
    })
    return { fileId }
  }

  async getPublicUrl(fileId: string): Promise<string> {
    return `https://fake-storage.com/files/${fileId}`
  }

  // Helpers para testes
  getUploadedFile(fileId: string) {
    return this.uploadedFiles.find(file => file.fileId === fileId)
  }

  clear() {
    this.uploadedFiles = []
  }
}
```

## Test Patterns

### Use Case Test
```typescript
// src/domain/application/use-cases/extract-document-text.spec.ts
import { InMemoryDocumentsRepository } from '@/test/repositories/in-memory-documents-repository'
import { FakeUploader } from '@/test/storage/fake-uploader'
import { FakeTextExtractor } from '@/test/extraction/fake-text-extractor'
import { makeDocument } from '@/test/factories/make-document'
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

  it('should extract text from valid PDF document', async () => {
    const result = await sut.execute({
      fileId: 'file-id',
      originalName: 'document.pdf',
      mimeType: 'application/pdf'
    })

    expect(result.isRight()).toBe(true)
    if (result.isRight()) {
      expect(result.value.document.originalName).toBe('document.pdf')
      expect(result.value.document.extractedText).toContain('Fake PDF content')
      expect(documentsRepository.items).toHaveLength(1)
    }
  })

  it('should reject invalid document type', async () => {
    const result = await sut.execute({
      fileId: 'file-id',
      originalName: 'image.jpg',
      mimeType: 'image/jpeg'
    })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toBeInstanceOf(InvalidDocumentTypeError)
  })
})
```

### Entity Test
```typescript
// src/domain/enterprise/entities/document.spec.ts
import { makeDocument } from '@/test/factories/make-document'

describe('Document', () => {
  it('should create document with factory', () => {
    const document = makeDocument({
      originalName: 'test.pdf',
      extractedText: 'Test content'
    })

    expect(document.originalName).toBe('test.pdf')
    expect(document.extractedText).toBe('Test content')
    expect(document.domainEvents).toHaveLength(1)
  })
})
```

## Configurações de Teste

### Jest Configuration
```typescript
// jest.config.ts
export default async (): Promise<Config> => ({
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@test/(.*)$': '<rootDir>/test/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/test/setup-integration.ts'],
})
```

## Dependências
- **Internas**: 
  - @/core/* (para domain events)
  - @/domain/* (entidades e interfaces)
- **Externas**: 
  - @faker-js/faker
  - jest
  - @types/jest

## NUNCA nesta pasta

- **Lógica de negócio real** (apenas testes)
- **Acesso a recursos externos** (banco real, APIs)
- **Estados compartilhados** entre testes
- **Factories sem faker** (dados fixos)
- **Implementações parciais** de interfaces
