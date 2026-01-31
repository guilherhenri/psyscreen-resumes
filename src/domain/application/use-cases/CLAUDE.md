# Padrões de Use Cases e Testes

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: full-scan

## Visão Geral

Camada de use cases contendo implementações concretas de casos de uso com testes unitários. Esta camada **orquestra o fluxo de negócio** usando Either pattern e injeção de dependência.

## Estrutura dos Use Cases

Todo use case deve seguir esta estrutura:

### 1. Imports (ordem específica)

```typescript
import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'
import { Document } from '@/domain/enterprise/entities/document' // se aplicável

import { Dependency1 } from '../dependency1'
import { Dependency2 } from '../dependency2'
import { ErrorType } from './errors/specific-error'
```

### 2. Interface de Request

```typescript
interface UseCaseRequest {
  field1: string
  field2: number
  field3?: string // campos opcionais com ?
}
```

### 3. Type de Response

```typescript
type UseCaseResponse = Either<
  ErrorType,
  {
    document: Document
  }
>
```

### 4. Classe com @Injectable()

```typescript
@Injectable()
export class UseCaseName {
  constructor(
    private readonly dependency1: Dependency1,
    private readonly dependency2: Dependency2
  ) {}

  async execute({
    field1,
    field2,
    field3,
  }: UseCaseRequest): Promise<UseCaseResponse> {
    // Validações
    if (invalidCondition) {
      return left(new ErrorType(field1))
    }

    // Lógica principal
    const result = await this.dependency1.method(params)

    // Retorno
    return right({ document: result })
  }
}
```

## Padrões de Testes

### 1. Imports (ordem específica)

```typescript
import { FakeDependency } from '@test/path/to/fake-dependency'
import { InMemoryRepository } from '@test/path/to/in-memory-repo'

import { DomainEvents } from '@/core/events/domain-events'

import { UseCase } from './use-case'
import { ErrorType } from './errors/specific-error'
```

### 2. Variáveis globais

```typescript
let fakeDependency: FakeDependency
let inMemoryRepository: InMemoryRepository
let sut: UseCase
```

### 3. Estrutura do describe

```typescript
describe('Use Case Name', () => {
  beforeAll(() => {
    DomainEvents.shouldRun = false
  })

  beforeEach(() => {
    fakeDependency = new FakeDependency()
    inMemoryRepository = new InMemoryRepository()

    sut = new UseCase(inMemoryRepository, fakeDependency)
  })

  // Testes...
})
```

### 4. Padrões de Testes

#### Teste de sucesso:

```typescript
it('should be able to do something', async () => {
  const response = await sut.execute({
    field1: 'value1',
    field2: 123,
    field3: 'optional',
  })

  expect(response.isRight()).toBeTruthy()

  if (response.isRight()) {
    const { document } = response.value

    expect(document.field1).toEqual('value1')
    expect(inMemoryRepository.items).toHaveLength(1)
    expect(inMemoryRepository.items[0]).toMatchObject({
      props: {
        field1: 'value1',
        // outros campos
      },
    })
  }
})
```

#### Teste de erro:

```typescript
it('should not be able to do something with invalid data', async () => {
  const response = await sut.execute({
    field1: 'invalid',
    field2: 123,
  })

  expect(response.isLeft()).toBeTruthy()
  expect(response.value).toBeInstanceOf(ErrorType)

  expect(inMemoryRepository.items).toHaveLength(0)
})
```

## Convenções de Nomenclatura

### Use Cases:

- Nome: `PascalCase` descrevendo a ação
- Ex: `GeneratePresignedUrl`, `ConfirmUpload`, `ProcessDocument`

### Interfaces:

- Request: `UseCaseNameRequest`
- Response: `UseCaseNameResponse`

### Errors:

- Nome: `PascalCase` + "Error"
- Ex: `InvalidDocumentTypeError`, `UploadNotFoundError`

### Testes:

- Describe: `'Use Case Name'` ou `'Action Use-case'`
- Its: `'should be able to...'` para sucesso
- Its: `'should not be able to...'` para erro

## Validações Comuns

### Tipos de arquivo aceitos:

```typescript
if (
  !/^(application\/pdf)$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(
    fileType
  )
) {
  return left(new InvalidDocumentTypeError(fileType))
}
```

### Tratamento de erros:

```typescript
try {
  await dependency.method(params)
  return right(null)
} catch (error) {
  if (error instanceof Error && error.message === 'Specific error') {
    return left(new SpecificError(params.field))
  }
  throw error
}
```

## Padrões de Fake Dependencies

### Estrutura básica:

```typescript
export class FakeDependency implements Dependency {
  public items: Array<ItemType> = []

  async method(params: MethodParams): Promise<MethodResult> {
    const item = createFakeItem(params)
    this.items.push(item)
    return item
  }
}
```

### Métodos de suporte para testes:

- Manter arrays públicos para verificação
- Retornar valores consistentes
- Simular erros quando necessário
