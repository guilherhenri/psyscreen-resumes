import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { DomainEvent } from '@/core/events/domain-event'

import type { Resume } from '../entities/resume'

export class ResumeTextExtractedEvent implements DomainEvent {
  public occurredAt: Date
  public resume: Resume

  constructor(resume: Resume) {
    this.resume = resume
    this.occurredAt = new Date()
  }

  getAggregateId(): UniqueEntityID {
    return this.resume.id
  }
}
