# PSYS Documents Service

> Document processing microservice with text extraction and event-driven architecture
> Stack: NestJS 11.0.1, TypeScript 5.9.3, PostgreSQL, TypeORM, Kafka, Supabase

## Quick Reference

### Essential Commands

```bash
# Development
pnpm start:dev          # Watch mode with dotenv
pnpm check              # Type checking
pnpm lint               # ESLint auto-fix
pnpm format             # Prettier

# Database
pnpm migration:generate # Create new migration
pnpm migration:run:dev  # Run migrations

# Testing
pnpm test               # Unit tests
pnpm test:integration   # Integration tests with Testcontainers
pnpm test:cov           # Coverage report

# Production
docker build -t documents-service .  # Multi-stage build
docker-compose up -d                   # Start services
```

### Project Structure

```
src/
├── core/           # Pure domain (entities, events, either pattern)
├── domain/         # Application domain (use cases, repositories)
├── infra/          # Infrastructure (database, kafka, extraction, storage)
test/               # Tests with factories and helpers
docs/               # Detailed documentation (see below)
```

## Architecture Principles

- **Domain-Driven Design**: Business logic isolated in core/domain layers
- **Clean Architecture**: Dependencies point inward, infrastructure on the outside
- **Event-Driven**: Domain events communicate state changes asynchronously
- **Production-Ready**: Built-in observability, retry policies, and health checks

_See docs/architecture.md for comprehensive design patterns_

## Common Workflows

### Adding a New Feature

1. Define domain entities in `src/core/entities/`
2. Create use cases in `src/domain/application/use-cases/`
3. Implement infrastructure in `src/infra/`
4. Add tests using factories in `test/factories/`
5. Verify with `pnpm test && pnpm lint`

### Running Tests

1. Unit tests: `pnpm test` (fast, no external dependencies)
2. Integration tests: `pnpm test:integration` (with Testcontainers)
3. Coverage: `pnpm test:cov` (target: 80%+)

## Key Patterns

### Either Pattern for Error Handling

```typescript
type UseCaseResponse<T, E = Error> = Promise<Either<E, T>>

const result = await useCase.execute(params)
if (result.isLeft()) {
  return left(result.value) // Handle error
}
return right(result.value) // Success
```

### Domain Events

```typescript
// Publish after state changes
if (isNewDocument) {
  document.addDomainEvent(new DocumentTextExtractedEvent(document))
}
```

### Factory Pattern for Tests

```typescript
// In test/factories/make-document.ts
export function makeDocument(override?: Partial<DocumentProps>) {
  return Document.create({
    originalName: 'test.pdf',
    url: 'https://test.com/file.pdf',
    extractedText: 'Sample text',
    ...override,
  })
}
```

## Anti-Patterns (NEVER)

❌ **Business logic in controllers** → Prefer use cases in domain layer  
❌ **Exceptions for flow control** → Prefer Either pattern  
❌ **Direct infrastructure access from domain** → Use dependency inversion  
❌ **Entities without factories in tests** → Use test factories  
❌ **Missing observability in production** → Add logging, metrics, health checks

## Layer-Specific Rules

For detailed patterns in each layer, see:

- **Core Domain**: `src/core/CLAUDE.md`
- **Application Layer**: `src/domain/application/CLAUDE.md`
- **Infrastructure**: `src/infra/CLAUDE.md`
- **Testing**: `test/CLAUDE.md`

## Technology Notes

- **TypeORM**: Use repository pattern, avoid raw queries in domain
- **Kafka**: Implement retry policies for message handling
- **Supabase**: Use presigned URLs for file uploads
- **Testcontainers**: Configure in docker-compose.test.yml
- **Either Pattern**: Custom implementation in `src/core/either.ts`

## Environment

Required services for local development:

- PostgreSQL (via docker-compose)
- Kafka (via docker-compose)
- Node.js 18+ with pnpm
- Docker for Testcontainers

---

Last updated: 2026-01-31
See docs/production-patterns.md for production deployment patterns
See docs/architecture.md for detailed architecture documentation
