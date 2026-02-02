# @psyscreen/resumes

> Event-driven resumes microservice built with NestJS, Kafka, and PostgreSQL
> Stack: NestJS | TypeScript | PostgreSQL | Kafka | Supabase | Jest

## Quick Reference

### Essential Commands

```bash
# Development
pnpm start:dev              # Start with hot reload
pnpm test                   # Run unit tests
pnpm test:integration       # Run integration tests
pnpm lint                   # Fix linting issues
pnpm build                  # Build for production

# Database
pnpm migration:generate MigrationName     # Create new migration (after entity changes)
pnpm migration:run:dev                   # Run migrations (dev)
pnpm migration:run:prod                  # Run migrations (prod)

# Production
pnpm start:prod             # Start production server
```

### Project Structure

```
src/
├── core/           # Shared utilities (Either, Optional, Entity base)
├── domain/         # Business logic (DDD)
│   ├── application/   # Use cases and interfaces
│   └── enterprise/    # Domain entities and events
└── infra/          # Technical implementation
    ├── database/      # TypeORM setup
    ├── storage/       # Supabase integration
    └── handlers/      # Kafka event handlers
```

## What This Project Does

Event-driven microservice that handles resume processing workflows - upload confirmation, text extraction, and storage management through Kafka events and PostgreSQL persistence.

## Why It's Built This Way

**Architecture**: Domain-Driven Design (Clean Architecture)

**Key Decisions**:

- **DDD layers** → Why: Separates business logic from technical concerns
- **Event-driven** → Why: Enables asynchronous processing and scalability
- **TypeORM + PostgreSQL** → Why: Strong typing and reliable persistence
- **Supabase Storage** → Why: Managed file storage with presigned URLs
- **Either pattern** → Why: Explicit error handling without exceptions

## How to Work With It

### Common Workflows

**Adding Database Migration**:

1. Modify TypeORM entity in `src/infra/database/entities/`
2. Run: `pnpm migration:generate MigrationName` (preferível, evitar manual quando necessário)
3. Review generated migration in `src/infra/database/migrations/`
4. Run: `pnpm migration:run:dev` to apply

**Adding New Use Case**:

1. Create use case in `src/domain/application/use-cases/`
2. Implement interface in `src/infra/` (repository, storage, etc.)
3. Add unit tests alongside use case file
4. Add integration tests in `test/` directory
5. Run: `pnpm test && pnpm test:integration`

**Adding New Domain Event**:

1. Create event in `src/domain/enterprise/events/`
2. Add handler in `src/infra/handlers/`
3. Register handler in `app.module.ts`
4. Add unit test for event class
5. Run: `pnpm test`

**Fixing Bug**:

1. Identify failing test: `pnpm test -- --testNamePattern="specific"`
2. Debug with integration test: `pnpm test:integration`
3. Fix implementation
4. Verify: `pnpm test && pnpm lint`

### Critical Patterns

**Either Pattern for Error Handling**:

```typescript
// From src/core/either.ts
export type Either<error, success> = Failure<error> | Success<success>

// Use in use cases
return left(new UploadNotFoundError()) // Error case
return right(resume) // Success case
```

**Domain Events**:

```typescript
// From src/domain/enterprise/events/resume-text-extracted.ts
export class ResumeTextExtracted extends DomainEvent {
  public readonly occurredAt: Date
  public readonly aggregateId: string
  public readonly text: string
}
```

**Repository Pattern**:

```typescript
// Interface in domain layer
export interface ResumesRepository {
  findById(id: string): Promise<Optional<Resume>>
  save(resume: Resume): Promise<Either<UseCaseError, void>>
}

// Implementation in infrastructure
export class TypeORMResumesRepository implements ResumesRepository {
  // TypeORM specific implementation
}
```

## What Claude Gets Wrong

❌ **NEVER**: Add business logic to infrastructure layer
✅ **ALWAYS**: Keep business rules in domain layer only

❌ **NEVER**: Use exceptions for error handling in use cases
✅ **ALWAYS**: Return Either<error, success> from use cases

❌ **NEVER**: Access TypeORM entities directly from domain layer
✅ **ALWAYS**: Use repository interfaces and mappers

❌ **NEVER**: Create domain entities without proper aggregate root
✅ **ALWAYS**: Extend Entity or AggregateRoot from core

❌ **NEVER**: Mix infrastructure concerns in domain events
✅ **ALWAYS**: Keep events pure domain objects

❌ **NEVER**: Create migration files manually without justification
✅ **ALWAYS**: Prefer `pnpm migration:generate MigrationName` after entity changes

❌ **NEVER**: Run migration:generate without MigrationName parameter
✅ **ALWAYS**: Provide descriptive migration name (PascalCase)

## Layer-Specific Rules

For detailed patterns, see:

- **Domain Layer**: `src/domain/CLAUDE.md`
- **Infrastructure Layer**: `src/infra/CLAUDE.md`
- **Core Layer**: `src/core/CLAUDE.md`

---

Last updated: 2026-02-02
