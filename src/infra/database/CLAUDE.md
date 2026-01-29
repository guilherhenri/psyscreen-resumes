# Regras - Database Infrastructure

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-29 | Modo: folder-focused

## Visão Geral

Camada de infraestrutura de banco de dados contendo implementações TypeORM, entidades de persistência, mappers e repositórios concretos. Esta camada **implementa as interfaces** definidas na application layer usando TypeORM e PostgreSQL.

## Estrutura Interna

```
src/infra/database/
├── entities/           # Entidades TypeORM (persistência)
├── migrations/        # Migrações do banco de dados
├── mappers/          # Conversores Domain ↔ TypeORM
├── repositories/     # Implementações concretas de repositórios
├── data-source.ts    # Configuração TypeORM
├── database.module.ts # Módulo NestJS para database
└── typeorm.service.ts # Serviço TypeORM
```

## Padrões Específicos

### Organização de Arquivos
- **entities/**: Classes TypeORM com @Entity()
- **repositories/**: Implementações concretas com @Injectable()
- **mappers/**: Classes estáticas para conversão
- **migrations/**: Arquivos de migração versionados

### Naming Conventions
- **TypeORM Entities**: Nome da entidade + .entity.ts (document.entity.ts)
- **Repositories**: TypeOrm + Nome + Repository (TypeOrmDocumentsRepository)
- **Mappers**: TypeOrm + Nome + Mapper (TypeOrmDocumentMapper)
- **Migrations**: Timestamp + nome (1768847768556-create-documents-table.ts)

### Imports/Exports
- **Importar interfaces** de domain/application
- **Importar entidades** de domain/enterprise
- **Importar TypeORM decorators** de 'typeorm'
- **Usar path aliases** @/ para src

## Padrões Fundamentais

### 1. TypeORM Entity Pattern
```typescript
@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ type: 'varchar', length: 500 })
  title: string

  @Column({ type: 'varchar' })
  url: string

  @Column({ name: 'raw_text', type: 'text' })
  rawText: string

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date
}
```

### 2. Repository Implementation Pattern
```typescript
@Injectable()
export class TypeOrmDocumentsRepository implements DocumentsRepository {
  private readonly documentsRepository: Repository<TypeOrmDocument>

  constructor(private readonly typeorm: TypeOrmService) {
    this.documentsRepository = this.typeorm.getRepository(TypeOrmDocument)
  }

  async create(document: Document): Promise<void> {
    const typeOrmDocument = TypeOrmDocumentMapper.toTypeOrm(document)
    await this.documentsRepository.save(typeOrmDocument)
    DomainEvents.dispatchEventsForAggregate(document.id)
  }
}
```

### 3. Mapper Pattern
```typescript
export class TypeOrmDocumentMapper {
  static async toDomain(raw: TypeOrmDocument): Promise<Document> {
    return Document.create(
      {
        originalName: raw.title,
        url: raw.url,
        extractedText: raw.rawText,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id)
    )
  }

  static toTypeOrm(domain: Document): TypeOrmDocument {
    return {
      id: domain.id.toString(),
      title: domain.originalName,
      url: domain.url,
      rawText: domain.extractedText,
      createdAt: domain.createdAt,
    }
  }
}
```

### 4. Migration Pattern
```typescript
import { MigrationInterface, QueryRunner, Table } from 'typeorm'

export class CreateDocumentsTable implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'documents',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '500',
          },
          // ... outras colunas
        ],
      })
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('documents')
  }
}
```

## Regras Estritas

### ✅ SEMPRE nesta camada:
- **Implementar interfaces** da application layer
- **Usar @Injectable()** em repositórios
- **Criar mappers** para conversão Domain ↔ TypeORM
- **Usar UUID** como primary keys
- **Nomear colunas** com snake_case no banco
- **Dispatch domain events** após persistência
- **Criar migrations** reversíveis

### ❌ NUNCA nesta camada:
- **Colocar lógica de negócio** nos repositórios
- **Acessar diretamente** entidades de domínio no banco
- **Criar entidades TypeORM** sem mappers
- **Usar exceptions** para validação de negócio
- **Esquecer de dispatch** domain events
- **Criar colunas** sem nome explícito

## Exemplos Representativos

### TypeORM Entity
```typescript
// src/infra/database/entities/document.entity.ts
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm'

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ type: 'varchar', length: 500 })
  title: string

  @Column({ type: 'varchar' })
  url: string

  @Column({ name: 'raw_text', type: 'text' })
  rawText: string

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date
}
```

### Repository Implementation
```typescript
// src/infra/database/repositories/typeorm-documents-repository.ts
import { Injectable } from '@nestjs/common'
import type { Repository } from 'typeorm'

import { DomainEvents } from '@/core/events/domain-events'
import type { DocumentsRepository } from '@/domain/application/repositories/documents-repository'
import type { Document } from '@/domain/enterprise/entities/document'

import { Document as TypeOrmDocument } from '../entities/document.entity'
import { TypeOrmDocumentMapper } from '../mappers/typeorm-document-mapper'
import { TypeOrmService } from '../typeorm.service'

@Injectable()
export class TypeOrmDocumentsRepository implements DocumentsRepository {
  private readonly documentsRepository: Repository<TypeOrmDocument>

  constructor(private readonly typeorm: TypeOrmService) {
    this.documentsRepository = this.typeorm.getRepository(TypeOrmDocument)
  }

  async create(document: Document): Promise<void> {
    const typeOrmDocument = TypeOrmDocumentMapper.toTypeOrm(document)
    await this.documentsRepository.save(typeOrmDocument)
    DomainEvents.dispatchEventsForAggregate(document.id)
  }

  async findById(id: string): Promise<Document | null> {
    const typeOrmDocument = await this.documentsRepository.findOne({
      where: { id },
    })

    if (!typeOrmDocument) {
      return null
    }

    return TypeOrmDocumentMapper.toDomain(typeOrmDocument)
  }

  async findByUrl(url: string): Promise<Document | null> {
    const typeOrmDocument = await this.documentsRepository.findOne({
      where: { url },
    })

    if (!typeOrmDocument) {
      return null
    }

    return TypeOrmDocumentMapper.toDomain(typeOrmDocument)
  }
}
```

### Mapper Implementation
```typescript
// src/infra/database/mappers/typeorm-document-mapper.ts
import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { Document } from '@/domain/enterprise/entities/document'

import type { Document as TypeOrmDocument } from '../entities/document.entity'

export class TypeOrmDocumentMapper {
  static async toDomain(raw: TypeOrmDocument): Promise<Document> {
    return Document.create(
      {
        originalName: raw.title,
        url: raw.url,
        extractedText: raw.rawText,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id)
    )
  }

  static toTypeOrm(domain: Document): TypeOrmDocument {
    return {
      id: domain.id.toString(),
      title: domain.originalName,
      url: domain.url,
      rawText: domain.extractedText,
      createdAt: domain.createdAt,
    }
  }
}
```

### Migration Example
```typescript
// src/infra/database/migrations/1768847768556-create-documents-table.ts
import { MigrationInterface, QueryRunner, Table } from 'typeorm'

export class CreateDocumentsTable1768847768556 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'documents',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '500',
          },
          {
            name: 'url',
            type: 'varchar',
          },
          {
            name: 'raw_text',
            type: 'text',
          },
          {
            name: 'created_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
        ],
      })
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('documents')
  }
}
```

## Configuração TypeORM

### Data Source
```typescript
// src/infra/database/data-source.ts
import { DataSource } from 'typeorm'

import { Document } from './entities/document.entity'

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST,
  port: parseInt(process.env.DATABASE_PORT || '5432'),
  username: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  entities: [Document],
  migrations: ['src/infra/database/migrations/*.ts'],
  synchronize: false,
})
```

## Testes

### Repository Tests
```typescript
// Usar repositórios em memória para testes
import { InMemoryDocumentsRepository } from '@/test/repositories/in-memory-documents-repository'

describe('TypeOrmDocumentsRepository', () => {
  let repository: TypeOrmDocumentsRepository
  let typeorm: TypeOrmService

  beforeEach(() => {
    typeorm = new TypeOrmService()
    repository = new TypeOrmDocumentsRepository(typeorm)
  })

  it('should create and retrieve document', async () => {
    const document = makeDocument()
    await repository.create(document)
    
    const found = await repository.findById(document.id.toString())
    expect(found).toBeTruthy()
    expect(found?.originalName).toBe(document.originalName)
  })
})
```

## Dependências
- **Internas**: 
  - @/core/events/* (DomainEvents)
  - @/domain/application/* (Interfaces)
  - @/domain/enterprise/* (Entities)
- **Externas**: 
  - typeorm
  - @nestjs/common
  - pg (PostgreSQL driver)

## NUNCA nesta pasta

- **Lógica de negócio** nos repositórios
- **Validações de domínio** (isso vai para entities)
- **Controllers ou handlers** (isso vai para outros módulos infra)
- **Entidades TypeORM sem mappers**
- **Acesso direto ao banco** sem TypeORM
- **Migrations irreversíveis**
