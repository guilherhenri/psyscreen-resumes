# Domain Layer

> 📂 Module: src/domain
> 🔗 Inherits from: [../../CLAUDE.md](../../CLAUDE.md)

## Purpose

Defines business logic and rules for resume processing - completely independent of technical implementation details.

## Scope

This module handles business entities, use cases, and domain events.
It does NOT handle database operations, HTTP requests, or external integrations.

## Specific Patterns

### Use Case Pattern

When working in this module, always return Either<error, success> and keep business logic pure.

Example from `src/domain/application/use-cases/confirm-upload.ts`:

```typescript
export class ConfirmResumeUploadUseCase {
  constructor(
    private resumesRepository: ResumesRepository,
    private eventPublisher: EventPublisher
  ) {}

  async execute({
    filePath,
  }: ConfirmResumeUploadUseCaseRequest): Promise<ConfirmResumeUploadUseCaseResponse> {
    const resume = Resume.create({
      filePath,
      status: ResumeStatus.PROCESSING,
    })

    await this.resumesRepository.save(resume)
    await this.eventPublisher.publishEvents(resume)

    return right({})
  }
}
```

### Domain Entity Pattern

All entities must extend Entity base class and use DomainEvent system.

Example from `src/domain/enterprise/entities/resume.ts`:

```typescript
export class Resume extends AggregateRoot<ResumeProps> {
  get filePath(): string {
    return this.props.filePath
  }

  get status(): ResumeStatus {
    return this.props.status
  }

  public static create(
    props: Optional<ResumeProps, 'status'>,
    id?: UniqueEntityID
  ): Resume {
    const resume = new Resume(
      {
        ...props,
        status: props.status ?? ResumeStatus.PROCESSING,
      },
      id
    )

    return resume
  }
}
```

## Module-Specific Rules

❌ **NEVER** in this module:

- Import TypeORM, Supabase, or any infrastructure
- Throw exceptions - use Either pattern instead
- Access environment variables or configuration
- Implement HTTP endpoints or controllers

✅ **ALWAYS** in this module:

- Return Either<UseCaseError, success> from use cases
- Use repository interfaces (not implementations)
- Publish domain events through EventPublisher interface
- Keep all business rules and validations here

## Common Mistakes Here

Claude often mixes infrastructure concerns in use cases - instead keep use cases pure and let infrastructure handle technical details.

Claude sometimes creates domain entities without proper aggregate root - always extend Entity or AggregateRoot from core.

## Dependencies

**Uses**:

- `src/core` (Entity, Either, Optional, DomainEvent)
- External domain interfaces only

**Used by**:

- `src/infra` (implementations of interfaces)
- `test` (unit and integration tests)

---

See [parent rules](../../CLAUDE.md) for general project conventions
