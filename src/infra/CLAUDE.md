# Infrastructure Layer

> 📂 Module: src/infra
> 🔗 Inherits from: [../../CLAUDE.md](../../CLAUDE.md)

## Purpose

Implements technical details - database, storage, messaging, and external integrations for the domain layer.

## Scope

This module handles TypeORM entities, Supabase storage, Kafka handlers, and all external dependencies.
It does NOT handle business logic or domain rules.

## Specific Patterns

### Repository Implementation Pattern

When working in this module, implement domain interfaces using TypeORM and handle persistence details.

Example from `src/infra/database/repositories/typeorm-resumes-repository.ts`:

```typescript
export class TypeORMResumesRepository implements ResumesRepository {
  constructor(
    @InjectRepository(ResumeEntity)
    private readonly repository: Repository<ResumeEntity>,
    private readonly mapper: TypeORMResumeMapper
  ) {}

  async create(resume: Resume): Promise<void> {
    const resumeEntity = await this.repository.findOne({
      where: { id },
    })

    if (!resumeEntity) {
      return Optional.empty()
    }

    return Optional.of(this.mapper.toDomain(resumeEntity))
  }
}
```

### Kafka Handler Pattern

All handlers must implement proper error handling and use Either pattern for responses.

Example from `src/infra/handlers/resume-uploaded-event.handler.ts`:

```typescript
export class ResumeUploadedEventHandler {
  constructor(
    private readonly extractResumeTextUseCase: ExtractResumeTextUseCase
  ) {}

  @EventPattern('resumes.event.resume_uploaded')
  async handle(
    @Payload() event: ResumeUploadedEvent,
    @Ctx() context: KafkaContext
  ): Promise<void> {
    const result = await this.extractResumeTextUseCase.execute({
      filePath: event.filePath,
    })

    if (result.isLeft()) {
      console.error('Failed to extract resume text:', result.value)
      return
    }
  }
}
```

### Mapper Pattern

Always separate domain entities from persistence entities using mappers.

Example from `src/infra/database/mappers/typeorm-resume-mapper.ts`:

```typescript
export class TypeORMResumeMapper {
  static toDomain(raw: ResumeEntity): Resume {
    return Resume.create(
      {
        filePath: raw.filePath,
        status: ResumeStatus[raw.status],
      },
      new UniqueEntityID(raw.id)
    )
  }

  static toPersistence(resume: Resume): Partial<ResumeEntity> {
    return {
      id: resume.id.toString(),
      filePath: resume.filePath,
      status: resume.status.name,
    }
  }
}
```

## Module-Specific Rules

❌ **NEVER** in this module:

- Add business logic or validations
- Create domain entities directly (use mappers)
- Throw exceptions - use Either pattern consistently
- Access domain layer implementations directly

✅ **ALWAYS** in this module:

- Implement domain interfaces from application layer
- Use dependency injection with @Injectable()
- Handle external service errors gracefully
- Use proper TypeORM patterns and migrations

## Common Mistakes Here

Claude often puts business logic in repository methods - instead keep repositories focused on persistence only.

Claude sometimes mixes domain and persistence entities - always use mappers to convert between them.

Claude may forget to handle Kafka errors properly - always check Either results and log errors.

## Dependencies

**Uses**:

- `src/domain` (interfaces to implement)
- TypeORM, Supabase, Kafka (external services)
- NestJS decorators and modules

**Used by**:

- `src/infra/main.ts` (application bootstrap)
- `test/` (integration tests)

---

See [parent rules](../../CLAUDE.md) for general project conventions
