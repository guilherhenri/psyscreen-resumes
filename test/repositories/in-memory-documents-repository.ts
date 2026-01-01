import { DomainEvents } from '@/core/events/domain-events'
import type { DocumentsRepository } from '@/domain/application/repositories/documents-repository'
import type { Document } from '@/domain/enterprise/entities/document'

export class InMemoryDocumentsRepository implements DocumentsRepository {
  public items: Array<Document> = []

  async create(document: Document): Promise<void> {
    this.items.push(document)

    DomainEvents.dispatchEventsForAggregate(document.id)
  }
}
