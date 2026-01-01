import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { DomainEvent } from '@/core/events/domain-event'

import type { Document } from '../entities/document'

export class DocumentTextExtractedEvent implements DomainEvent {
  public occurredAt: Date
  public document: Document

  constructor(document: Document) {
    this.document = document
    this.occurredAt = new Date()
  }

  getAggregateId(): UniqueEntityID {
    return this.document.id
  }
}
