# @psyscreen/documents

> Gerado automaticamente - Última atualização: 2026-01-26

## 📋 Visão Geral

Microsserviço de documentos orientado a eventos construído com NestJS, Kafka e PostgreSQL. Responsável por processar documentos (PDF, Word), extrair texto e armazenar para análise psicológica.

**Tipo:** Microsserviço/API  
**Stack Principal:** NestJS, TypeScript, Kafka, PostgreSQL, TypeORM  
**Linguagem:** TypeScript 5.9.3

## 🏗️ Estrutura do Projeto

```
src/
├── core/                   # Camada de domínio puro (DDD)
│   ├── entities/           # Entidades base (Entity, AggregateRoot)
│   ├── errors/             # Erros de domínio
│   ├── events/             # Sistema de eventos de domínio
│   ├── ports/              # Interfaces/portas
│   ├── either.ts           # Either pattern para error handling
│   └── optional.ts         # Tipo Optional
├── domain/                 # Domínio da aplicação
│   ├── application/        # Casos de uso e repositórios
│   │   ├── extraction/     # Extração de texto
│   │   ├── repositories/   # Interfaces de repositórios
│   │   ├── storage/        # Upload de arquivos
│   │   └── use-cases/      # Casos de uso
│   └── enterprise/         # Entidades de negócio
│       ├── entities/       # Entidades principais (Document)
│       └── events/         # Eventos de domínio
└── infra/                  # Camada de infraestrutura
    ├── database/           # Configuração TypeORM
    │   ├── entities/       # Entidades TypeORM
    │   ├── migrations/     # Migrações
    │   ├── mappers/        # Mappers domínio ↔ infra
    │   └── repositories/   # Implementações TypeORM
    ├── env/                # Configuração de ambiente
    ├── extraction/         # Implementação extração texto
    └── handlers/           # Handlers Kafka/NestJS

test/                       # Testes e factories
├── extraction/             # Doubles para testes
├── factories/              # Factory pattern
├── repositories/           # Repositórios de teste
└── storage/                # Storage de teste
```

## 🎯 Padrões e Convenções

### Nomenclatura

- **Arquivos:** kebab-case (ex: `upload-and-extract-text.ts`)
- **Classes/Interfaces:** PascalCase (ex: `ProcessDocuments`, `DocumentProps`)
- **Funções/Métodos:** camelCase (ex: `execute`, `create`)
- **Variáveis:** camelCase
- **Constantes:** UPPER_SNAKE_CASE (ex: `DATABASE_HOST`)
- **Entidades:** Nome singular (ex: `Document`, não `Documents`)

### Organização de Código

- **Arquitetura:** Domain-Driven Design (DDD) com Clean Architecture
- **Separação clara:** Domain (regras) ↔ Application (casos de uso) ↔ Infrastructure (detalhes)
- **Ports & Adapters:** Interfaces em domain, implementações em infra
- **Event-Driven:** Domain events para comunicação assíncrona
- **Pattern imports:** `@/*` para src, `@test/*` para test

### Estilo de Código

- **Aspas:** Duplas
- **Ponto e vírgula:** Sim
- **Indentação:** 2 espaços
- **TypeScript:** Strict mode habilitado
- **Error handling:** Either pattern (Left/Right)
- **Imutabilidade:** Props readonly, getters em entidades

## 🛠️ Tecnologias

### Core

- **NestJS 11.0.1** - Framework Node.js
- **TypeScript 5.9.3** - Linguagem principal
- **Node.js** - Runtime

### Principais Dependências

- **@nestjs/microservices 11.1.9** - Comunicação Kafka
- **@nestjs/typeorm 11.0.0** - ORM PostgreSQL
- **kafkajs 2.2.4** - Cliente Kafka
- **typeorm 0.3.28** - ORM
- **pg 8.16.3** - Driver PostgreSQL
- **office-text-extractor 4.0.0** - Extração texto Office
- **zod 4.1.13** - Validação
- **class-validator 0.14.3** - Validação DTOs

### Ferramentas de Desenvolvimento

- **pnpm 10.22.0** - Package manager
- **Jest 30.2.0** - Test runner
- **ESLint 9.39.2** - Linting (config @psyscreen)
- **Prettier 3.7.4** - Formatação (config @psyscreen)
- **SWC** - Compilação TypeScript
- **Testcontainers** - Testes integração

## 📝 Regras de Desenvolvimento

### Gerais

- **DDD rigoroso:** Lógica de negócio apenas em domain
- **Injeção de dependência:** Construtor com readonly
- **Interfaces sempre:** Repositórios e serviços usam interfaces
- **Eventos de domínio:** Para mudanças de estado importantes
- **Either pattern:** Sempre retornar Either para casos de uso
- **Factory pattern:** Para criação de entidades em testes

### Específicas do Framework

- **NestJS modules:** Organização por feature (database, extraction)
- **Decorators:** @Injectable() em serviços, @Controller() em handlers
- **MessagePattern:** Para comunicação Kafka
- **TypeORM entities:** Separadas das domain entities
- **Mappers:** Conversão entre domain e infra entities

### Qualidade de Código

- **TypeScript strict:** Tipagem obrigatória
- **Testes unitários:** .spec.ts mesmo arquivo
- **Testes integração:** Config separada (jest.integration.config.ts)
- **Coverage:** Scripts de cobertura disponíveis
- **Error handling:** Classes de erro específicas por domínio

## 🚀 Scripts Disponíveis

```bash
# Desenvolvimento
npm run start:dev          # Inicia com watch e dotenv
npm run start:debug        # Inicia com debug
npm run check              # Type checking sem emitir
npm run lint               # ESLint com auto-fix
npm run format             # Prettier formatação

# Build
npm run build              # Build para produção
npm run start:prod         # Executa build produção

# Database (TypeORM)
npm run migration:generate # Gera nova migração
npm run migration:run:dev  # Executa migrações dev
npm run migration:run:prod # Executa migrações prod
npm run migration:revert   # Reverte última migração
npm run migration:show     # Mostra status migrações

# Testes
npm run test               # Unit tests
npm run test:watch         # Watch mode
npm run test:cov           # Com coverage
npm run test:integration   # Integração com containers

# Docker
docker-compose up          # Sobe PostgreSQL + Kafka
docker-compose -f docker-compose.test.yml up # Ambiente testes
```

## 💡 Notas Importantes

- **Microserviço puro:** Sem endpoints HTTP, comunicação apenas via Kafka
- **Extração de texto:** Suporte para PDF e documentos Office
- **Event-driven:** Publica eventos após processamento
- **Config centralizada:** Usa @psyscreen/config para ESLint/Prettier/TSConfig
- **Path aliases:** `@/*` mapeia para src/, `@test/*` para test/
- **Database:** PostgreSQL com UUID primary keys
- **Kafka:** Confluent Platform com Zookeeper
- **Testes:** Unitários + Integração com Testcontainers

## 🔄 Atualizações

Este documento deve ser atualizado quando:

- Novos casos de uso forem adicionados
- Novos tipos de documentos forem suportados
- Arquitetura DDD for modificada
- Novas tecnologias forem integradas
- Padrões de comunicação Kafka mudarem
