# Regras - Domain Events

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: full-scan

## Visão Geral

Camada de domain events contendo eventos de domínio específicos do negócio. Esta camada representa **eventos significativos** que ocorrem nas entidades e precisam ser comunicados a outras partes do sistema.

## Estrutura dos Events

Todo domain event deve seguir esta estrutura baseada em `DocumentTextExtractedEvent`:

### 1. Imports

```typescript
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { DomainEvent } from '@/core/events/domain-event'

import type { Entity } from '../entities/some-entity' // se aplicável
```

### 2. Classe com implements DomainEvent

```typescript
export class EventName implements DomainEvent {
  public occurredAt: Date
  public field1: string
  public field2: number

  constructor(props: { field1: string; field2: number }) {
    this.field1 = props.field1
    this.field2 = props.field2
    this.occurredAt = new Date()
  }

  getAggregateId(): UniqueEntityID {
    return new UniqueEntityID(this.field1) // ou entity.id
  }
}
```

### 3. Padrões Específicos

#### Eventos baseados em entidades (padrão principal):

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

#### Eventos com metadados (sem entidade direta):

```typescript
export class DocumentUploadedEvent implements DomainEvent {
  public occurredAt: Date
  public fileId: string
  public storagePath: string
  public originalName: string
  public mimeType: string
  public size: number
  public userId: string

  constructor(props: {
    fileId: string
    storagePath: string
    originalName: string
    mimeType: string
    size: number
    userId: string
  }) {
    this.fileId = props.fileId
    this.storagePath = props.storagePath
    this.originalName = props.originalName
    this.mimeType = props.mimeType
    this.size = props.size
    this.userId = props.userId
    this.occurredAt = new Date()
  }

  getAggregateId(): UniqueEntityID {
    return new UniqueEntityID(this.fileId)
  }
}
```

## Padrões de Testes

Baseado em `event-classes.spec.ts`:

### 1. Estrutura do arquivo de testes

```typescript
import { makeEntity } from '@test/factories/make-entity'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { DomainEvent } from '@/core/events/domain-event'

import { EventName } from './event-name'
```

### 2. Array de eventos para teste

```typescript
const eventClasses: Array<{ name: string; instance: () => DomainEvent }> = [
  {
    name: EventName.name,
    instance: () => new EventName(makeEntity()),
  },
]
```

### 3. Teste padrão

```typescript
describe('Domain Events', () => {
  eventClasses.forEach(({ name, instance }) => {
    it(`should implement getAggregateId correctly for ${name}`, () => {
      const event = instance()
      expect(event.getAggregateId()).toBeInstanceOf(UniqueEntityID)
    })
  })
})
```

### 4. Adicionando novos eventos ao teste

```typescript
const eventClasses: Array<{ name: string; instance: () => DomainEvent }> = [
  {
    name: DocumentTextExtractedEvent.name,
    instance: () => new DocumentTextExtractedEvent(makeDocument()),
  },
  {
    name: DocumentUploadedEvent.name,
    instance: () =>
      new DocumentUploadedEvent({
        fileId: 'file-123',
        storagePath: 'uploads/user-123/document.pdf',
        originalName: 'document.pdf',
        mimeType: 'application/pdf',
        size: 1024000,
        userId: 'user-123',
      }),
  },
]
```

## Convenções de Nomenclatura

### Event Names:

- Nome: `PascalCase` + "Event"
- Descreve o que aconteceu no passado (passado simples)
- Ex: `DocumentTextExtractedEvent`, `DocumentUploadedEvent`, `UserCreatedEvent`

### Campos:

- `occurredAt`: sempre presente (automático no constructor)
- Outros campos: descrever dados relevantes do evento
- Entidades: usar referência direta à entidade
- IDs: usar `string` para IDs externos, `UniqueEntityID` para internos

### getAggregateId():

- Para eventos baseados em entidades: `return this.entity.id`
- Para eventos com metadados: `return new UniqueEntityID(this.primaryId)`

## Quando Criar Events

### Use cases para Domain Events:

- Mudanças de estado importantes no domínio
- Ações que precisam ser comunicadas a outros bounded contexts
- Eventos de negócio significativos

### Exemplos:

- ✅ `DocumentUploadedEvent` - arquivo foi carregado com sucesso
- ✅ `DocumentTextExtractedEvent` - texto foi extraído com sucesso
- ✅ `UserCreatedEvent` - novo usuário foi criado
- ❌ `ValidationFailedEvent` - erros de validação (use exceptions)
- ❌ `CacheUpdatedEvent` - detalhes técnicos (use outros patterns)

## Integração com Aggregate Root

Events são automaticamente adicionados ao aggregate quando criados:

```typescript
// Dentro de uma entidade/aggregate
static create(props: Props, id?: UniqueEntityID) {
  const entity = new Entity(props, id)

  const isNewEntity = !id
  if (isNewEntity) {
    entity.addDomainEvent(new EntityCreatedEvent(entity))
  }

  return entity
}
```

## Publicação de Events

Events são publicados através do `DomainEvents`:

```typescript
// Após salvar no repositório
await this.repository.create(entity)
DomainEvents.dispatchEventsForAggregate(entity.id)
```

## Exemplo Completo

Baseado nos arquivos existentes:

```typescript
// document-text-extracted.ts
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

// event-classes.spec.ts
const eventClasses: Array<{ name: string; instance: () => DomainEvent }> = [
  {
    name: DocumentTextExtractedEvent.name,
    instance: () => new DocumentTextExtractedEvent(makeDocument()),
  },
]

describe('Domain Events', () => {
  eventClasses.forEach(({ name, instance }) => {
    it(`should implement getAggregateId correctly for ${name}`, () => {
      const event = instance()
      expect(event.getAggregateId()).toBeInstanceOf(UniqueEntityID)
    })
  })
})
```
