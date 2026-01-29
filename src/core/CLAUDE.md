# Regras - Core Layer

> Herda de: ../CLAUDE.md  
> Última atualização: 2026-01-29 | Modo: folder-focused

## Visão Geral

Camada de domínio puro (Domain Core) contendo os building blocks fundamentais para Domain-Driven Design. Esta camada é **totalmente independente de infraestrutura** e contém as abstrações mais puras do sistema.

## Estrutura Interna

```
src/core/
├── entities/           # Entidades base (Entity, AggregateRoot, UniqueEntityID)
├── errors/            # Interfaces de erro de domínio
├── events/            # Sistema de domain events
├── ports/             # Interfaces/portas para infraestrutura
├── either.ts          # Either pattern para error handling
└── optional.ts        # Tipo Optional para valores nulos
```

## Padrões Específicos

### Organização de Arquivos
- **entities/**: Classes base para DDD (Entity, AggregateRoot)
- **errors/**: Interfaces de erro, nunca implementações concretas
- **events/**: Sistema de eventos de domínio puro
- **ports/**: Interfaces que definem contratos com infraestrutura

### Naming Conventions
- **Classes base**: PascalCase com propósito claro (Entity, AggregateRoot)
- **Interfaces**: PascalCase com sufixo descritivo (DomainEvent, UseCaseError)
- **Arquivos**: kebab-case.ts (unique-entity-id.ts, domain-event.ts)

### Imports/Exports
- **Nunca importar** de infraestrutura ou application layers
- **Apenas importar** de outros arquivos dentro de core/
- **Exportar interfaces** para uso em domain/application

## Padrões Fundamentais

### 1. Entity Pattern
```typescript
export abstract class Entity<Props> {
  private _id: UniqueEntityID
  protected props: Props

  get id() {
    return this._id
  }

  protected constructor(props: Props, id?: UniqueEntityID) {
    this.props = props
    this._id = id ?? new UniqueEntityID()
  }

  public equals(entity: Entity<unknown>) {
    if (entity === this) return true
    if (entity.id.equals(this._id)) return true
    return false
  }
}
```

### 2. AggregateRoot Pattern
```typescript
export abstract class AggregateRoot<Props> extends Entity<Props> {
  private _domainEvents: Array<DomainEvent> = []

  protected addDomainEvent(domainEvent: DomainEvent) {
    this._domainEvents.push(domainEvent)
    DomainEvents.markAggregateForDispatch(this)
  }

  public clearEvents() {
    this._domainEvents = []
  }
}
```

### 3. Either Pattern
```typescript
export class Left<L, R> {
  readonly value: L

  constructor(value: L) {
    this.value = value
  }

  isRight(): this is Right<L, R> {
    return false
  }

  isLeft(): this is Left<L, R> {
    return true
  }
}

export type Either<L, R> = Left<L, R> | Right<L, R>
```

### 4. Domain Event Pattern
```typescript
export interface DomainEvent {
  occurredAt: Date
  getAggregateId(): UniqueEntityID
}

// Exemplo de implementação:
export class DocumentTextExtractedEvent implements DomainEvent {
  public readonly occurredAt = new Date()

  constructor(private document: Document) {}

  getAggregateId(): UniqueEntityID {
    return this.document.id
  }
}
```

## Regras Estritas

### ✅ SEMPRE nesta camada:
- **Manter independência total** de infraestrutura
- **Usar readonly** em props para imutabilidade
- **Implementar equals()** para comparação por ID
- **Usar Either pattern** para representar sucesso/erro
- **Criar interfaces** para erros de domínio
- **Publicar eventos** apenas em AggregateRoot

### ❌ NUNCA nesta camada:
- **Importar dependências externas** (TypeORM, Express, etc)
- **Implementar repositórios concretos**
- **Usar exceptions** para fluxo de controle
- **Acessar banco de dados** ou APIs externas
- **Depender de framework** específico
- **Criar entidades sem ID único**

## Exemplos Representativos

### Entidade Base
```typescript
// src/core/entities/entity.ts
import { UniqueEntityID } from './unique-entity-id'

export abstract class Entity<Props> {
  private _id: UniqueEntityID
  protected props: Props

  get id() {
    return this._id
  }

  protected constructor(props: Props, id?: UniqueEntityID) {
    this.props = props
    this._id = id ?? new UniqueEntityID()
  }

  public equals(entity: Entity<unknown>) {
    if (entity === this) {
      return true
    }

    if (entity.id.equals(this._id)) {
      return true
    }

    return false
  }
}
```

### Either Pattern
```typescript
// src/core/either.ts
export class Left<L, R> {
  readonly value: L

  constructor(value: L) {
    this.value = value
  }

  isRight(): this is Right<L, R> {
    return false
  }

  isLeft(): this is Left<L, R> {
    return true
  }
}

export class Right<L, R> {
  readonly value: R

  constructor(value: R) {
    this.value = value
  }

  isRight(): this is Right<L, R> {
    return true
  }

  isLeft(): this is Left<L, R> {
    return false
  }
}

export type Either<L, R> = Left<L, R> | Right<L, R>

export const left = <L, R>(value: L): Either<L, R> => {
  return new Left(value)
}

export const right = <L, R>(value: R): Either<L, R> => {
  return new Right(value)
}
```

### Domain Event
```typescript
// src/core/events/domain-event.ts
import { UniqueEntityID } from '../entities/unique-entity-id'

export interface DomainEvent {
  occurredAt: Date
  getAggregateId(): UniqueEntityID
}
```

## Testes

- **Unit tests** para cada classe base
- **Testar imutabilidade** das props
- **Verificar equals()** com diferentes IDs
- **Testar Either pattern** fluxos Left/Right

## Dependências
- **Internas**: Nenhuma (camada mais baixa)
- **Externas**: Nenhuma (puro TypeScript)

## NUNCA nesta pasta

- **Implementações concretas** de repositórios
- **Classes de erro com stack traces**
- **Dependências de framework**
- **Lógica de negócio específica** (essa vai para domain/enterprise)
- **Validação de inputs** (essa vai para application layer)
