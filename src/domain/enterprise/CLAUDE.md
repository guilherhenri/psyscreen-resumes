# Regras - Enterprise Domain

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-29 | Modo: folder-focused

## Visão Geral

Camada de Enterprise Domain contendo as entidades de negócio principais e seus eventos de domínio. Esta camada representa o **coração do negócio** com entidades que possuem identidade própria, comportamentos e regras de negócio específicas.

## Estrutura Interna

```
src/domain/enterprise/
├── entities/          # Entidades de negócio principais
└── events/           # Eventos de domínio específicos
```

## Padrões Específicos

### Organização de Arquivos
- **entities/**: Entidades de negócio com AggregateRoot
- **events/**: Eventos de domínio concretos

### Naming Conventions
- **Entidades**: Nome singular da entidade (Document)
- **Eventos**: NomeEntidade + Ação + Event (DocumentTextExtractedEvent)
- **Props**: NomeEntidade + Props (DocumentProps)
- **Arquivos**: kebab-case.ts (document.ts, document-text-extracted.ts)

### Imports/Exports
- **Importar AggregateRoot** de @/core/entities
- **Importar DomainEvent** de @/core/events
- **Exportar entidades** para application layer usar
- **Usar type imports** para interfaces

## Padrões Fundamentais

### 1. Entity Pattern com AggregateRoot
```typescript
export interface DocumentProps {
  originalName: string
  url: string
  extractedText: string
  createdAt: Date
}

export class Document extends AggregateRoot<DocumentProps> {
  get originalName() {
    return this.props.originalName
  }

  get url() {
    return this.props.url
  }

  get extractedText() {
    return this.props.extractedText
  }

  get createdAt() {
    return this.props.createdAt
  }

  static create(
    props: Optional<DocumentProps, 'createdAt'>,
    id?: UniqueEntityID
  ) {
    const document = new Document(
      {
        ...props,
        createdAt: props.createdAt ?? new Date(),
      },
      id
    )

    const isNewDocument = !id

    if (isNewDocument) {
      document.addDomainEvent(new DocumentTextExtractedEvent(document))
    }

    return document
  }
}
```

### 2. Domain Event Pattern
```typescript
export class DocumentTextExtractedEvent implements DomainEvent {
  public occurredAt: Date
  public document: Document

  constructor(document: Document) {
    this.document = document
    this.occurredAt = new Date()
  }

  getAggregateId(): UniqueEntityID {
    return this.document.id
  }
}
```

### 3. Optional Props Pattern
```typescript
// Usar Optional para props opcionais na criação
static create(
  props: Optional<DocumentProps, 'createdAt'>, // createdAt é opcional
  id?: UniqueEntityID
) {
  const document = new Document(
    {
      ...props,
      createdAt: props.createdAt ?? new Date(), // Default se não fornecido
    },
    id
  )
}
```

## Regras Estritas

### ✅ SEMPRE nesta camada:
- **Estender AggregateRoot** para entidades com identidade
- **Usar props readonly** para imutabilidade
- **Criar getters** para acesso aos props
- **Implementar static create()** com Optional props
- **Publicar eventos** em create() quando apropriado
- **Manter lógica de negócio** dentro das entidades
- **Usar type imports** para interfaces

### ❌ NUNCA nesta camada:
- **Criar setters** públicos (quebra imutabilidade)
- **Acessar infraestrutura** diretamente
- **Implementar repositórios**
- **Usar exceptions** para validação
- **Colocar lógica de orquestração** (isso vai para use cases)
- **Depender de frameworks** externos

## Exemplos Representativos

### Entidade Completa
```typescript
// src/domain/enterprise/entities/document.ts
import { AggregateRoot } from '@/core/entities/aggregate-root'
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { Optional } from '@/core/optional'

import { DocumentTextExtractedEvent } from '../events/document-text-extracted'

export interface DocumentProps {
  originalName: string
  url: string
  extractedText: string
  createdAt: Date
}

export class Document extends AggregateRoot<DocumentProps> {
  get originalName() {
    return this.props.originalName
  }

  get url() {
    return this.props.url
  }

  get extractedText() {
    return this.props.extractedText
  }

  get createdAt() {
    return this.props.createdAt
  }

  // Métodos de negócio podem ser adicionados aqui
  updateExtractedText(newText: string) {
    this.props.extractedText = newText
    // Publicar evento se necessário
    this.addDomainEvent(new DocumentTextUpdatedEvent(this))
  }

  static create(
    props: Optional<DocumentProps, 'createdAt'>,
    id?: UniqueEntityID
  ) {
    const document = new Document(
      {
        ...props,
        createdAt: props.createdAt ?? new Date(),
      },
      id
    )

    const isNewDocument = !id

    if (isNewDocument) {
      document.addDomainEvent(new DocumentTextExtractedEvent(document))
    }

    return document
  }
}
```

### Evento de Domínio
```typescript
// src/domain/enterprise/events/document-text-extracted.ts
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { DomainEvent } from '@/core/events/domain-event'

import type { Document } from '../entities/document'

export class DocumentTextExtractedEvent implements DomainEvent {
  public occurredAt: Date
  public document: Document

  constructor(document: Document) {
    this.document = document
    this.occurredAt = new Date()
  }

  getAggregateId(): UniqueEntityID {
    return this.document.id
  }
}
```

### Evento com Dados Adicionais
```typescript
// src/domain/enterprise/events/document-text-updated.ts
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { DomainEvent } from '@/core/events/domain-event'

import type { Document } from '../entities/document'

export class DocumentTextUpdatedEvent implements DomainEvent {
  public occurredAt: Date
  public document: Document
  public previousText: string
  public newText: string

  constructor(document: Document, previousText: string, newText: string) {
    this.document = document
    this.previousText = previousText
    this.newText = newText
    this.occurredAt = new Date()
  }

  getAggregateId(): UniqueEntityID {
    return this.document.id
  }
}
```

## Testes

### Entity Tests
```typescript
// src/domain/enterprise/entities/document.spec.ts
import { Document } from './document'

describe('Document', () => {
  it('should create document with default values', () => {
    const document = Document.create({
      originalName: 'test.pdf',
      url: 'https://example.com/file.pdf',
      extractedText: 'Sample text',
    })

    expect(document.originalName).toBe('test.pdf')
    expect(document.url).toBe('https://example.com/file.pdf')
    expect(document.extractedText).toBe('Sample text')
    expect(document.createdAt).toBeInstanceOf(Date)
    expect(document.domainEvents).toHaveLength(1)
  })

  it('should create document with provided id', () => {
    const document = Document.create({
      originalName: 'test.pdf',
      url: 'https://example.com/file.pdf',
      extractedText: 'Sample text',
    }, new UniqueEntityID('custom-id'))

    expect(document.id.toString()).toBe('custom-id')
    expect(document.domainEvents).toHaveLength(0) // Não é novo
  })

  it('should update extracted text', () => {
    const document = Document.create({
      originalName: 'test.pdf',
      url: 'https://example.com/file.pdf',
      extractedText: 'Original text',
    })

    document.updateExtractedText('Updated text')

    expect(document.extractedText).toBe('Updated text')
    expect(document.domainEvents).toHaveLength(2) // Creation + Update
  })
})
```

### Event Tests
```typescript
// src/domain/enterprise/events/document-text-extracted.spec.ts
import { DocumentTextExtractedEvent } from './document-text-extracted'
import { makeDocument } from '@/test/factories/make-document'

describe('DocumentTextExtractedEvent', () => {
  it('should create event with current timestamp', () => {
    const document = makeDocument()
    const event = new DocumentTextExtractedEvent(document)

    expect(event.document).toBe(document)
    expect(event.occurredAt).toBeInstanceOf(Date)
    expect(event.getAggregateId()).toBe(document.id)
  })
})
```

## Boas Práticas

### 1. Validações na Entidade
```typescript
export class Document extends AggregateRoot<DocumentProps> {
  get originalName() {
    return this.props.originalName
  }

  // Validações de negócio
  static validate(props: DocumentProps) {
    if (!props.originalName.trim()) {
      throw new Error('Document name cannot be empty')
    }
    
    if (!props.url.trim()) {
      throw new Error('Document URL cannot be empty')
    }
  }

  static create(props: Optional<DocumentProps, 'createdAt'>, id?: UniqueEntityID) {
    const fullProps = {
      ...props,
      createdAt: props.createdAt ?? new Date(),
    }
    
    this.validate(fullProps)
    
    // ... resto da criação
  }
}
```

### 2. Métodos de Negócio
```typescript
export class Document extends AggregateRoot<DocumentProps> {
  // ... getters existentes

  public canBeProcessed(): boolean {
    return this.extractedText.length > 0
  }

  public getWordCount(): number {
    return this.extractedText.split(/\s+/).length
  }

  public updateExtractedText(newText: string) {
    const previousText = this.extractedText
    this.props.extractedText = newText
    this.addDomainEvent(new DocumentTextUpdatedEvent(this, previousText, newText))
  }
}
```

## Dependências
- **Internas**: 
  - @/core/entities/* (AggregateRoot, UniqueEntityID)
  - @/core/events/* (DomainEvent)
  - @/core/optional (Optional type)
- **Externas**: Nenhuma

## NUNCA nesta pasta

- **Implementações de repositórios**
- **Casos de uso ou orquestração**
- **Lógica de infraestrutura**
- **Validações de input** (isso vai para application)
- **Controllers ou handlers**
- **Dependências externas** (TypeORM, Express, etc)
