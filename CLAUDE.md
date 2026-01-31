# Regras do Projeto - @psyscreen/documents

> Última atualização: 2026-01-31 | Modo: feature-driven (Documents Processing v1.0)

## 1. Stack e Tecnologias

- **Framework**: NestJS 11.0.1
- **Linguagem**: TypeScript 5.9.3
- **Database**: PostgreSQL com TypeORM 0.3.28
- **Testes**: Jest 30.2.0 com Testcontainers
- **Message Broker**: Kafka com kafkajs 2.2.4
- **Package Manager**: pnpm 10.22.0
- **Validação**: Zod 4.1.13 + class-validator 0.14.3
- **Extração Texto**: office-text-extractor 4.0.0
- **Storage**: Supabase com presigned URLs
- **Logging**: Structured JSON + OpenTelemetry
- **CI/CD**: GitHub Actions com Docker multi-stage

## 2. Arquitetura do Projeto

- **Estrutura de pastas**: Domain-Driven Design (DDD) com Clean Architecture
- **Padrão arquitetural**: Ports & Adapters
- **Camadas identificadas**:
  - `src/core/` - Domínio puro (entidades, eventos, either pattern)
  - `src/domain/` - Domínio da aplicação (casos de uso, repositórios)
  - `src/infra/` - Infraestrutura (database, kafka, extração, logging, retry)
  - `test/` - Testes com factories e helpers

## 3. Princípios de Código (Top Priority - AI lê primeiro)

- **DDD rigoroso**: Lógica de negócio apenas em domain, nunca em infra
- **Either pattern**: Sempre usar Left/Right para error handling em casos de uso
- **Event-driven**: Usar domain events para mudanças de estado importantes
- **Injeção de dependência**: Construtor com readonly properties
- **Interfaces sempre**: Repositórios e serviços usam interfaces em domain
- **Imutabilidade**: Props readonly, getters em entidades, sem setters públicos
- **Production-ready**: Logging estruturado, retry policies, circuit breakers
- **Observabilidade**: Metrics, tracing e health checks implementados

**NUNCA**:

- Colocar lógica de negócio em controllers ou repositories
- Usar exceptions para fluxo normal, preferir Either pattern
- Acessar infraestrutura diretamente do domain
- Criar entidades sem factories em testes
- Ignorar health checks e observabilidade em produção

**SEMPRE**:

- Usar path aliases `@/*` para src e `@test/*` para test
- Colocar testes unitários no mesmo arquivo com .spec.ts
- Usar aggregates para entidades com identidade própria
- Publicar domain events após mudanças de estado
- Implementar retry policies para operações externas
- Usar structured logging com tracing context
- Validar health checks em todos os componentes críticos

## 4. Convenções de Nomenclatura

- **Variáveis/Funções**: camelCase
- **Componentes/Classes**: PascalCase
- **Arquivos**: kebab-case.ts
- **Constantes**: SCREAMING_SNAKE_CASE
- **Entidades**: Singular (Document, não Documents)
- **Casos de uso**: Verbo + Substantivo (ExtractDocumentText)
- **Serviços de infra**: Sufixo Service (SupabaseStorageService)
- **Módulos de produção**: Sufixo Module (LoggingModule, RetryModule)

## 5. Imports e Estrutura de Arquivos

- **Ordem de imports**:
  1. Node.js/core modules
  2. External libraries
  3. Internal modules (@/\*)
  4. Relative imports
- **Uso de alias**: Sim, `@/*` para src, `@test/*` para test
- **Barrel exports**: Sim, em pastas de interfaces e tipos

## 6. Gerenciamento de Estado

- **Domain Events**: Pattern para comunicação assíncrona
- **Aggregates**: Para consistência de entidades relacionadas
- **Immutable entities**: Props readonly, sem mutação direta

## 7. Tratamento de Erros

- **Pattern**: Either<L, R> com Left para erros, Right para sucesso
- **Classes de erro**: Específicas por domínio em `src/core/errors/`
- **Use cases**: Sempre retornam Either
- **Validation**: Zod para DTOs, class-validator para entidades

## 8. Testes

- **Estratégia**: AAA (Arrange, Act, Assert)
- **Coverage**: Scripts disponíveis, alvo 80%+
- **Naming**: .spec.ts no mesmo arquivo, .test.ts para arquivos separados
- **Factories**: Pattern em `test/factories/` para criação de entidades
- **Integração**: Testcontainers em docker-compose.test.yml

## 9. Performance e Otimização

- **Compilação**: SWC para TypeScript
- **Database**: TypeORM com migrations versionadas
- **Kafka**: Message patterns para comunicação assíncrona
- **Lazy loading**: Para entidades pesadas quando necessário

## 10. Segurança

- **Validação**: Zod schemas para todos os inputs
- **Sanitização**: Class-validator para DTOs
- **Environment**: Variáveis via @nestjs/config
- **Database**: PostgreSQL com conexões gerenciadas

## 11. Subdiretórios com Regras Específicas

- `src/core/` - CLAUDE.md próprio para regras de domínio puro
- `src/domain/application/` - CLAUDE.md para casos de uso
- `src/infra/database/` - CLAUDE.md para TypeORM e mapeamento
- `src/infra/extraction/` - CLAUDE.md para extração de texto
- `src/infra/logging/` - CLAUDE.md para structured logging e tracing
- `src/infra/retry/` - CLAUDE.md para retry policies e circuit breaker
- `src/infra/monitoring/` - CLAUDE.md para metrics e health checks
- `test/` - CLAUDE.md para padrões de teste

## 12. Quando Pedir Ajuda

- **Requisito ambíguo**: Listar perguntas específicas e pausar
- **Refatorações grandes**: Criar plano com etapas antes de executar
- **Conflito com regras**: Alertar e sugerir abordagem alternativa
- **Novas tecnologias**: Verificar compatibilidade com stack atual

## 13. Comandos Essenciais

```bash
# Desenvolvimento
pnpm start:dev          # Watch mode com dotenv
pnpm check              # Type checking
pnpm lint               # ESLint auto-fix
pnpm format             # Prettier

# Database
pnpm migration:generate # Nova migração
pnpm migration:run:dev  # Executar migrações

# Testes
pnpm test               # Unitários
pnpm test:integration   # Com Testcontainers
pnpm test:cov           # Coverage

# Produção
docker build -t documents-service .  # Build multi-stage
docker-compose up -d                   # Subir serviço
```

## 14. Production Readiness Patterns

### Retry Policy Pattern

```typescript
// Para operações externas (Kafka, Supabase, etc)
const result = await this.retryService.execute(
  () => this.supabase.upload(file),
  {
    maxAttempts: 3,
    backoffMultiplier: 2,
    jitter: true,
  }
)
```

### Structured Logging Pattern

```typescript
// Usar AppLogger com tracing context
this.logger.info('Document processing started', {
  documentId: document.id,
  traceId: context.traceId,
  operation: 'extract-text',
})
```

### Health Check Pattern

```typescript
// Implementar health check para componentes críticos
@HealthCheck()
checkDatabase() {
  return this.databaseService.ping()
}
```

## 15. Padrões Específicos do Projeto

### Either Pattern Usage

```typescript
// Sempre retornar Either em use cases
type UseCaseResponse<T, E = Error> = Promise<Either<E, T>>

// Exemplo:
const response = await useCase.execute(params)
if (response.isLeft()) {
  // handle error
  return left(response.value)
}
return right(response.value)
```

### Domain Events

```typescript
// Publicar eventos após mudanças de estado
if (isNewDocument) {
  document.addDomainEvent(new DocumentTextExtractedEvent(document))
}
```

### Factory Pattern para Testes

```typescript
// Em test/factories/make-document.ts
export function makeDocument(override?: Partial<DocumentProps>) {
  return Document.create({
    originalName: 'test.pdf',
    url: 'https://test.com/file.pdf',
    extractedText: 'Sample text',
    ...override,
  })
}
```
