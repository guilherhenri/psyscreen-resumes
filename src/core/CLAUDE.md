# Core Layer

> 📂 Module: src/core
> 🔗 Inherits from: [../../CLAUDE.md](../../CLAUDE.md)

## Purpose

Provides foundational utilities and base classes used across all layers - the building blocks of the system.

## Scope

This module handles functional programming patterns, entity base classes, error handling, and event systems.
It does NOT handle business logic or infrastructure concerns.

## Specific Patterns

### Either Pattern for Error Handling

When working in this module, use functional programming to avoid exceptions and make error flows explicit.

Example from `src/core/either.ts`:
```typescript
export class Success<L, R> {
  constructor(public readonly value: R) {}
  isSuccess(): this is Success<L, R> {
    return true
  }
  isFailure(): this is Failure<L, R> {
    return false
  }
}

export class Failure<L, R> {
  constructor(public readonly value: L) {}
  isSuccess(): this is Success<L, R> {
    return false
  }
  isFailure(): this is Failure<L, R> {
    return true
  }
}

export type Either<L, R> = Failure<L, R> | Success<L, R>
```

### Entity Base Class Pattern

All domain entities must extend Entity or AggregateRoot for consistent identity and event handling.

Example from `src/core/entities/entity.ts`:
```typescript
export abstract class Entity<Props> {
  public readonly id: UniqueEntityID
  protected readonly props: Props

  constructor(props: Props, id?: UniqueEntityID) {
    this.id = id ?? new UniqueEntityID()
    this.props = props
  }

  public equals(object?: Entity<Props>): boolean {
    if (object === null || object === undefined) {
      return false
    }
    if (this === object) {
      return true
    }
    if (!(object instanceof Entity)) {
      return false
    }
    return this.id.equals(object.id)
  }
}
```

### Optional Pattern

Use Optional instead of null/undefined for better type safety and explicit handling of absent values.

Example from `src/core/optional.ts`:
```typescript
export class Optional<T> {
  private constructor(public readonly value: T | null) {}

  static empty<U>(): Optional<U> {
    return new Optional<U>(null)
  }

  static of<U>(value: U | null | undefined): Optional<U> {
    if (value === null || value === undefined) {
      return Optional.empty()
    }
    return new Optional(value)
  }

  isPresent(): boolean {
    return this.value !== null
  }

  map<U>(fn: (value: T) => U): Optional<U> {
    if (!this.isPresent()) {
      return Optional.empty()
    }
    return Optional.of(fn(this.value))
  }
}
```

## Module-Specific Rules

❌ **NEVER** in this module:

- Import business logic or domain entities
- Access external services or databases
- Throw exceptions - use Either pattern instead
- Create application-specific utilities

✅ **ALWAYS** in this module:

- Keep utilities pure and framework-agnostic
- Use generic types for maximum reusability
- Provide functional programming patterns
- Maintain immutability where possible

## Common Mistakes Here

Claude sometimes creates application-specific utilities in core - instead keep core utilities generic and reusable.

Claude may forget to make Optional methods chainable - always return Optional for map/flatMap operations.

Claude sometimes adds business validation to Entity base class - instead keep entities focused on identity and equality.

## Dependencies

**Uses**: 
- No external dependencies (pure TypeScript)

**Used by**: 
- `src/domain` (entities, events, error handling)
- `src/infra` (error handling patterns)
- `test/` (test utilities and helpers)

---

See [parent rules](../../CLAUDE.md) for general project conventions
